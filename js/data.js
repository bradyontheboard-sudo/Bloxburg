// Data layer. Two backends with the same methods:
//  - SupabaseBackend: the real database, with logins and per-role security.
//  - DemoBackend: sample data kept in this browser only (when config is empty).
(function () {
  var cfg = window.SIS_CONFIG || {};
  var TABLES = ["schools", "school_codes", "profiles", "students", "contacts", "enrollment_requests",
    "courses", "enrollments", "attendance", "discipline", "cases"];

  // ---------------- Demo backend ----------------
  function DemoBackend() {
    this.isDemo = true;
    this.key = "bloxburg-nmusd-sis-demo-v5";
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(this.key)); } catch (e) { saved = null; }
    this.db = saved || window.SIS_DEMO_SEED();
    TABLES.forEach(function (t) { if (!this.db[t]) this.db[t] = []; }, this);
    this.save();
  }
  DemoBackend.prototype.save = function () {
    try { localStorage.setItem(this.key, JSON.stringify(this.db)); } catch (e) { /* ignore */ }
  };
  DemoBackend.prototype.reset = function () {
    this.db = window.SIS_DEMO_SEED();
    TABLES.forEach(function (t) { if (!this.db[t]) this.db[t] = []; }, this);
    this.save();
  };
  DemoBackend.prototype.init = async function () {};
  DemoBackend.prototype.currentProfile = async function () {
    var id = sessionStorage.getItem("demo-profile");
    if (!id) return null;
    return this.db.profiles.filter(function (p) { return p.id === id; })[0] || null;
  };
  DemoBackend.prototype.schoolForCode = async function (code) {
    var c = this.db.school_codes.filter(function (x) { return x.code === code; })[0];
    if (!c) return null;
    var sc = this.db.schools.filter(function (x) { return x.id === c.school_id; })[0];
    return sc ? { id: sc.id, name: sc.name } : null;
  };
  DemoBackend.prototype.demoSignIn = async function (profileId) {
    sessionStorage.setItem("demo-profile", profileId);
  };
  DemoBackend.prototype.signOut = async function () { sessionStorage.removeItem("demo-profile"); };
  DemoBackend.prototype.list = async function (table) {
    return JSON.parse(JSON.stringify(this.db[table] || []));
  };
  DemoBackend.prototype.insert = async function (table, row) {
    var rows = this.db[table];
    var r = JSON.parse(JSON.stringify(row));
    if (r.id == null) {
      var max = rows.reduce(function (m, x) { return typeof x.id === "number" && x.id > m ? x.id : m; }, 0);
      r.id = table === "students" ? Math.max(max, 100000) + 1 : max + 1;
    }
    rows.push(r);
    if (table === "schools") {
      var nextId = this.db.school_codes.reduce(function (m, x) { return x.id > m ? x.id : m; }, 0) + 1;
      this.db.school_codes.push({ id: nextId, school_id: r.id, code: "SCH" + String(r.id).padStart(3, "0") });
    }
    this.save();
    return JSON.parse(JSON.stringify(r));
  };
  DemoBackend.prototype.update = async function (table, id, patch) {
    var rows = this.db[table];
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].id) === String(id)) {
        Object.assign(rows[i], JSON.parse(JSON.stringify(patch)));
        this.save();
        return JSON.parse(JSON.stringify(rows[i]));
      }
    }
    throw new Error("Record not found.");
  };
  DemoBackend.prototype.remove = async function (table, id) {
    var self = this;
    this.db[table] = this.db[table].filter(function (r) { return String(r.id) !== String(id); });
    if (table === "students") {
      ["contacts", "enrollments", "attendance", "discipline", "cases"].forEach(function (t) {
        self.db[t] = self.db[t].filter(function (r) { return String(r.student_id) !== String(id); });
      });
    }
    if (table === "courses") {
      this.db.enrollments = this.db.enrollments.filter(function (r) { return String(r.course_id) !== String(id); });
    }
    this.save();
  };

  // ---------------- Supabase backend ----------------
  function SupabaseBackend() { this.isDemo = false; this.client = null; this.onRecovery = null; }
  // The publishable key is public. If config.js leaves it empty, the site asks the
  // database's own "site-config" function for it, so nobody has to paste it in.
  async function getKey() {
    if (cfg.supabaseKey) return cfg.supabaseKey;
    var res;
    try { res = await fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/functions/v1/site-config"); }
    catch (e) { throw new Error("Couldn't reach the database. Check your internet connection and try again."); }
    var body = null;
    try { body = await res.json(); } catch (e) { body = null; }
    if (!res.ok || !body || !body.supabaseKey) throw new Error("The database didn't answer. Wait a minute and reload the page.");
    return body.supabaseKey;
  }
  SupabaseBackend.prototype.init = async function () {
    var self = this;
    var key = await getKey();
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      s.onload = function () {
        self.client = window.supabase.createClient(cfg.supabaseUrl, key);
        self.client.auth.onAuthStateChange(function (event) {
          if (event === "PASSWORD_RECOVERY" && self.onRecovery) self.onRecovery();
        });
        resolve();
      };
      s.onerror = function () { reject(new Error("Couldn't load the database library. Check your internet connection.")); };
      document.head.appendChild(s);
    });
  };
  function check(res) { if (res.error) throw new Error(res.error.message); return res.data; }
  SupabaseBackend.prototype.currentProfile = async function () {
    var sess = check(await this.client.auth.getSession());
    if (!sess || !sess.session) return null;
    var uid = sess.session.user.id;
    var rows = check(await this.client.from("profiles").select("*").eq("id", uid));
    if (rows && rows[0]) return rows[0];
    return { id: uid, email: sess.session.user.email, role: "pending" };
  };
  SupabaseBackend.prototype.signIn = async function (email, password) {
    check(await this.client.auth.signInWithPassword({ email: email, password: password }));
  };
  SupabaseBackend.prototype.signUp = async function (email, password, meta) {
    return check(await this.client.auth.signUp({
      email: email, password: password,
      options: { data: meta, emailRedirectTo: location.origin + location.pathname }
    }));
  };
  SupabaseBackend.prototype.resetPassword = async function (email) {
    check(await this.client.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }));
  };
  SupabaseBackend.prototype.updatePassword = async function (pw) {
    check(await this.client.auth.updateUser({ password: pw }));
  };
  SupabaseBackend.prototype.signOut = async function () { await this.client.auth.signOut(); };
  SupabaseBackend.prototype.schoolForCode = async function (code) {
    var rows = check(await this.client.rpc("school_for_code", { code: code }));
    return rows && rows[0] ? rows[0] : null;
  };
  SupabaseBackend.prototype.list = async function (table) {
    var out = [], from = 0, size = 1000;
    for (;;) {
      var page = check(await this.client.from(table).select("*").order("id", { ascending: true }).range(from, from + size - 1));
      out = out.concat(page || []);
      if (!page || page.length < size) break;
      from += size;
    }
    return out;
  };
  SupabaseBackend.prototype.insert = async function (table, row) {
    var rows = check(await this.client.from(table).insert(row).select());
    return rows && rows[0];
  };
  SupabaseBackend.prototype.update = async function (table, id, patch) {
    var rows = check(await this.client.from(table).update(patch).eq("id", id).select());
    if (!rows || !rows.length) throw new Error("You don't have permission to change this record.");
    return rows[0];
  };
  SupabaseBackend.prototype.remove = async function (table, id) {
    check(await this.client.from(table).delete().eq("id", id));
  };

  // Adding ?demo=1 to the address opens the sample-data demo (kept only in that browser),
  // for training videos and practice. It never touches the real database.
  var forceDemo = /[?&]demo=1(&|$)/.test(location.search);
  var live = !!cfg.supabaseUrl && !forceDemo;
  window.SIS_DB = live ? new SupabaseBackend() : new DemoBackend();
})();
