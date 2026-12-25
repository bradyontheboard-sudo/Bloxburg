// Bloxburg NMUSD Student Information System (roleplay)
// Plain JavaScript, no build step. Works on GitHub Pages.
(function () {
  "use strict";
  var DB = window.SIS_DB;
  var CFG = window.SIS_CONFIG || {};
  var S = { profile: null, data: {} };

  // ------------------------------------------------------------------
  //  Lists used in dropdowns
  // ------------------------------------------------------------------
  var L = {
    grades: ["TK", "K", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"],
    studentStatus: ["Active", "Pending", "Transferred Out", "Withdrawn", "Graduated"],
    enrollTypes: ["New", "Transfer In", "Re-enroll"],
    requestStatus: ["Pending", "Approved", "Denied"],
    attStatus: ["Present", "Absent", "Tardy", "Excused"],
    marks: ["", "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F", "P", "NP", "I"],
    terms: ["Semester 1", "Semester 2", "Summer"],
    relationships: ["Mother", "Father", "Guardian", "Grandparent", "Aunt / Uncle", "Sibling", "Other"],
    incidents: ["Disruption", "Defiance", "Inappropriate language", "Bullying", "Harassment", "Fighting", "Cheating", "Truancy", "Breaking server rules", "Other"],
    actions: ["Warning", "Parent contact", "Detention", "Saturday school", "In-school suspension", "Suspension", "Expulsion recommendation", "Other"],
    disciplineStatus: ["Open", "Resolved"],
    caseTypes: ["Counseling", "Attendance (SART)", "Student Success Team (SST)", "504 Plan", "IEP", "Behavior support", "Family support", "College and career", "Other"],
    caseStatus: ["Open", "In Progress", "Closed"],
    schoolLevels: ["Elementary School", "Middle School", "High School", "Alternative School", "District Office"],
    schoolStatus: ["Open", "Planned", "Closed"],
    roles: ["pending", "admin", "site_admin", "teacher", "student_services", "front_office", "viewer", "student", "inactive"]
  };
  var ROLE_LABEL = {
    pending: "Waiting for approval", admin: "District Admin", site_admin: "Site Admin (Principal)",
    teacher: "Teacher", student_services: "Counselor / Student Services", front_office: "Front Office / Registrar",
    viewer: "View Only", student: "Student", inactive: "Inactive"
  };
  var ROLE_HELP = {
    admin: "District office. Can switch between every school site, manage schools and give staff their access.",
    site_admin: "Everything at their own school: students, enrollment, schedules, attendance, grades, discipline.",
    teacher: "Their own school's students. Takes attendance, enters grades for their classes, writes discipline referrals.",
    student_services: "Their own school's students, plus private counseling and Student Services cases. Can read discipline.",
    front_office: "Their own school's enrollment and transfers, demographics, contacts, schedules and attendance.",
    viewer: "Can look at their own school's student records but can't change anything.",
    student: "Sees only their own schedule, grades, attendance and transcript.",
    pending: "Signed up but can't see anything until a District Admin gives them a role.",
    inactive: "Access turned off."
  };
  var GPA_POINTS = { "A+": 4, "A": 4, "A-": 3.7, "B+": 3.3, "B": 3, "B-": 2.7, "C+": 2.3, "C": 2, "C-": 1.7, "D+": 1.3, "D": 1, "D-": 0.7, "F": 0 };

  // ------------------------------------------------------------------
  //  Small helpers
  // ------------------------------------------------------------------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) {
    if (v === null || v === undefined) return "";
    return String(v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function daysAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); }
  function fmtDate(v) {
    if (!v) return "";
    var p = String(v).slice(0, 10).split("-");
    if (p.length !== 3) return esc(v);
    var m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(p[1]) - 1];
    return m + " " + Number(p[2]) + ", " + p[0];
  }
  function byId(table, id) {
    var rows = S.data[table] || [];
    for (var i = 0; i < rows.length; i++) if (String(rows[i].id) === String(id)) return rows[i];
    return null;
  }
  function schoolName(id) { var s = byId("schools", id); return s ? s.name : ""; }
  function fullName(st) { return st ? (st.first_name + " " + st.last_name) : "Unknown student"; }
  function initials(st) { return st ? ((st.first_name || "?")[0] + (st.last_name || "?")[0]).toUpperCase() : "?"; }
  function slug(v) { return String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "-"); }
  function badge(v) { return v ? '<span class="badge b-' + slug(v) + '">' + esc(v) + "</span>" : ""; }
  function sortBy(arr, fn) { return arr.slice().sort(function (a, b) { var x = fn(a), y = fn(b); return x < y ? -1 : x > y ? 1 : 0; }); }
  function count(arr, fn) { return arr.filter(fn).length; }
  function pct(n, d) { return d ? Math.round((n / d) * 100) + "%" : "–"; }
  function gpa(rows) {
    var pts = 0, n = 0;
    rows.forEach(function (r) { if (r.mark in GPA_POINTS) { pts += GPA_POINTS[r.mark]; n++; } });
    return n ? (pts / n).toFixed(2) : "–";
  }

  function toast(msg, kind) {
    var t = document.createElement("div");
    t.className = "toast " + (kind || "ok");
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("show"); }, 10);
    setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 300); }, 3200);
  }
  function fail(e) { console.error(e); toast(e && e.message ? e.message : "Something went wrong.", "err"); }

  async function load(tables) {
    var res = await Promise.all(tables.map(function (t) { return DB.list(t); }));
    tables.forEach(function (t, i) { S.data[t] = res[i]; });
  }

  // ------------------------------------------------------------------
  //  Permissions (the database enforces the same rules with row level security)
  // ------------------------------------------------------------------
  function role() { return S.profile ? S.profile.role : "pending"; }
  // Every account works inside one school site. District Admins can switch sites (or view all).
  function curSchool() {
    if (!S.profile) return null;
    if (S.profile.role === "admin") return S.school || null;
    if (S.profile.role === "student") { var st = byId("students", S.profile.student_id); return st ? st.school_id : null; }
    return S.profile.school_id || null;
  }
  function defaultSchool() { return curSchool() || ((S.data.schools || [])[0] || {}).id; }
  function is() { var r = role(); return Array.prototype.indexOf.call(arguments, r) >= 0; }
  var can = {
    staff: function () { return is("admin", "site_admin", "teacher", "student_services", "front_office", "viewer"); },
    allSchools: function () { return is("admin"); },
    addStudent: function () { return is("admin", "front_office", "site_admin"); },
    editStudent: function () { return is("admin", "front_office", "site_admin"); },
    deleteStudent: function () { return is("admin"); },
    viewRequests: function () { return is("admin", "front_office", "student_services", "viewer", "site_admin"); },
    editRequests: function () { return is("admin", "front_office", "site_admin"); },
    editCourses: function () { return is("admin", "site_admin"); },
    editSchedules: function () { return is("admin", "front_office", "site_admin"); },
    gradeCourse: function (c) { return is("admin", "front_office", "site_admin") || (is("teacher") && c && c.teacher_id === S.profile.id); },
    takeAttendance: function () { return is("admin", "front_office", "site_admin", "teacher"); },
    viewDiscipline: function () { return is("admin", "student_services", "site_admin"); },
    addDiscipline: function () { return is("admin", "site_admin", "teacher"); },
    editDiscipline: function () { return is("admin", "site_admin"); },
    viewCases: function () { return is("admin", "student_services"); },
    editSchools: function () { return is("admin"); },
    manageStaff: function () { return is("admin"); }
  };
  // Is this school inside the current view?
  function schoolScope(schoolId) {
    if (is("admin")) return !S.school || String(schoolId) === String(S.school);
    if (is("student")) return false;
    return S.profile.school_id != null && String(schoolId) === String(S.profile.school_id);
  }
  function visibleStudents() {
    var all = S.data.students || [];
    if (is("student")) return all.filter(function (s) { return String(s.id) === String(S.profile.student_id); });
    return all.filter(function (s) { return schoolScope(s.school_id); });
  }
  function visibleIds() {
    var set = {};
    visibleStudents().forEach(function (s) { set[s.id] = true; });
    return set;
  }
  function visibleCourses() {
    return (S.data.courses || []).filter(function (c) { return schoolScope(c.school_id); });
  }
  function studentOptions() {
    return sortBy(visibleStudents(), function (s) { return (s.last_name + " " + s.first_name).toLowerCase(); })
      .map(function (s) { return { value: s.id, label: s.last_name + ", " + s.first_name + " (" + s.id + ")" }; });
  }
  function schoolOptions() {
    return (S.data.schools || []).filter(function (s) { return schoolScope(s.id); })
      .map(function (s) { return { value: s.id, label: s.name }; });
  }
  function staffName() { return S.profile.full_name || S.profile.email || "Staff"; }

  // ------------------------------------------------------------------
  //  Modal forms
  // ------------------------------------------------------------------
  function fieldHtml(f, v) {
    var id = "f_" + f.name, req = f.required ? " required" : "", val = v === undefined || v === null ? "" : v;
    var lab = '<label for="' + id + '">' + esc(f.label) + (f.required ? ' <span class="req">*</span>' : "") + "</label>";
    var input;
    if (f.type === "select") {
      var opts = (f.options || []).map(function (o) {
        var ov = typeof o === "object" ? o.value : o, ol = typeof o === "object" ? o.label : o;
        return '<option value="' + esc(ov) + '"' + (String(ov) === String(val) ? " selected" : "") + ">" + esc(ol === "" ? "—" : ol) + "</option>";
      }).join("");
      if (f.blank) opts = '<option value="">' + esc(f.blank) + "</option>" + opts;
      input = '<select id="' + id + '" name="' + f.name + '"' + req + ">" + opts + "</select>";
    } else if (f.type === "textarea") {
      input = '<textarea id="' + id + '" name="' + f.name + '" rows="3"' + req + ">" + esc(val) + "</textarea>";
    } else if (f.type === "checkbox") {
      return '<div class="field check"><label><input type="checkbox" name="' + f.name + '"' + (val ? " checked" : "") + "> " + esc(f.label) + "</label></div>";
    } else {
      input = '<input id="' + id + '" name="' + f.name + '" type="' + (f.type || "text") + '" value="' + esc(val) + '"' + req +
        (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : "") + (f.step ? ' step="' + f.step + '"' : "") + ">";
    }
    return '<div class="field' + (f.wide ? " wide" : "") + '">' + lab + input + (f.hint ? '<div class="hint">' + esc(f.hint) + "</div>" : "") + "</div>";
  }
  function openForm(opt) {
    closeModal();
    var wrap = document.createElement("div");
    wrap.className = "modal-back";
    wrap.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><form novalidate>' +
      '<div class="modal-head"><h2>' + esc(opt.title) + '</h2><button type="button" class="icon-btn" data-close aria-label="Close">✕</button></div>' +
      (opt.intro ? '<p class="muted">' + esc(opt.intro) + "</p>" : "") +
      '<div class="grid-form">' + opt.fields.map(function (f) { return fieldHtml(f, (opt.values || {})[f.name]); }).join("") + "</div>" +
      '<div class="form-error" hidden></div>' +
      '<div class="modal-foot">' + (opt.extraButton ? opt.extraButton : "") +
      '<button type="button" class="btn ghost" data-close>Cancel</button><button type="submit" class="btn primary">' + esc(opt.submitLabel || "Save") + "</button></div>" +
      "</form></div>";
    document.body.appendChild(wrap);
    var form = $("form", wrap);
    $all("[data-close]", wrap).forEach(function (b) { b.addEventListener("click", closeModal); });
    wrap.addEventListener("mousedown", function (e) { if (e.target === wrap) closeModal(); });
    if (opt.onOpen) opt.onOpen(wrap);
    var first = $("input,select,textarea", form); if (first) first.focus();
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var vals = {}, missing = [];
      opt.fields.forEach(function (f) {
        var el = form.elements[f.name];
        var v = f.type === "checkbox" ? el.checked : (el.value || "").trim();
        if (f.type === "number" && v !== "") v = Number(v);
        if ((f.type === "date" || f.nullable) && v === "") v = null;
        if (f.required && (v === "" || v === null)) missing.push(f.label);
        vals[f.name] = v;
      });
      var err = $(".form-error", wrap);
      if (missing.length) { err.hidden = false; err.textContent = "Please fill in: " + missing.join(", "); return; }
      var btn = $('button[type="submit"]', wrap); btn.disabled = true; btn.textContent = "Saving…";
      try { await opt.onSubmit(vals); closeModal(); }
      catch (ex) { err.hidden = false; err.textContent = ex.message || String(ex); btn.disabled = false; btn.textContent = opt.submitLabel || "Save"; }
    });
    return wrap;
  }
  function closeModal() { var m = $(".modal-back"); if (m) m.remove(); }
  function confirmBox(title, message, okLabel) {
    return new Promise(function (resolve) {
      closeModal();
      var wrap = document.createElement("div");
      wrap.className = "modal-back";
      wrap.innerHTML = '<div class="modal small" role="alertdialog" aria-modal="true"><div class="modal-head"><h2>' + esc(title) + '</h2></div><p>' + esc(message) +
        '</p><div class="modal-foot"><button class="btn ghost" data-no>Cancel</button><button class="btn danger" data-yes>' + esc(okLabel || "Yes") + "</button></div></div>";
      document.body.appendChild(wrap);
      $("[data-no]", wrap).onclick = function () { wrap.remove(); resolve(false); };
      $("[data-yes]", wrap).onclick = function () { wrap.remove(); resolve(true); };
    });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

  // ------------------------------------------------------------------
  //  Shell: login, top bar, sidebar
  // ------------------------------------------------------------------
  var LOGO = '<svg class="logo" viewBox="0 0 48 56" aria-hidden="true"><path d="M24 2 44 9v17c0 13-8.5 22.5-20 28C12.5 48.5 4 39 4 26V9z" fill="#13315c"/>' +
    '<path d="M24 6.5 40 12v14c0 10.6-6.6 18.6-16 23.4C14.6 44.6 8 36.6 8 26V12z" fill="none" stroke="#f4b942" stroke-width="2"/>' +
    '<path d="M15 34V20l9 9 9-9v14" fill="none" stroke="#f4b942" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var DISCLAIMER = "Roleplay site for the " + (CFG.serverName || "Roblox-Bloxburg Newport-Mesa USD") +
    " Discord server. All students and records are fictional. Not affiliated with the real Newport-Mesa Unified School District. Don't enter real personal information.";

  function normCode(v) { return String(v || "").trim().toUpperCase().replace(/\s+/g, ""); }
  // Checks the school code typed at sign-in. Returns an error message, or "" when it's fine.
  // A District Admin's code opens that school site; staff must use their own school's code.
  async function codeProblem(profile, raw) {
    var code = normCode(raw);
    if (!profile) return "";
    if (!code) {
      if (profile.role === "admin") { sessionStorage.removeItem("sis-site"); return ""; }
      if (profile.role === "pending" || profile.role === "inactive") return "";
      return "Type your school's code to sign in.";
    }
    var school = await DB.schoolForCode(code);
    if (!school) return "That school code wasn't found. Check it with your principal.";
    if (profile.role === "admin") { sessionStorage.setItem("sis-site", String(school.id)); return ""; }
    var mine = profile.school_id;
    if (profile.role === "student") { var st = byId("students", profile.student_id); mine = st ? st.school_id : null; }
    if (profile.role === "pending" && !mine) return "";
    if (String(mine) !== String(school.id)) return "That code is for " + school.name + ", which isn't your school.";
    return "";
  }

  function renderLogin(mode) {
    mode = mode || "signin";
    var app = $("#app");
    var demo = DB.isDemo;
    var body;
    if (demo) {
      var people = sortBy(S.data.profiles || [], function (p) { return L.roles.indexOf(p.role); }).filter(function (p) { return p.role !== "inactive"; });
      var studentDemo = (S.data.students || [])[0];
      var codes = (S.data.school_codes || []).map(function (c) { return schoolName(c.school_id) + ": " + c.code; }).join(" · ");
      body = '<h2>Try the demo</h2><p class="muted">This copy isn\'t connected to a database yet, so it runs on sample data saved in your browser. Type a school code, then pick an account.</p>' +
        '<div class="field"><label>School code</label><input id="demoCode" autocomplete="off" autocapitalize="characters" placeholder="e.g. HAWK01"><div class="hint">Demo codes: ' + esc(codes) + '. District Admins can leave it blank.</div></div>' +
        '<div class="form-error" id="demoErr" hidden></div>' +
        '<div class="demo-list">' + people.map(function (p) {
          return '<button class="demo-acct" data-demo="' + esc(p.id) + '"><strong>' + esc(p.full_name) + "</strong><span>" + esc(ROLE_LABEL[p.role]) + (p.position ? " · " + esc(p.position) : "") + "</span></button>";
        }).join("") +
        (studentDemo ? '<button class="demo-acct" data-demo-student="' + esc(studentDemo.id) + '"><strong>' + esc(fullName(studentDemo)) + "</strong><span>Student</span></button>" : "") +
        "</div>";
    } else if (mode === "signup") {
      body = '<h2>Request access</h2><p class="muted">Make an account with your school\'s code, then ask your principal or a District Admin to approve it.</p>' +
        '<form id="authForm">' + '<div class="field"><label>School code</label><input name="school_code" autocomplete="off" autocapitalize="characters" placeholder="e.g. HAWK01"><div class="hint">Your principal gives you this code. It puts you in your school. District office staff can leave it blank.</div></div>' +
        '<div class="field"><label>Your roleplay name</label><input name="full_name" required></div>' +
        '<div class="field"><label>Discord username</label><input name="discord" required></div>' +
        '<div class="field"><label>Email</label><input name="email" type="email" required autocomplete="email"></div>' +
        '<div class="field"><label>Password (8+ characters)</label><input name="password" type="password" minlength="8" required autocomplete="new-password"></div>' +
        '<div class="form-error" hidden></div><button class="btn primary full">Create account</button></form>' +
        '<p class="switch"><a href="#" data-mode="signin">Back to sign in</a></p>';
    } else if (mode === "forgot") {
      body = '<h2>Reset your password</h2><form id="authForm"><div class="field"><label>Email</label><input name="email" type="email" required></div>' +
        '<div class="form-error" hidden></div><button class="btn primary full">Email me a reset link</button></form>' +
        '<p class="switch"><a href="#" data-mode="signin">Back to sign in</a></p>';
    } else if (mode === "newpass") {
      body = '<h2>Choose a new password</h2><form id="authForm"><div class="field"><label>New password (8+ characters)</label><input name="password" type="password" minlength="8" required autocomplete="new-password"></div>' +
        '<div class="form-error" hidden></div><button class="btn primary full">Save password</button></form>';
    } else {
      body = '<h2>Staff and student sign in</h2><form id="authForm">' +
        '<div class="field"><label>School code</label><input name="school_code" autocomplete="off" autocapitalize="characters" placeholder="e.g. HAWK01"><div class="hint">The code for your school. District office staff can leave it blank.</div></div>' +
        '<div class="field"><label>Email</label><input name="email" type="email" required autocomplete="email"></div>' +
        '<div class="field"><label>Password</label><input name="password" type="password" required autocomplete="current-password"></div>' +
        '<div class="form-error" hidden></div><button class="btn primary full">Sign in</button></form>' +
        '<p class="switch"><a href="#" data-mode="forgot">Forgot password?</a> · <a href="#" data-mode="signup">Request access</a></p>';
    }
    app.innerHTML = '<div class="login-page"><div class="login-card"><div class="brand big">' + LOGO +
      '<div><div class="brand-name">' + esc(CFG.districtName || "Bloxburg NMUSD") + '</div><div class="brand-sub">Student Information System</div></div></div>' +
      body + '<p class="disclaimer">' + esc(DISCLAIMER) + "</p></div></div>";

    $all("[data-mode]", app).forEach(function (a) { a.onclick = function (e) { e.preventDefault(); renderLogin(a.getAttribute("data-mode")); }; });
    async function demoGo(profile) {
      var de = $("#demoErr");
      var msg = await codeProblem(profile, $("#demoCode").value);
      if (msg) { de.hidden = false; de.textContent = msg; return; }
      await DB.demoSignIn(profile.id); start();
    }
    $all("[data-demo]", app).forEach(function (b) { b.onclick = function () { demoGo(byId("profiles", b.getAttribute("data-demo"))); }; });
    $all("[data-demo-student]", app).forEach(function (b) {
      b.onclick = async function () {
        var sid = Number(b.getAttribute("data-demo-student"));
        var existing = (S.data.profiles || []).filter(function (p) { return p.role === "student" && p.student_id === sid; })[0];
        if (!existing) { existing = await DB.insert("profiles", { id: "student-" + sid, email: "student@example.com", full_name: fullName(byId("students", sid)), discord: "", position: "Student", role: "student", school_id: null, student_id: sid }); S.data.profiles.push(existing); }
        demoGo(existing);
      };
    });
    var form = $("#authForm", app);
    if (form) form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var err = $(".form-error", form), btn = $("button", form);
      var f = form.elements;
      err.hidden = true; btn.disabled = true;
      try {
        if (mode === "signin") {
          await DB.signIn(f.email.value.trim(), f.password.value);
          var prof = await DB.currentProfile();
          await load(["schools", "students"]);
          var problem = await codeProblem(prof, f.school_code.value);
          if (problem) { await DB.signOut(); throw new Error(problem); }
          start(); return;
        }
        if (mode === "signup") {
          var code = normCode(f.school_code.value);
          if (code) {
            var found = await DB.schoolForCode(code);
            if (!found) throw new Error("That school code wasn't found. Check it with your principal.");
          }
          var r = await DB.signUp(f.email.value.trim(), f.password.value, { full_name: f.full_name.value.trim(), discord: f.discord.value.trim(), school_code: code });
          if (r && r.session) { start(); return; }
          app.querySelector(".login-card").innerHTML = '<div class="brand big">' + LOGO + '<div><div class="brand-name">Check your email</div></div></div><p>We sent a confirmation link to ' + esc(f.email.value) + ". After you confirm, sign in and a District Admin will approve your access.</p>" +
            '<p class="switch"><a href="#" onclick="location.reload();return false;">Back to sign in</a></p>';
          return;
        }
        if (mode === "forgot") { await DB.resetPassword(f.email.value.trim()); err.hidden = false; err.className = "form-ok"; err.textContent = "If that email has an account, a reset link is on its way."; btn.disabled = false; return; }
        if (mode === "newpass") { await DB.updatePassword(f.password.value); toast("Password saved."); start(); return; }
      } catch (ex) { err.hidden = false; err.textContent = ex.message; btn.disabled = false; }
    });
  }

  function navItems() {
    if (is("student")) {
      return [["#/me", "My record", "user"], ["#/me/schedule", "Schedule & grades", "book"], ["#/me/attendance", "Attendance", "check"], ["#/me/transcript", "Transcript", "doc"], ["#/help", "Help", "help"]];
    }
    var items = [["#/dashboard", "Dashboard", "home"], ["#/students", "Students", "users"]];
    if (can.viewRequests()) items.push(["#/enrollment", "Enrollment & transfers", "inbox"]);
    items.push(["#/attendance", "Attendance", "check"]);
    items.push(["#/gradebook", is("teacher") ? "My classes" : "Gradebook", "book"]);
    items.push(["#/courses", "Master schedule", "grid"]);
    if (can.viewDiscipline() || is("teacher")) items.push(["#/discipline", "Discipline", "flag"]);
    if (can.viewCases()) items.push(["#/services", "Student Services", "heart"]);
    items.push(["#/schools", "Schools", "school"]);
    items.push(["#/staff", can.manageStaff() ? "Staff & access" : "Staff directory", "id"]);
    items.push(["#/help", "Help", "help"]);
    return items;
  }
  var ICONS = {
    home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    users: "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 19v-1a4 4 0 0 0-3-3.9M15.5 3.2a3.5 3.5 0 0 1 0 6.6",
    user: "M20 21v-1a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    inbox: "M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 13h5l1 3h6l1-3h5",
    check: "M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11",
    book: "M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h8",
    grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    flag: "M5 21V4M5 4h11l-2 4 2 4H5",
    heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
    school: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6",
    id: "M3 5h18v14H3zM8 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4M5 16c.5-1.5 1.7-2 3-2s2.5.5 3 2M14 9h4M14 13h4",
    help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01",
    doc: "M6 3h9l5 5v13H6zM14 3v6h6M9 13h8M9 17h6"
  };
  function icon(name) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[name] + '"/></svg>'; }

  function renderShell() {
    var p = S.profile;
    var school = is("admin") ? "District Office" : schoolName(curSchool());
    var siteName = curSchool() ? schoolName(curSchool()) : "All school sites";
    var switcher = is("admin") ? '<select id="siteSwitch" aria-label="School site"><option value="">All school sites</option>' + (S.data.schools || []).map(function (s) {
      return '<option value="' + s.id + '"' + (String(s.id) === String(S.school || "") ? " selected" : "") + ">" + esc(s.name) + "</option>"; }).join("") + "</select>"
      : '<span class="site-name">' + esc(siteName) + "</span>";
    $("#app").innerHTML =
      (DB.isDemo ? '<div class="demo-bar">Demo mode: sample data saved only in this browser. <button id="demoSwitch">Switch account</button><button id="demoReset">Reset sample data</button></div>' : "") +
      '<header class="topbar"><button class="icon-btn menu-btn" id="menuBtn" aria-label="Menu">☰</button>' +
      '<a class="brand" href="#/">' + LOGO + '<div><div class="brand-name">' + esc(CFG.districtName || "Bloxburg NMUSD") + '</div><div class="brand-sub">Student Information System</div></div></a>' +
      '<div class="site">' + switcher + "</div>" +
      (can.staff() ? '<div class="search"><input id="quickFind" placeholder="Find a student by name or ID" autocomplete="off"><div class="search-results" hidden></div></div>' : '<div class="spacer"></div>') +
      '<div class="who"><div class="who-name">' + esc(p.full_name || p.email) + '</div><div class="who-role">' + esc(ROLE_LABEL[p.role]) + (school ? " · " + esc(school) : "") + "</div></div>" +
      '<button class="btn ghost light" id="signOut">Sign out</button></header>' +
      '<div class="layout"><nav class="sidebar" id="sidebar">' + navItems().map(function (n) {
        return '<a href="' + n[0] + '" data-nav="' + n[0] + '">' + icon(n[2]) + "<span>" + esc(n[1]) + "</span></a>";
      }).join("") + '</nav><main id="main" tabindex="-1"></main></div>' +
      '<footer class="footer">' + esc(DISCLAIMER) + "</footer>";

    $("#signOut").onclick = async function () { await DB.signOut(); S.profile = null; location.hash = ""; start(); };
    $("#menuBtn").onclick = function () { $("#sidebar").classList.toggle("open"); };
    if ($("#siteSwitch")) $("#siteSwitch").onchange = function (e) {
      S.school = e.target.value ? Number(e.target.value) : null;
      if (S.school) sessionStorage.setItem("sis-site", String(S.school)); else sessionStorage.removeItem("sis-site");
      renderShell(); route();
    };
    if (DB.isDemo) {
      $("#demoSwitch").onclick = async function () { await DB.signOut(); S.profile = null; location.hash = ""; start(); };
      $("#demoReset").onclick = async function () {
        if (await confirmBox("Reset sample data?", "This puts the demo back to its starting records.", "Reset")) { DB.reset(); await DB.signOut(); location.hash = ""; start(); }
      };
    }
    var q = $("#quickFind");
    if (q) {
      var box = $(".search-results");
      q.addEventListener("input", function () {
        var t = q.value.trim().toLowerCase();
        if (!t) { box.hidden = true; return; }
        var hits = visibleStudents().filter(function (s) {
          return String(s.id).indexOf(t) === 0 || fullName(s).toLowerCase().indexOf(t) >= 0 || (s.roblox_username || "").toLowerCase().indexOf(t) >= 0;
        }).slice(0, 8);
        box.innerHTML = hits.length ? hits.map(function (s) {
          return '<a href="#/student/' + s.id + '"><span class="avatar sm">' + esc(initials(s)) + "</span><span><strong>" + esc(fullName(s)) + "</strong><small>" + s.id + " · " + esc(s.grade || "") + " · " + esc(schoolName(s.school_id)) + "</small></span></a>";
        }).join("") : '<div class="none">No students found</div>';
        box.hidden = false;
      });
      q.addEventListener("keydown", function (e) { if (e.key === "Enter") { var a = $("a", box); if (a) { location.hash = a.getAttribute("href"); } } });
      document.addEventListener("click", function (e) { if (!e.target.closest(".search")) { box.hidden = true; } });
      window.addEventListener("hashchange", function () { q.value = ""; box.hidden = true; });
    }
  }

  // ------------------------------------------------------------------
  //  Router
  // ------------------------------------------------------------------
  var ROUTES = [
    [/^#\/dashboard$/, pageDashboard],
    [/^#\/students$/, pageStudents],
    [/^#\/student\/(\d+)(?:\/(\w+))?$/, pageStudent],
    [/^#\/me(?:\/(\w+))?$/, pageMe],
    [/^#\/enrollment$/, pageEnrollment],
    [/^#\/attendance$/, pageAttendance],
    [/^#\/gradebook(?:\/(\d+))?$/, pageGradebook],
    [/^#\/courses$/, pageCourses],
    [/^#\/discipline$/, pageDiscipline],
    [/^#\/services$/, pageServices],
    [/^#\/schools$/, pageSchools],
    [/^#\/staff$/, pageStaff],
    [/^#\/help$/, pageHelp]
  ];
  async function route() {
    if (!S.profile) return;
    var h = location.hash || "";
    if (!h || h === "#/" || h === "#") { location.hash = is("student") ? "#/me" : "#/dashboard"; return; }
    var main = $("#main");
    if (!main) return;
    $all("[data-nav]").forEach(function (a) {
      var n = a.getAttribute("data-nav");
      a.classList.toggle("active", h === n || (n !== "#/me" && h.indexOf(n + "/") === 0) || (n === "#/students" && h.indexOf("#/student/") === 0));
    });
    $("#sidebar").classList.remove("open");
    for (var i = 0; i < ROUTES.length; i++) {
      var m = h.match(ROUTES[i][0]);
      if (m) {
        main.innerHTML = '<div class="loading">Loading…</div>';
        try { await ROUTES[i][1](main, m); } catch (e) { fail(e); main.innerHTML = '<div class="empty">This page couldn\'t load: ' + esc(e.message) + "</div>"; }
        main.focus({ preventScroll: true });
        return;
      }
    }
    main.innerHTML = '<div class="empty">Page not found. <a href="#/">Go home</a></div>';
  }
  window.addEventListener("hashchange", route);
  function refresh() { route(); }

  function pageHead(title, sub, actions) {
    return '<div class="page-head"><div><h1>' + esc(title) + "</h1>" + (sub ? '<p class="muted">' + sub + "</p>" : "") + "</div>" +
      '<div class="actions">' + (actions || "") + "</div></div>";
  }
  function table(headers, rows, emptyMsg) {
    if (!rows.length) return '<div class="empty">' + esc(emptyMsg || "Nothing here yet.") + "</div>";
    return '<div class="table-wrap"><table><thead><tr>' + headers.map(function (h) { return "<th>" + h + "</th>"; }).join("") +
      "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
  }
  function noAccess(main) { main.innerHTML = '<div class="empty">You don\'t have access to this page. Ask a District Admin if you need it.</div>'; }

  // ------------------------------------------------------------------
  //  Dashboard
  // ------------------------------------------------------------------
  async function pageDashboard(main) {
    if (is("student")) { location.hash = "#/me"; return; }
    var need = ["schools", "students", "attendance", "courses", "profiles"];
    if (can.viewRequests()) need.push("enrollment_requests");
    if (can.viewDiscipline()) need.push("discipline");
    if (can.viewCases()) need.push("cases");
    await load(need);
    var studs = visibleStudents(), ids = visibleIds();
    var active = studs.filter(function (s) { return s.status === "Active"; });
    var since = daysAgo(30);
    var att = (S.data.attendance || []).filter(function (a) { return ids[a.student_id] && a.date >= since; });
    var attOk = count(att, function (a) { return a.status === "Present" || a.status === "Tardy"; });
    var tiles = [["Active students", active.length, "#/students"], ["Attendance, last 30 days", pct(attOk, att.length), "#/attendance"]];
    var pend = [];
    if (can.viewRequests()) {
      pend = (S.data.enrollment_requests || []).filter(function (r) { return r.status === "Pending" && schoolScope(r.school_id); });
      tiles.push(["Enrollment requests waiting", pend.length, "#/enrollment"]);
    }
    if (can.viewDiscipline()) tiles.push(["Open discipline", count(S.data.discipline || [], function (d) { return ids[d.student_id] && d.status === "Open"; }), "#/discipline"]);
    if (can.viewCases()) tiles.push(["Open Student Services cases", count(S.data.cases || [], function (c) { return c.status !== "Closed"; }), "#/services"]);
    tiles.push(["Classes", visibleCourses().length, "#/courses"]);

    var gradesHtml = L.grades.map(function (g) {
      var n = count(active, function (s) { return s.grade === g; });
      return n ? { g: g, n: n } : null;
    }).filter(Boolean);
    var maxG = Math.max.apply(null, [1].concat(gradesHtml.map(function (x) { return x.n; })));
    var bySchool = (S.data.schools || []).filter(function (s) { return schoolScope(s.id); }).map(function (s) {
      return { name: s.name, n: count(active, function (x) { return String(x.school_id) === String(s.id); }) };
    });
    var maxS = Math.max.apply(null, [1].concat(bySchool.map(function (x) { return x.n; })));
    var recent = sortBy(studs, function (s) { return s.enroll_date || ""; }).reverse().slice(0, 6);
    var myClasses = is("teacher") ? visibleCourses().filter(function (c) { return c.teacher_id === S.profile.id; }) : [];
    var hour = new Date().getHours();
    var hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

    main.innerHTML = pageHead(hello + ", " + (S.profile.full_name || "there"), "<b>" + esc(curSchool() ? schoolName(curSchool()) : "All school sites") + "</b> · " + esc(ROLE_LABEL[role()]) + " · " + fmtDate(today())) +
      '<div class="tiles">' + tiles.map(function (t) { return '<a class="tile" href="' + t[2] + '"><div class="tile-num">' + esc(t[1]) + '</div><div class="tile-label">' + esc(t[0]) + "</div></a>"; }).join("") + "</div>" +
      '<div class="cols">' +
      (myClasses.length ? '<section class="card"><h2>My classes</h2>' + myClasses.map(function (c) {
        var n = count(S.data.enrollments || [], function (e) { return String(e.course_id) === String(c.id); });
        return '<a class="list-row" href="#/gradebook/' + c.id + '"><span><strong>' + esc(c.name) + "</strong><small>Period " + esc(c.period || "–") + " · " + esc(c.room || "") + "</small></span><span>" + n + " students</span></a>";
      }).join("") + "</section>" : "") +
      '<section class="card"><h2>Active students by grade</h2>' + (gradesHtml.length ? gradesHtml.map(function (x) {
        return '<div class="bar-row"><span class="bar-label">' + esc(x.g) + '</span><span class="bar"><span style="width:' + Math.round(x.n / maxG * 100) + '%"></span></span><span class="bar-num">' + x.n + "</span></div>";
      }).join("") : '<div class="empty small">No active students yet.</div>') + "</section>" +
      '<section class="card"><h2>Active students by school</h2>' + (bySchool.length ? bySchool.map(function (x) {
        return '<div class="bar-row"><span class="bar-label wide">' + esc(x.name) + '</span><span class="bar"><span style="width:' + Math.round(x.n / maxS * 100) + '%"></span></span><span class="bar-num">' + x.n + "</span></div>";
      }).join("") : '<div class="empty small">No schools yet.</div>') + "</section>" +
      '<section class="card"><h2>Newest students</h2>' + (recent.length ? recent.map(function (s) {
        return '<a class="list-row" href="#/student/' + s.id + '"><span class="avatar sm">' + esc(initials(s)) + '</span><span class="grow"><strong>' + esc(fullName(s)) + "</strong><small>" + s.id + " · " + esc(s.grade || "") + " · " + esc(schoolName(s.school_id)) + "</small></span>" + badge(s.status) + "</a>";
      }).join("") : '<div class="empty small">No students yet.</div>') + "</section>" +
      (can.viewRequests() ? '<section class="card"><h2>Enrollment requests waiting</h2>' + (pend.length ? pend.slice(0, 6).map(function (r) {
        return '<a class="list-row" href="#/enrollment"><span class="grow"><strong>' + esc(r.student_name) + "</strong><small>" + esc(r.request_type) + " · " + esc(r.grade || "") + " · " + esc(schoolName(r.school_id)) + "</small></span><span class=\"muted\">" + fmtDate(r.request_date) + "</span></a>";
      }).join("") : '<div class="empty small">Nothing waiting.</div>') + "</section>" : "") +
      "</div>";
  }

  // ------------------------------------------------------------------
  //  Students list
  // ------------------------------------------------------------------
  var STUDENT_FIELDS = function () {
    return [
      { name: "first_name", label: "First name", required: true },
      { name: "last_name", label: "Last name", required: true },
      { name: "roblox_username", label: "Roblox username" },
      { name: "discord_username", label: "Discord username" },
      { name: "school_id", label: "School", type: "select", options: schoolOptions(), required: true },
      { name: "grade", label: "Grade", type: "select", options: L.grades, required: true },
      { name: "status", label: "Status", type: "select", options: L.studentStatus },
      { name: "enrollment_type", label: "Enrollment type", type: "select", options: L.enrollTypes },
      { name: "enroll_date", label: "Enroll date", type: "date" },
      { name: "previous_school", label: "Previous school" },
      { name: "homeroom", label: "Homeroom" },
      { name: "counselor", label: "Counselor" },
      { name: "notes", label: "Notes", type: "textarea", wide: true }
    ];
  };
  function studentForm(values, onSaved) {
    var isNew = !values || !values.id;
    openForm({
      title: isNew ? "Add a student" : "Edit " + fullName(values),
      intro: isNew ? "Roleplay info only. A student ID is assigned when you save." : "",
      fields: STUDENT_FIELDS(),
      values: Object.assign({ status: "Active", enrollment_type: "New", enroll_date: today(), school_id: defaultSchool() }, values || {}),
      submitLabel: isNew ? "Add student" : "Save changes",
      onSubmit: async function (v) {
        v.school_id = v.school_id ? Number(v.school_id) : null;
        var row = isNew ? await DB.insert("students", v) : await DB.update("students", values.id, v);
        toast(isNew ? "Added " + fullName(row) + " (ID " + row.id + ")." : "Saved.");
        if (onSaved) onSaved(row);
      }
    });
  }

  async function pageStudents(main) {
    if (!can.staff()) return noAccess(main);
    await load(["schools", "students"]);
    var st = { q: "", school: "", grade: "", status: "Active" };
    main.innerHTML = pageHead("Students", "Search, filter and open any student record you have access to.",
      (can.addStudent() ? '<button class="btn primary" id="addStu">+ Add student</button>' : "") + '<button class="btn ghost" id="exportCsv">Export CSV</button>') +
      '<div class="filters"><input id="fq" placeholder="Name, ID, Roblox or Discord">' +
      (is("admin") && !S.school ? '<select id="fs"><option value="">All schools</option>' + (S.data.schools || []).map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + "</option>"; }).join("") + "</select>" : "") +
      '<select id="fg"><option value="">All grades</option>' + L.grades.map(function (g) { return "<option>" + g + "</option>"; }).join("") + "</select>" +
      '<select id="ft"><option value="">All statuses</option>' + L.studentStatus.map(function (g) { return "<option" + (g === "Active" ? " selected" : "") + ">" + g + "</option>"; }).join("") + "</select>" +
      '<span class="muted" id="fcount"></span></div><div id="list"></div>';
    function rows() {
      var q = st.q.toLowerCase();
      return sortBy(visibleStudents().filter(function (s) {
        if (st.school && String(s.school_id) !== st.school) return false;
        if (st.grade && s.grade !== st.grade) return false;
        if (st.status && s.status !== st.status) return false;
        if (q) {
          var hay = [s.id, s.first_name, s.last_name, s.roblox_username, s.discord_username].join(" ").toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      }), function (s) { return (s.last_name + " " + s.first_name).toLowerCase(); });
    }
    function draw() {
      var r = rows();
      $("#fcount").textContent = r.length + (r.length === 1 ? " student" : " students");
      $("#list").innerHTML = table(["ID", "Name", "Grade", "School", "Roblox", "Discord", "Status"], r.map(function (s) {
        return '<tr class="click" data-href="#/student/' + s.id + '"><td class="mono">' + s.id + '</td><td><span class="name-cell"><span class="avatar sm">' + esc(initials(s)) + "</span>" + esc(s.last_name + ", " + s.first_name) + "</span></td><td>" +
          esc(s.grade) + "</td><td>" + esc(schoolName(s.school_id)) + "</td><td>" + esc(s.roblox_username) + "</td><td>" + esc(s.discord_username) + "</td><td>" + badge(s.status) + "</td></tr>";
      }), "No students match these filters.");
      $all("tr.click", main).forEach(function (tr) { tr.onclick = function () { location.hash = tr.getAttribute("data-href"); }; });
    }
    $("#fq").oninput = function (e) { st.q = e.target.value; draw(); };
    if ($("#fs")) $("#fs").onchange = function (e) { st.school = e.target.value; draw(); };
    $("#fg").onchange = function (e) { st.grade = e.target.value; draw(); };
    $("#ft").onchange = function (e) { st.status = e.target.value; draw(); };
    if ($("#addStu")) $("#addStu").onclick = function () { studentForm(null, function (row) { location.hash = "#/student/" + row.id; }); };
    $("#exportCsv").onclick = function () {
      var cols = ["id", "first_name", "last_name", "grade", "status", "roblox_username", "discord_username", "enrollment_type", "enroll_date", "previous_school", "homeroom", "counselor"];
      var lines = [cols.concat(["school"]).join(",")].concat(rows().map(function (s) {
        return cols.map(function (c) { return csv(s[c]); }).concat([csv(schoolName(s.school_id))]).join(",");
      }));
      download("students-" + today() + ".csv", lines.join("\n"));
    };
    draw();
  }
  function csv(v) { v = v == null ? "" : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function download(name, text) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  // ------------------------------------------------------------------
  //  Student record (staff view and student portal share this)
  // ------------------------------------------------------------------
  async function pageMe(main, m) {
    if (!is("student")) { location.hash = "#/dashboard"; return; }
    if (!S.profile.student_id) { main.innerHTML = '<div class="empty">Your login isn\'t linked to a student record yet. Ask the front office to link it.</div>'; return; }
    await studentRecord(main, S.profile.student_id, m[1] || "overview", true);
  }
  async function pageStudent(main, m) {
    if (!can.staff()) return noAccess(main);
    await studentRecord(main, m[1], m[2] || "overview", false);
  }
  async function studentRecord(main, sid, tab, portal) {
    var need = ["schools", "students", "contacts", "courses", "enrollments", "attendance", "profiles"];
    if (!portal && can.viewDiscipline()) need.push("discipline");
    if (!portal && can.viewCases()) need.push("cases");
    await load(need);
    var s = byId("students", sid);
    if (!s || !visibleIds()[s.id]) { main.innerHTML = '<div class="empty">That student isn\'t in your records, or you don\'t have access.</div>'; return; }
    var base = portal ? "#/me" : "#/student/" + s.id;
    var tabs = [["overview", "Demographics"], ["contacts", "Contacts"], ["schedule", "Schedule & grades"], ["attendance", "Attendance"]];
    if (!portal && (can.viewDiscipline() || is("teacher"))) tabs.push(["discipline", "Discipline"]);
    if (!portal && can.viewCases()) tabs.push(["counseling", "Student Services"]);
    tabs.push(["transcript", "Transcript"]);
    if (!tabs.some(function (t) { return t[0] === tab; })) tab = "overview";
    var att = (S.data.attendance || []).filter(function (a) { return String(a.student_id) === String(s.id); });
    var enr = (S.data.enrollments || []).filter(function (e) { return String(e.student_id) === String(s.id); });

    main.innerHTML =
      (portal ? "" : '<a class="back" href="#/students">← All students</a>') +
      '<div class="student-head card"><div class="avatar lg">' + esc(initials(s)) + '</div><div class="grow"><h1>' + esc(fullName(s)) + "</h1>" +
      '<div class="facts"><span><b>ID</b> ' + s.id + "</span><span><b>Grade</b> " + esc(s.grade) + "</span><span><b>School</b> " + esc(schoolName(s.school_id)) + "</span>" +
      (s.homeroom ? "<span><b>Homeroom</b> " + esc(s.homeroom) + "</span>" : "") + (s.counselor ? "<span><b>Counselor</b> " + esc(s.counselor) + "</span>" : "") + "</div></div>" +
      '<div class="head-side">' + badge(s.status) + '<div class="mini-stats"><span><b>' + gpa(enr) + "</b> GPA</span><span><b>" + pct(count(att, function (a) { return a.status === "Present" || a.status === "Tardy"; }), att.length) + "</b> attendance</span></div>" +
      (!portal && can.editStudent() ? '<div class="row-btns"><button class="btn ghost" id="editStu">Edit</button>' + (can.deleteStudent() ? '<button class="btn ghost danger-text" id="delStu">Delete</button>' : "") + "</div>" : "") +
      "</div></div>" +
      '<div class="tabs">' + tabs.map(function (t) { return '<a href="' + base + (t[0] === "overview" ? "" : "/" + t[0]) + '" class="' + (t[0] === tab ? "active" : "") + '">' + esc(t[1]) + "</a>"; }).join("") + "</div>" +
      '<div id="tabBody"></div>';

    if ($("#editStu")) $("#editStu").onclick = function () { studentForm(s, refresh); };
    if ($("#delStu")) $("#delStu").onclick = async function () {
      if (await confirmBox("Delete " + fullName(s) + "?", "This removes the student and their schedule, grades, attendance, contacts, discipline and cases. It can't be undone. Most of the time, changing their status to Withdrawn is better.", "Delete forever")) {
        try { await DB.remove("students", s.id); toast("Deleted."); location.hash = "#/students"; } catch (e) { fail(e); }
      }
    };
    var body = $("#tabBody");
    ({ overview: tabOverview, contacts: tabContacts, schedule: tabSchedule, attendance: tabAttendance, discipline: tabDiscipline, counseling: tabCounseling, transcript: tabTranscript })[tab](body, s, portal, enr, att);
  }

  function dl(pairs) {
    return '<dl class="dl">' + pairs.map(function (p) { return "<dt>" + esc(p[0]) + "</dt><dd>" + (p[2] ? p[1] : esc(p[1] || "—")) + "</dd>"; }).join("") + "</dl>";
  }
  function tabOverview(body, s, portal) {
    body.innerHTML = '<div class="cols two"><section class="card"><h2>Student</h2>' + dl([
      ["First name", s.first_name], ["Last name", s.last_name], ["Student ID", String(s.id)], ["Grade", s.grade],
      ["Roblox username", s.roblox_username], ["Discord username", s.discord_username]]) + "</section>" +
      '<section class="card"><h2>Enrollment</h2>' + dl([
        ["School", schoolName(s.school_id)], ["Status", badge(s.status), true], ["Enrollment type", s.enrollment_type],
        ["Enroll date", fmtDate(s.enroll_date)], ["Previous school", s.previous_school], ["Homeroom", s.homeroom], ["Counselor", s.counselor]]) + "</section>" +
      (!portal && s.notes ? '<section class="card wide"><h2>Notes</h2><p class="pre">' + esc(s.notes) + "</p></section>" : "") + "</div>";
  }

  function tabContacts(body, s, portal) {
    var rows = (S.data.contacts || []).filter(function (c) { return String(c.student_id) === String(s.id); });
    var edit = !portal && can.editStudent();
    var fields = [
      { name: "name", label: "Name (roleplay)", required: true },
      { name: "relationship", label: "Relationship", type: "select", options: L.relationships },
      { name: "discord", label: "Discord username" }, { name: "roblox", label: "Roblox username" },
      { name: "lives_with", label: "Student lives with this contact", type: "checkbox" },
      { name: "emergency", label: "Emergency contact", type: "checkbox" },
      { name: "notes", label: "Notes", type: "textarea", wide: true }];
    body.innerHTML = '<div class="section-head"><h2>Parents and guardians (roleplay)</h2>' + (edit ? '<button class="btn primary" id="addC">+ Add contact</button>' : "") + "</div>" +
      table(["Name", "Relationship", "Discord", "Roblox", "Lives with", "Emergency", ""], rows.map(function (c) {
        return "<tr><td>" + esc(c.name) + "</td><td>" + esc(c.relationship) + "</td><td>" + esc(c.discord) + "</td><td>" + esc(c.roblox) + "</td><td>" + (c.lives_with ? "Yes" : "") + "</td><td>" + (c.emergency ? "Yes" : "") +
          "</td><td class=\"right\">" + (edit ? '<button class="link" data-edit="' + c.id + '">Edit</button> <button class="link danger-text" data-del="' + c.id + '">Remove</button>' : "") + "</td></tr>";
      }), "No contacts on file.");
    if (!edit) return;
    $("#addC").onclick = function () {
      openForm({ title: "Add a contact", fields: fields, values: { relationship: "Guardian" }, onSubmit: async function (v) { v.student_id = s.id; await DB.insert("contacts", v); toast("Contact added."); refresh(); } });
    };
    $all("[data-edit]", body).forEach(function (b) {
      var c = byId("contacts", b.getAttribute("data-edit"));
      b.onclick = function () { openForm({ title: "Edit contact", fields: fields, values: c, onSubmit: async function (v) { await DB.update("contacts", c.id, v); toast("Saved."); refresh(); } }); };
    });
    $all("[data-del]", body).forEach(function (b) {
      b.onclick = async function () { if (await confirmBox("Remove this contact?", "This can't be undone.", "Remove")) { try { await DB.remove("contacts", b.getAttribute("data-del")); refresh(); } catch (e) { fail(e); } } };
    });
  }

  function tabSchedule(body, s, portal, enr) {
    var edit = !portal && can.editSchedules();
    var rows = sortBy(enr, function (e) { var c = byId("courses", e.course_id) || {}; return (e.term || "") + String(c.period || "").padStart(3, "0"); });
    body.innerHTML = '<div class="section-head"><h2>Schedule and grades</h2>' + (edit ? '<button class="btn primary" id="addE">+ Add class</button>' : "") + "</div>" +
      table(["Period", "Class", "Teacher", "Room", "Term", "Mark", "Comment", ""], rows.map(function (e) {
        var c = byId("courses", e.course_id) || { name: "(removed class)" };
        var gradeOk = !portal && can.gradeCourse(c);
        return "<tr><td>" + esc(c.period) + "</td><td><strong>" + esc(c.name) + '</strong> <span class="muted">' + esc(c.code || "") + "</span></td><td>" + esc(c.teacher) + "</td><td>" + esc(c.room) + "</td><td>" + esc(e.term) +
          '</td><td><span class="mark">' + esc(e.mark || "–") + "</span></td><td>" + esc(e.comment) + '</td><td class="right">' +
          (gradeOk ? '<button class="link" data-grade="' + e.id + '">Grade</button> ' : "") + (edit ? '<button class="link danger-text" data-drop="' + e.id + '">Drop</button>' : "") + "</td></tr>";
      }), portal ? "You don't have any classes yet." : "Not scheduled in any classes yet.") +
      '<p class="muted small">GPA counts letter marks only (A = 4.0). Current GPA: <b>' + gpa(enr) + "</b></p>";
    if (edit) $("#addE").onclick = function () {
      var taken = {}; enr.forEach(function (e) { taken[e.course_id] = true; });
      var opts = sortBy(visibleCourses().filter(function (c) { return String(c.school_id) === String(s.school_id) && !taken[c.id]; }), function (c) { return String(c.period).padStart(3, "0"); })
        .map(function (c) { return { value: c.id, label: "P" + (c.period || "–") + " · " + c.name + (c.teacher ? " · " + c.teacher : "") + (c.term ? " (" + c.term + ")" : "") }; });
      if (!opts.length) { toast("No open classes at this school. Add classes in Master schedule first.", "err"); return; }
      openForm({ title: "Add " + fullName(s) + " to a class", fields: [{ name: "course_id", label: "Class", type: "select", options: opts, required: true }],
        onSubmit: async function (v) { var c = byId("courses", v.course_id); await DB.insert("enrollments", { student_id: s.id, course_id: Number(v.course_id), term: c ? c.term : null, mark: null, comment: null }); toast("Added to class."); refresh(); } });
    };
    $all("[data-grade]", body).forEach(function (b) {
      var e = byId("enrollments", b.getAttribute("data-grade"));
      b.onclick = function () {
        openForm({ title: "Grade", fields: [{ name: "mark", label: "Mark", type: "select", options: L.marks }, { name: "comment", label: "Comment", type: "textarea", wide: true }], values: e,
          onSubmit: async function (v) { await DB.update("enrollments", e.id, { mark: v.mark || null, comment: v.comment || null }); toast("Grade saved."); refresh(); } });
      };
    });
    $all("[data-drop]", body).forEach(function (b) {
      b.onclick = async function () { if (await confirmBox("Drop this class?", "The student's mark for this class is removed too.", "Drop")) { try { await DB.remove("enrollments", b.getAttribute("data-drop")); refresh(); } catch (e) { fail(e); } } };
    });
  }

  function attSummary(att) {
    var c = {}; L.attStatus.forEach(function (k) { c[k] = count(att, function (a) { return a.status === k; }); });
    return '<div class="tiles small">' + L.attStatus.map(function (k) { return '<div class="tile static"><div class="tile-num">' + c[k] + '</div><div class="tile-label">' + k + "</div></div>"; }).join("") +
      '<div class="tile static"><div class="tile-num">' + pct(c.Present + c.Tardy, att.length) + '</div><div class="tile-label">Attendance rate</div></div></div>';
  }
  function tabAttendance(body, s, portal, enr, att) {
    var edit = !portal && can.takeAttendance();
    var rows = sortBy(att, function (a) { return a.date; }).reverse();
    body.innerHTML = attSummary(att) + '<div class="section-head"><h2>Attendance history</h2>' + (edit ? '<button class="btn primary" id="addA">+ Add record</button>' : "") + "</div>" +
      table(["Date", "Session", "Status", "Notes", "Recorded by", ""], rows.map(function (a) {
        return "<tr><td>" + fmtDate(a.date) + "</td><td>" + esc(a.session) + "</td><td>" + badge(a.status) + "</td><td>" + esc(a.notes) + "</td><td>" + esc(a.recorded_by) + '</td><td class="right">' +
          (edit ? '<button class="link" data-edit="' + a.id + '">Edit</button>' : "") + "</td></tr>";
      }), "No attendance records yet.");
    var fields = [{ name: "date", label: "Date", type: "date", required: true }, { name: "session", label: "Session / period", placeholder: "RP Session" },
      { name: "status", label: "Status", type: "select", options: L.attStatus }, { name: "notes", label: "Notes", type: "textarea", wide: true }];
    if (!edit) return;
    $("#addA").onclick = function () {
      openForm({ title: "Add attendance for " + fullName(s), fields: fields, values: { date: today(), session: "RP Session", status: "Present" },
        onSubmit: async function (v) { v.student_id = s.id; v.recorded_by = staffName(); await DB.insert("attendance", v); toast("Saved."); refresh(); } });
    };
    $all("[data-edit]", body).forEach(function (b) {
      var a = byId("attendance", b.getAttribute("data-edit"));
      b.onclick = function () { openForm({ title: "Edit attendance", fields: fields, values: a, onSubmit: async function (v) { await DB.update("attendance", a.id, v); toast("Saved."); refresh(); } }); };
    });
  }

  var DISC_FIELDS = function (withStudent) {
    var f = [];
    if (withStudent) f.push({ name: "student_id", label: "Student", type: "select", options: studentOptions(), required: true, wide: true });
    return f.concat([
      { name: "date", label: "Date", type: "date", required: true },
      { name: "incident", label: "Incident", type: "select", options: L.incidents, required: true },
      { name: "location", label: "Where", placeholder: "Classroom, hallway, Discord…" },
      { name: "action", label: "Action taken", type: "select", options: [""].concat(L.actions) },
      { name: "days", label: "Days (if suspension)", type: "number", step: "0.5" },
      { name: "status", label: "Status", type: "select", options: L.disciplineStatus },
      { name: "description", label: "What happened", type: "textarea", wide: true }]);
  };
  function tabDiscipline(body, s) {
    var rows = sortBy((S.data.discipline || []).filter(function (d) { return String(d.student_id) === String(s.id); }), function (d) { return d.date; }).reverse();
    body.innerHTML = '<div class="section-head"><h2>Discipline</h2>' + (can.addDiscipline() ? '<button class="btn primary" id="addD">+ New referral</button>' : "") + "</div>" +
      (can.viewDiscipline() ? table(["Date", "Incident", "Action", "Days", "Reported by", "Status", ""], rows.map(function (d) {
        return "<tr><td>" + fmtDate(d.date) + "</td><td><strong>" + esc(d.incident) + "</strong><div class=\"muted small\">" + esc(d.description) + "</div></td><td>" + esc(d.action) + "</td><td>" + esc(d.days) + "</td><td>" + esc(d.reported_by) + "</td><td>" + badge(d.status) +
          '</td><td class="right">' + (can.editDiscipline() ? '<button class="link" data-edit="' + d.id + '">Edit</button>' : "") + "</td></tr>";
      }), "No discipline on record.") : '<div class="empty">Teachers can write referrals here. Site admins review them.</div>');
    if ($("#addD")) $("#addD").onclick = function () {
      openForm({ title: "Discipline referral for " + fullName(s), fields: DISC_FIELDS(false).filter(function (f) { return can.editDiscipline() || ["action", "days", "status"].indexOf(f.name) < 0; }),
        values: { date: today(), status: "Open" },
        onSubmit: async function (v) { v.student_id = s.id; v.reported_by = staffName(); if (!v.status) v.status = "Open"; if (v.days === "") v.days = null; await DB.insert("discipline", v); toast("Referral saved."); refresh(); } });
    };
    $all("[data-edit]", body).forEach(function (b) {
      var d = byId("discipline", b.getAttribute("data-edit"));
      b.onclick = function () { openForm({ title: "Edit discipline", fields: DISC_FIELDS(false), values: d, onSubmit: async function (v) { if (v.days === "") v.days = null; await DB.update("discipline", d.id, v); toast("Saved."); refresh(); } }); };
    });
  }

  var CASE_FIELDS = function (withStudent) {
    var f = [];
    if (withStudent) f.push({ name: "student_id", label: "Student", type: "select", options: studentOptions(), required: true, wide: true });
    var staff = (S.data.profiles || []).filter(function (p) { return p.role === "student_services" || p.role === "admin"; }).map(function (p) { return p.full_name; });
    return f.concat([
      { name: "opened", label: "Opened", type: "date", required: true },
      { name: "case_type", label: "Type", type: "select", options: L.caseTypes, required: true },
      { name: "assigned_to", label: "Assigned to", type: "select", options: [""].concat(staff) },
      { name: "status", label: "Status", type: "select", options: L.caseStatus },
      { name: "closed", label: "Closed on", type: "date" },
      { name: "summary", label: "Summary", type: "textarea", wide: true, required: true },
      { name: "notes", label: "Case notes (private)", type: "textarea", wide: true }]);
  };
  function caseRow(c, withStudent) {
    var st = byId("students", c.student_id);
    return "<tr><td>" + fmtDate(c.opened) + "</td>" + (withStudent ? '<td><a href="#/student/' + c.student_id + '/counseling">' + esc(fullName(st)) + "</a></td>" : "") + "<td>" + esc(c.case_type) + '</td><td>' + esc(c.summary) + "</td><td>" + esc(c.assigned_to) + "</td><td>" + badge(c.status) +
      '</td><td class="right"><button class="link" data-edit="' + c.id + '">Open</button></td></tr>';
  }
  function bindCaseEdit(root) {
    $all("[data-edit]", root).forEach(function (b) {
      var c = byId("cases", b.getAttribute("data-edit"));
      b.onclick = function () {
        openForm({ title: "Student Services case", fields: CASE_FIELDS(false), values: c,
          onSubmit: async function (v) { if (v.status === "Closed" && !v.closed) v.closed = today(); await DB.update("cases", c.id, v); toast("Saved."); refresh(); } });
      };
    });
  }
  function tabCounseling(body, s) {
    var rows = sortBy((S.data.cases || []).filter(function (c) { return String(c.student_id) === String(s.id); }), function (c) { return c.opened; }).reverse();
    body.innerHTML = '<div class="notice">Private: only District Admins and Student Services can see this tab.</div><div class="section-head"><h2>Student Services cases</h2><button class="btn primary" id="addCase">+ Open a case</button></div>' +
      table(["Opened", "Type", "Summary", "Assigned to", "Status", ""], rows.map(function (c) { return caseRow(c, false); }), "No cases for this student.");
    $("#addCase").onclick = function () {
      openForm({ title: "Open a case for " + fullName(s), fields: CASE_FIELDS(false), values: { opened: today(), status: "Open", assigned_to: S.profile.full_name },
        onSubmit: async function (v) { v.student_id = s.id; await DB.insert("cases", v); toast("Case opened."); refresh(); } });
    };
    bindCaseEdit(body);
  }

  function tabTranscript(body, s, portal, enr) {
    var terms = {};
    enr.forEach(function (e) { var t = e.term || "No term"; (terms[t] = terms[t] || []).push(e); });
    var termNames = Object.keys(terms).sort(function (a, b) { return L.terms.indexOf(a) - L.terms.indexOf(b); });
    var credits = 0;
    enr.forEach(function (e) { var c = byId("courses", e.course_id); if (e.mark && e.mark !== "F" && e.mark !== "NP" && e.mark !== "I") credits += Number((c && c.credits) || 5); });
    body.innerHTML = '<div class="section-head"><h2>Transcript and report card</h2><button class="btn ghost" id="printT">Print</button></div>' +
      '<div class="card transcript"><div class="transcript-head">' + LOGO + "<div><strong>" + esc(CFG.districtName || "Bloxburg NMUSD") + "</strong><div>" + esc(schoolName(s.school_id)) + '</div></div><div class="right"><strong>Unofficial roleplay transcript</strong><div>Printed ' + fmtDate(today()) + "</div></div></div>" +
      dl([["Student", fullName(s)], ["Student ID", String(s.id)], ["Grade", s.grade], ["Cumulative GPA", gpa(enr)], ["Credits earned", String(credits)]]) +
      (termNames.length ? termNames.map(function (t) {
        return "<h3>" + esc(t) + ' <span class="muted">· term GPA ' + gpa(terms[t]) + "</span></h3>" + table(["Class", "Teacher", "Credits", "Mark"], terms[t].map(function (e) {
          var c = byId("courses", e.course_id) || {};
          return "<tr><td>" + esc(c.name) + "</td><td>" + esc(c.teacher) + "</td><td>" + esc(c.credits || 5) + '</td><td><span class="mark">' + esc(e.mark || "In progress") + "</span></td></tr>";
        }));
      }).join("") : '<div class="empty">No classes yet.</div>') + '<p class="muted small">' + esc(DISCLAIMER) + "</p></div>";
    $("#printT").onclick = function () { window.print(); };
  }

  // ------------------------------------------------------------------
  //  Enrollment and transfers
  // ------------------------------------------------------------------
  async function pageEnrollment(main) {
    if (!can.viewRequests()) return noAccess(main);
    await load(["schools", "students", "enrollment_requests"]);
    var filter = "Pending";
    var fields = [
      { name: "request_date", label: "Request date", type: "date", required: true },
      { name: "request_type", label: "Type", type: "select", options: L.enrollTypes },
      { name: "student_name", label: "Student's roleplay name", required: true },
      { name: "grade", label: "Grade", type: "select", options: L.grades },
      { name: "roblox_username", label: "Roblox username" }, { name: "discord_username", label: "Discord username" },
      { name: "school_id", label: "School requested", type: "select", options: schoolOptions(), required: true },
      { name: "previous_school", label: "Previous school (transfers)" },
      { name: "ticket", label: "Ticket channel", placeholder: "#transfer-username" },
      { name: "notes", label: "Notes", type: "textarea", wide: true }];
    main.innerHTML = pageHead("Enrollment & transfers", "Log each enrollment or transfer ticket here, then approve it to create the student record.",
      can.editRequests() ? '<button class="btn primary" id="addR">+ New request</button>' : "") +
      '<div class="seg" id="seg">' + ["Pending", "Approved", "Denied", "All"].map(function (x) { return '<button data-f="' + x + '"' + (x === filter ? ' class="active"' : "") + ">" + x + "</button>"; }).join("") + '</div><div id="list"></div>';
    function draw() {
      var rows = sortBy((S.data.enrollment_requests || []).filter(function (r) {
        return schoolScope(r.school_id) && (filter === "All" || r.status === filter);
      }), function (r) { return r.request_date || ""; }).reverse();
      $("#list").innerHTML = table(["Date", "Student", "Type", "Grade", "School", "Previous school", "Ticket", "Status", ""], rows.map(function (r) {
        var acts = "";
        if (can.editRequests()) {
          if (r.status === "Pending") acts = '<button class="btn small primary" data-approve="' + r.id + '">Approve</button> <button class="btn small ghost" data-deny="' + r.id + '">Deny</button> ';
          acts += '<button class="link" data-edit="' + r.id + '">Edit</button>';
        }
        if (r.student_id) acts = '<a class="link" href="#/student/' + r.student_id + '">Open record</a> ' + acts;
        return "<tr><td>" + fmtDate(r.request_date) + "</td><td><strong>" + esc(r.student_name) + '</strong><div class="muted small">' + esc([r.roblox_username, r.discord_username].filter(Boolean).join(" · ")) + "</div></td><td>" + esc(r.request_type) + "</td><td>" + esc(r.grade) + "</td><td>" +
          esc(schoolName(r.school_id)) + "</td><td>" + esc(r.previous_school) + "</td><td>" + esc(r.ticket) + "</td><td>" + badge(r.status) + (r.processed_by ? '<div class="muted small">by ' + esc(r.processed_by) + "</div>" : "") + '</td><td class="right nowrap">' + acts + "</td></tr>";
      }), "No " + (filter === "All" ? "" : filter.toLowerCase() + " ") + "requests.");
      $all("[data-approve]").forEach(function (b) { b.onclick = function () { approve(byId("enrollment_requests", b.getAttribute("data-approve"))); }; });
      $all("[data-deny]").forEach(function (b) {
        b.onclick = async function () {
          var r = byId("enrollment_requests", b.getAttribute("data-deny"));
          if (await confirmBox("Deny " + r.student_name + "'s request?", "You can change it back later with Edit.", "Deny")) {
            try { await DB.update("enrollment_requests", r.id, { status: "Denied", processed_by: staffName() }); toast("Request denied."); refresh(); } catch (e) { fail(e); }
          }
        };
      });
      $all("[data-edit]").forEach(function (b) {
        var r = byId("enrollment_requests", b.getAttribute("data-edit"));
        b.onclick = function () {
          openForm({ title: "Edit request", fields: fields.concat([{ name: "status", label: "Status", type: "select", options: L.requestStatus }]), values: r,
            onSubmit: async function (v) { v.school_id = Number(v.school_id); await DB.update("enrollment_requests", r.id, v); toast("Saved."); refresh(); } });
        };
      });
    }
    function approve(r) {
      var parts = String(r.student_name || "").trim().split(/\s+/);
      var first = parts.shift() || "", last = parts.join(" ");
      openForm({
        title: "Approve and create student record", intro: "Check the details. Saving creates the student, assigns an ID, and marks the request approved.",
        fields: STUDENT_FIELDS(), submitLabel: "Approve and enroll",
        values: { first_name: first, last_name: last, roblox_username: r.roblox_username, discord_username: r.discord_username, school_id: r.school_id, grade: r.grade, status: "Active",
          enrollment_type: r.request_type, enroll_date: today(), previous_school: r.previous_school, notes: r.ticket ? "Enrolled from ticket " + r.ticket : "" },
        onSubmit: async function (v) {
          v.school_id = Number(v.school_id);
          var stu = await DB.insert("students", v);
          await DB.update("enrollment_requests", r.id, { status: "Approved", processed_by: staffName(), student_id: stu.id });
          toast(fullName(stu) + " is enrolled. Student ID " + stu.id + ".");
          refresh();
        }
      });
    }
    $all("#seg button").forEach(function (b) { b.onclick = function () { filter = b.getAttribute("data-f"); $all("#seg button").forEach(function (x) { x.classList.toggle("active", x === b); }); draw(); }; });
    if ($("#addR")) $("#addR").onclick = function () {
      openForm({ title: "New enrollment or transfer request", fields: fields, values: { request_date: today(), request_type: "New", school_id: defaultSchool() },
        onSubmit: async function (v) { v.school_id = Number(v.school_id); v.status = "Pending"; await DB.insert("enrollment_requests", v); toast("Request logged."); refresh(); } });
    };
    draw();
  }

  // ------------------------------------------------------------------
  //  Attendance (take attendance for a class or a whole school)
  // ------------------------------------------------------------------
  async function pageAttendance(main) {
    if (!can.staff()) return noAccess(main);
    await load(["schools", "students", "courses", "enrollments", "attendance"]);
    var courses = visibleCourses();
    if (is("teacher")) courses = sortBy(courses, function (c) { return c.teacher_id === S.profile.id ? 0 : 1; });
    var groups = (S.data.schools || []).filter(function (s) { return schoolScope(s.id); }).map(function (s) { return { value: "s" + s.id, label: "Whole school: " + s.name }; })
      .concat(courses.map(function (c) { return { value: "c" + c.id, label: "P" + (c.period || "–") + " · " + c.name + (c.teacher ? " · " + c.teacher : "") }; }));
    var ids = visibleIds();
    var hist = sortBy((S.data.attendance || []).filter(function (a) { return ids[a.student_id]; }), function (a) { return a.date + String(a.id).padStart(8, "0"); }).reverse().slice(0, 60);
    main.innerHTML = pageHead("Attendance", "Take attendance for a roleplay session, or look back at what's been recorded.") +
      (can.takeAttendance() ? '<section class="card"><h2>Take attendance</h2><div class="filters">' +
        '<label class="inline">Date <input type="date" id="aDate" value="' + today() + '"></label>' +
        '<label class="inline">Group <select id="aGroup">' + groups.map(function (g) { return '<option value="' + g.value + '">' + esc(g.label) + "</option>"; }).join("") + "</select></label>" +
        '<label class="inline">Session <input id="aSess" value="RP Session"></label></div><div id="roster"></div></section>' : "") +
      '<section class="card"><h2>Recent records</h2>' + table(["Date", "Student", "Session", "Status", "Recorded by"], hist.map(function (a) {
        var st = byId("students", a.student_id);
        return "<tr><td>" + fmtDate(a.date) + '</td><td><a href="#/student/' + a.student_id + '/attendance">' + esc(fullName(st)) + "</a></td><td>" + esc(a.session) + "</td><td>" + badge(a.status) + "</td><td>" + esc(a.recorded_by) + "</td></tr>";
      }), "No attendance recorded yet.") + "</section>";
    if (!can.takeAttendance()) return;
    function roster() {
      var g = $("#aGroup").value, list = [];
      if (!g) { $("#roster").innerHTML = '<div class="empty">Add a school or class first.</div>'; return; }
      if (g[0] === "s") list = visibleStudents().filter(function (s) { return String(s.school_id) === g.slice(1) && s.status === "Active"; });
      else {
        var inClass = {}; (S.data.enrollments || []).forEach(function (e) { if (String(e.course_id) === g.slice(1)) inClass[e.student_id] = true; });
        list = visibleStudents().filter(function (s) { return inClass[s.id] && s.status === "Active"; });
      }
      list = sortBy(list, function (s) { return (s.last_name + s.first_name).toLowerCase(); });
      var date = $("#aDate").value, sess = $("#aSess").value.trim();
      var existing = {};
      (S.data.attendance || []).forEach(function (a) { if (a.date === date && (a.session || "") === sess) existing[a.student_id] = a; });
      $("#roster").innerHTML = list.length ? '<div class="table-wrap"><table class="att"><thead><tr><th>Student</th>' + L.attStatus.map(function (k) { return "<th>" + k + "</th>"; }).join("") + "<th>Notes</th></tr></thead><tbody>" +
        list.map(function (s) {
          var cur = existing[s.id] ? existing[s.id].status : "Present";
          return '<tr data-sid="' + s.id + '"><td><strong>' + esc(fullName(s)) + '</strong> <span class="muted">' + s.id + "</span>" + (existing[s.id] ? ' <span class="badge b-saved">saved</span>' : "") + "</td>" +
            L.attStatus.map(function (k) { return '<td><label class="radio ' + slug(k) + '"><input type="radio" name="a' + s.id + '" value="' + k + '"' + (k === cur ? " checked" : "") + '><span>' + k[0] + "</span></label></td>"; }).join("") +
            '<td><input class="note" value="' + esc(existing[s.id] ? existing[s.id].notes : "") + '"></td></tr>';
        }).join("") + '</tbody></table></div><div class="row-btns end"><button class="btn ghost" id="allP">Mark all present</button><button class="btn primary" id="saveAtt">Save attendance</button></div>'
        : '<div class="empty">No active students in this group.</div>';
      if (!list.length) return;
      $("#allP").onclick = function () { $all('#roster input[value="Present"]').forEach(function (r) { r.checked = true; }); };
      $("#saveAtt").onclick = async function () {
        var btn = this; btn.disabled = true; btn.textContent = "Saving…";
        try {
          var trs = $all("#roster tr[data-sid]");
          for (var i = 0; i < trs.length; i++) {
            var sid = Number(trs[i].getAttribute("data-sid"));
            var status = ($('input[type="radio"]:checked', trs[i]) || {}).value || "Present";
            var notes = $(".note", trs[i]).value.trim();
            if (existing[sid]) await DB.update("attendance", existing[sid].id, { status: status, notes: notes, recorded_by: staffName() });
            else await DB.insert("attendance", { date: date, student_id: sid, session: sess, status: status, notes: notes, recorded_by: staffName() });
          }
          toast("Attendance saved for " + trs.length + " students.");
          refresh();
        } catch (e) { fail(e); btn.disabled = false; btn.textContent = "Save attendance"; }
      };
    }
    $("#aGroup").onchange = roster; $("#aDate").onchange = roster; $("#aSess").onchange = roster;
    roster();
  }

  // ------------------------------------------------------------------
  //  Gradebook
  // ------------------------------------------------------------------
  async function pageGradebook(main, m) {
    if (!can.staff()) return noAccess(main);
    await load(["schools", "students", "courses", "enrollments", "profiles"]);
    var courses = sortBy(visibleCourses(), function (c) { return (c.teacher_id === S.profile.id ? "0" : "1") + String(c.period || "").padStart(3, "0"); });
    if (!courses.length) { main.innerHTML = pageHead("Gradebook") + '<div class="empty">No classes yet. Add them in <a href="#/courses">Master schedule</a>.</div>'; return; }
    var c = m[1] ? byId("courses", m[1]) : courses[0];
    if (!c || !courses.some(function (x) { return x.id === c.id; })) c = courses[0];
    var ids = visibleIds();
    var rows = sortBy((S.data.enrollments || []).filter(function (e) { return String(e.course_id) === String(c.id) && ids[e.student_id]; }), function (e) { var s = byId("students", e.student_id); return s ? (s.last_name + s.first_name).toLowerCase() : ""; });
    var editable = can.gradeCourse(c);
    var dist = {}; rows.forEach(function (e) { if (e.mark) { var k = e.mark[0]; dist[k] = (dist[k] || 0) + 1; } });
    main.innerHTML = pageHead(is("teacher") ? "My classes" : "Gradebook", "Enter marks and comments for a class roster.") +
      '<div class="filters"><label class="inline">Class <select id="gC">' + courses.map(function (x) {
        return '<option value="' + x.id + '"' + (x.id === c.id ? " selected" : "") + ">P" + esc(x.period || "–") + " · " + esc(x.name) + (x.teacher ? " · " + esc(x.teacher) : "") + "</option>";
      }).join("") + "</select></label>" + '<span class="muted">' + esc(schoolName(c.school_id)) + " · " + esc(c.term || "") + " · Room " + esc(c.room || "–") + "</span></div>" +
      '<div class="tiles small"><div class="tile static"><div class="tile-num">' + rows.length + '</div><div class="tile-label">Students</div></div><div class="tile static"><div class="tile-num">' + gpa(rows) + '</div><div class="tile-label">Class GPA</div></div>' +
      ["A", "B", "C", "D", "F"].map(function (k) { return '<div class="tile static"><div class="tile-num">' + (dist[k] || 0) + '</div><div class="tile-label">' + k + "'s</div></div>"; }).join("") + "</div>" +
      (rows.length ? '<div class="table-wrap"><table><thead><tr><th>Student</th><th>ID</th><th>Grade</th><th>Mark</th><th>Comment</th></tr></thead><tbody>' + rows.map(function (e) {
        var s = byId("students", e.student_id);
        return '<tr data-eid="' + e.id + '"><td><a href="#/student/' + s.id + '/schedule">' + esc(fullName(s)) + '</a></td><td class="mono">' + s.id + "</td><td>" + esc(s.grade) + "</td><td>" +
          (editable ? '<select class="mk">' + L.marks.map(function (k) { return '<option value="' + k + '"' + ((e.mark || "") === k ? " selected" : "") + ">" + (k || "—") + "</option>"; }).join("") + "</select>" : '<span class="mark">' + esc(e.mark || "–") + "</span>") +
          "</td><td>" + (editable ? '<input class="cm" value="' + esc(e.comment) + '">' : esc(e.comment)) + "</td></tr>";
      }).join("") + "</tbody></table></div>" + (editable ? '<div class="row-btns end"><button class="btn primary" id="saveG">Save grades</button></div>' : '<p class="muted">You can view this class but not change its grades.</p>')
        : '<div class="empty">No students in this class yet. Add them from a student\'s Schedule tab.</div>');
    $("#gC").onchange = function (e) { location.hash = "#/gradebook/" + e.target.value; };
    if ($("#saveG")) $("#saveG").onclick = async function () {
      var btn = this; btn.disabled = true; btn.textContent = "Saving…";
      try {
        var trs = $all("tr[data-eid]"), n = 0;
        for (var i = 0; i < trs.length; i++) {
          var e = byId("enrollments", trs[i].getAttribute("data-eid"));
          var mk = $(".mk", trs[i]).value || null, cm = $(".cm", trs[i]).value.trim() || null;
          if ((e.mark || null) !== mk || (e.comment || null) !== cm) { await DB.update("enrollments", e.id, { mark: mk, comment: cm }); n++; }
        }
        toast(n ? "Saved " + n + " grade" + (n === 1 ? "" : "s") + "." : "No changes to save.");
        refresh();
      } catch (ex) { fail(ex); btn.disabled = false; btn.textContent = "Save grades"; }
    };
  }

  // ------------------------------------------------------------------
  //  Master schedule (courses)
  // ------------------------------------------------------------------
  async function pageCourses(main) {
    if (!can.staff()) return noAccess(main);
    await load(["schools", "courses", "enrollments", "profiles", "students"]);
    var teachers = (S.data.profiles || []).filter(function (p) { return ["teacher", "site_admin", "admin"].indexOf(p.role) >= 0; });
    var fields = function () {
      return [
        { name: "name", label: "Class name", required: true }, { name: "code", label: "Course code", placeholder: "ENG9" },
        { name: "school_id", label: "School", type: "select", options: schoolOptions(), required: true },
        { name: "teacher_id", label: "Teacher (login)", type: "select", blank: "No teacher login yet", options: teachers.map(function (p) { return { value: p.id, label: p.full_name + " · " + ROLE_LABEL[p.role] }; }), hint: "The teacher picked here can enter grades for this class." },
        { name: "teacher", label: "Teacher name shown", placeholder: "Mr. Smith" },
        { name: "period", label: "Period" }, { name: "room", label: "Room / location" },
        { name: "term", label: "Term", type: "select", options: L.terms }, { name: "credits", label: "Credits", type: "number", step: "0.5" }];
    };
    function save(existing) {
      return async function (v) {
        v.school_id = Number(v.school_id); v.teacher_id = v.teacher_id || null;
        if (v.teacher_id && !v.teacher) { var t = byId("profiles", v.teacher_id); v.teacher = t ? t.full_name : ""; }
        if (v.credits === "") v.credits = 5;
        if (existing) await DB.update("courses", existing.id, v); else await DB.insert("courses", v);
        toast("Saved."); refresh();
      };
    }
    var rows = sortBy(visibleCourses(), function (c) { return schoolName(c.school_id) + String(c.period || "").padStart(3, "0") + c.name; });
    main.innerHTML = pageHead("Master schedule", "Every class offered at your schools. Students are added to classes from their Schedule tab.",
      can.editCourses() ? '<button class="btn primary" id="addCo">+ Add class</button>' : "") +
      table(["Period", "Class", "Code", "School", "Teacher", "Room", "Term", "Students", ""], rows.map(function (c) {
        var n = count(S.data.enrollments || [], function (e) { return String(e.course_id) === String(c.id); });
        return "<tr><td>" + esc(c.period) + '</td><td><a href="#/gradebook/' + c.id + '"><strong>' + esc(c.name) + "</strong></a></td><td>" + esc(c.code) + "</td><td>" + esc(schoolName(c.school_id)) + "</td><td>" + esc(c.teacher) + "</td><td>" + esc(c.room) + "</td><td>" + esc(c.term) + "</td><td>" + n +
          '</td><td class="right nowrap">' + (can.editCourses() ? '<button class="link" data-edit="' + c.id + '">Edit</button> <button class="link danger-text" data-del="' + c.id + '">Delete</button>' : "") + "</td></tr>";
      }), "No classes yet.");
    if ($("#addCo")) $("#addCo").onclick = function () { openForm({ title: "Add a class", fields: fields(), values: { term: "Semester 1", credits: 5, school_id: defaultSchool() }, onSubmit: save(null) }); };
    $all("[data-edit]", main).forEach(function (b) { var c = byId("courses", b.getAttribute("data-edit")); b.onclick = function () { openForm({ title: "Edit " + c.name, fields: fields(), values: c, onSubmit: save(c) }); }; });
    $all("[data-del]", main).forEach(function (b) {
      b.onclick = async function () {
        var c = byId("courses", b.getAttribute("data-del"));
        if (await confirmBox("Delete " + c.name + "?", "Every student is dropped from this class and its marks are removed. This can't be undone.", "Delete class")) { try { await DB.remove("courses", c.id); toast("Deleted."); refresh(); } catch (e) { fail(e); } }
      };
    });
  }

  // ------------------------------------------------------------------
  //  Discipline (all students)
  // ------------------------------------------------------------------
  async function pageDiscipline(main) {
    if (!(can.viewDiscipline() || is("teacher"))) return noAccess(main);
    await load(["schools", "students", "discipline"]);
    var ids = visibleIds(), filter = "Open";
    main.innerHTML = pageHead("Discipline", can.viewDiscipline() ? "Referrals and actions across your schools." : "Write a referral. Your site admin reviews it.",
      can.addDiscipline() ? '<button class="btn primary" id="addD">+ New referral</button>' : "") +
      (can.viewDiscipline() ? '<div class="seg" id="seg">' + ["Open", "Resolved", "All"].map(function (x) { return '<button data-f="' + x + '"' + (x === filter ? ' class="active"' : "") + ">" + x + "</button>"; }).join("") + "</div>" : "") + '<div id="list"></div>';
    function draw() {
      if (!can.viewDiscipline()) { $("#list").innerHTML = '<div class="empty">Referrals you write go to your site admin. You won\'t see the discipline list.</div>'; return; }
      var rows = sortBy((S.data.discipline || []).filter(function (d) { return ids[d.student_id] && (filter === "All" || d.status === filter); }), function (d) { return d.date; }).reverse();
      $("#list").innerHTML = table(["Date", "Student", "Incident", "Action", "Reported by", "Status", ""], rows.map(function (d) {
        var st = byId("students", d.student_id);
        return "<tr><td>" + fmtDate(d.date) + '</td><td><a href="#/student/' + d.student_id + '/discipline">' + esc(fullName(st)) + "</a></td><td><strong>" + esc(d.incident) + '</strong><div class="muted small">' + esc(d.description) + "</div></td><td>" + esc(d.action) + (d.days ? " (" + esc(d.days) + " days)" : "") + "</td><td>" + esc(d.reported_by) + "</td><td>" + badge(d.status) +
          '</td><td class="right">' + (can.editDiscipline() ? '<button class="link" data-edit="' + d.id + '">Edit</button>' : "") + "</td></tr>";
      }), "No discipline records here.");
      $all("[data-edit]", main).forEach(function (b) {
        var d = byId("discipline", b.getAttribute("data-edit"));
        b.onclick = function () { openForm({ title: "Edit discipline", fields: DISC_FIELDS(false), values: d, onSubmit: async function (v) { if (v.days === "") v.days = null; await DB.update("discipline", d.id, v); toast("Saved."); refresh(); } }); };
      });
    }
    $all("#seg button").forEach(function (b) { b.onclick = function () { filter = b.getAttribute("data-f"); $all("#seg button").forEach(function (x) { x.classList.toggle("active", x === b); }); draw(); }; });
    if ($("#addD")) $("#addD").onclick = function () {
      openForm({ title: "New discipline referral", fields: DISC_FIELDS(true).filter(function (f) { return can.editDiscipline() || ["action", "days", "status"].indexOf(f.name) < 0; }), values: { date: today(), status: "Open" },
        onSubmit: async function (v) { v.student_id = Number(v.student_id); v.reported_by = staffName(); if (!v.status) v.status = "Open"; if (v.days === "" || v.days === undefined) v.days = null; await DB.insert("discipline", v); toast("Referral saved."); refresh(); } });
    };
    draw();
  }

  // ------------------------------------------------------------------
  //  Student Services cases
  // ------------------------------------------------------------------
  async function pageServices(main) {
    if (!can.viewCases()) return noAccess(main);
    await load(["schools", "students", "cases", "profiles"]);
    var filter = "Active", mine = false;
    main.innerHTML = pageHead("Student Services", "Counseling, attendance (SART), SST, 504 and IEP cases. Private to District Admins and Student Services.", '<button class="btn primary" id="addCase">+ Open a case</button>') +
      '<div class="filters"><div class="seg" id="seg">' + ["Active", "Closed", "All"].map(function (x) { return '<button data-f="' + x + '"' + (x === filter ? ' class="active"' : "") + ">" + x + "</button>"; }).join("") + '</div><label class="inline"><input type="checkbox" id="mine"> Only cases assigned to me</label></div><div id="list"></div>';
    function draw() {
      var rows = sortBy((S.data.cases || []).filter(function (c) {
        if (filter === "Active" && c.status === "Closed") return false;
        if (filter === "Closed" && c.status !== "Closed") return false;
        if (mine && c.assigned_to !== S.profile.full_name) return false;
        return true;
      }), function (c) { return c.opened; }).reverse();
      $("#list").innerHTML = table(["Opened", "Student", "Type", "Summary", "Assigned to", "Status", ""], rows.map(function (c) { return caseRow(c, true); }), "No cases here.");
      bindCaseEdit($("#list"));
    }
    $all("#seg button").forEach(function (b) { b.onclick = function () { filter = b.getAttribute("data-f"); $all("#seg button").forEach(function (x) { x.classList.toggle("active", x === b); }); draw(); }; });
    $("#mine").onchange = function (e) { mine = e.target.checked; draw(); };
    $("#addCase").onclick = function () {
      openForm({ title: "Open a case", fields: CASE_FIELDS(true), values: { opened: today(), status: "Open", assigned_to: S.profile.full_name },
        onSubmit: async function (v) { v.student_id = Number(v.student_id); await DB.insert("cases", v); toast("Case opened."); refresh(); } });
    };
    draw();
  }

  // ------------------------------------------------------------------
  //  Schools
  // ------------------------------------------------------------------
  async function pageSchools(main) {
    if (!can.staff()) return noAccess(main);
    await load(["schools", "students", "courses"]);
    if (is("admin", "site_admin")) await load(["school_codes"]);
    var fields = [{ name: "name", label: "School name", required: true }, { name: "code", label: "Short code", placeholder: "HRHS" },
      { name: "level", label: "Level", type: "select", options: L.schoolLevels }, { name: "grades", label: "Grades served", placeholder: "9th-12th" },
      { name: "principal", label: "Principal" }, { name: "status", label: "Status", type: "select", options: L.schoolStatus }];
    var rows = (S.data.schools || []).filter(function (s) { return is("admin") || schoolScope(s.id); });
    main.innerHTML = pageHead(is("admin") ? "School sites" : "My school", is("admin") ? "Each campus runs its own records. Use the site picker at the top to work inside one." : "Your school site.", can.editSchools() ? '<button class="btn primary" id="addS">+ Add school</button>' : "") +
      '<div class="school-grid">' + (rows.length ? rows.map(function (s) {
        var act = count(S.data.students || [], function (x) { return String(x.school_id) === String(s.id) && x.status === "Active"; });
        var cls = count(S.data.courses || [], function (x) { return String(x.school_id) === String(s.id); });
        return '<section class="card school"><div class="school-top"><div class="avatar">' + esc((s.code || s.name || "?").slice(0, 4)) + '</div><div class="grow"><h2>' + esc(s.name) + '</h2><div class="muted">' + esc(s.level) + " · " + esc(s.grades) + "</div></div>" + badge(s.status) + "</div>" +
          dl([["Principal", s.principal], ["Active students", String(act)], ["Classes", String(cls)]].concat(codeFor(s.id) ? [["School code", '<span class="code">' + esc(codeFor(s.id).code) + "</span>", true]] : [])) +
          '<div class="row-btns">' + (can.editSchools() ? '<button class="btn ghost small" data-edit="' + s.id + '">Edit</button>' : "") +
          (codeFor(s.id) ? '<button class="btn ghost small" data-newcode="' + s.id + '">New code</button>' : "") + "</div></section>";
      }).join("") : '<div class="empty">No schools yet.</div>') + "</div>";
    function codeFor(sid) { return (S.data.school_codes || []).filter(function (c) { return String(c.school_id) === String(sid); })[0]; }
    if (is("admin", "site_admin")) main.querySelector(".page-head p").insertAdjacentHTML("beforeend", " Staff type their school's code when they sign in or request access. Give it only to that school's staff.");
    $all("[data-newcode]", main).forEach(function (b) {
      b.onclick = async function () {
        var c = codeFor(b.getAttribute("data-newcode"));
        if (!(await confirmBox("Make a new school code?", "The old code stops working right away. Staff who already have accounts keep them, but they'll need the new code to sign in.", "Make new code"))) return;
        var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", code = "";
        var buf = new Uint32Array(6); (window.crypto || window.msCrypto).getRandomValues(buf);
        for (var i = 0; i < 6; i++) code += chars[buf[i] % chars.length];
        try { await DB.update("school_codes", c.id, { code: code }); toast("New code: " + code); refresh(); } catch (e) { fail(e); }
      };
    });
    if ($("#addS")) $("#addS").onclick = function () { openForm({ title: "Add a school", intro: "A school code is made for it automatically.", fields: fields, values: { level: "High School", status: "Open" }, onSubmit: async function (v) { await DB.insert("schools", v); toast("School added."); refresh(); } }); };
    $all("[data-edit]", main).forEach(function (b) {
      var s = byId("schools", b.getAttribute("data-edit"));
      b.onclick = function () { openForm({ title: "Edit " + s.name, fields: fields, values: s, onSubmit: async function (v) { await DB.update("schools", s.id, v); toast("Saved."); refresh(); } }); };
    });
  }

  // ------------------------------------------------------------------
  //  Staff and access
  // ------------------------------------------------------------------
  async function pageStaff(main) {
    if (!can.staff()) return noAccess(main);
    await load(["schools", "profiles", "students"]);
    var people = sortBy(S.data.profiles || [], function (p) { return (p.role === "pending" ? "0" : "1") + L.roles.indexOf(p.role) + (p.full_name || ""); });
    if (!can.manageStaff()) people = people.filter(function (p) { return ["pending", "inactive", "student"].indexOf(p.role) < 0 && (p.role === "admin" || String(p.school_id) === String(S.profile.school_id)); });
    else if (S.school) people = people.filter(function (p) { return p.role === "pending" || p.role === "admin" || String(p.school_id) === String(S.school) || (p.role === "student" && byId("students", p.student_id) && String(byId("students", p.student_id).school_id) === String(S.school)); });
    var pend = count(people, function (p) { return p.role === "pending"; });
    main.innerHTML = pageHead(can.manageStaff() ? "Staff & access" : "Staff directory",
      can.manageStaff() ? "Everyone who has signed up. Give each person a role to decide what they can see and change." : "District and school staff.") +
      (can.manageStaff() && pend ? '<div class="notice">' + pend + (pend === 1 ? " person is" : " people are") + " waiting for approval.</div>" : "") +
      table(["Name", "Discord", "Position", "Access", "School", can.manageStaff() ? "Email" : "", ""], people.map(function (p) {
        var linked = p.student_id ? byId("students", p.student_id) : null;
        return "<tr" + (p.role === "pending" ? ' class="highlight"' : "") + "><td><strong>" + esc(p.full_name || "(no name)") + "</strong></td><td>" + esc(p.discord) + "</td><td>" + esc(p.position) + (linked ? '<div class="muted small">Linked to ' + esc(fullName(linked)) + "</div>" : "") + "</td><td>" + badge(ROLE_LABEL[p.role]) + "</td><td>" + esc(p.school_id ? schoolName(p.school_id) : (p.role === "admin" ? "District office" : "")) +
          "</td><td>" + (can.manageStaff() ? esc(p.email) : "") + '</td><td class="right">' + (can.manageStaff() ? '<button class="link" data-edit="' + esc(p.id) + '">' + (p.role === "pending" ? "Approve" : "Edit access") + "</button>" : "") + "</td></tr>";
      }), "No one has signed up yet.") +
      (can.manageStaff() ? '<section class="card"><h2>What each role can do</h2>' + dl(L.roles.map(function (r) { return [ROLE_LABEL[r], ROLE_HELP[r]]; })) + "</section>" : "");
    if (!can.manageStaff()) return;
    $all("[data-edit]", main).forEach(function (b) {
      var p = byId("profiles", b.getAttribute("data-edit"));
      b.onclick = function () {
        openForm({
          title: "Access for " + (p.full_name || p.email),
          intro: p.id === S.profile.id ? "This is your own account. Be careful not to remove your own admin access." : (p.role === "pending" && p.school_id ? "They signed up with the code for " + schoolName(p.school_id) + "." : ""),
          fields: [
            { name: "full_name", label: "Roleplay name" }, { name: "discord", label: "Discord username" }, { name: "position", label: "Position", placeholder: "Teacher, Registrar, Principal…" },
            { name: "role", label: "Access level", type: "select", options: L.roles.map(function (r) { return { value: r, label: ROLE_LABEL[r] }; }), required: true },
            { name: "school_id", label: "School site", type: "select", blank: "District office (admins only)", options: (S.data.schools || []).map(function (s) { return { value: s.id, label: s.name }; }) },
            { name: "student_id", label: "Linked student record (student logins)", type: "select", blank: "None", options: studentOptions() }],
          values: p, submitLabel: p.role === "pending" ? "Approve" : "Save",
          onSubmit: async function (v) {
            v.school_id = v.school_id ? Number(v.school_id) : null;
            v.student_id = v.student_id ? Number(v.student_id) : null;
            if (["site_admin", "teacher", "student_services", "front_office", "viewer"].indexOf(v.role) >= 0 && !v.school_id) throw new Error("Pick the school site this person works at.");
            if (v.role === "admin") v.school_id = null;
            if (v.role === "student" && !v.student_id) throw new Error("Link a student record for student logins.");
            await DB.update("profiles", p.id, v);
            toast("Access saved.");
            if (p.id === S.profile.id) { S.profile = await DB.currentProfile(); renderShell(); }
            refresh();
          }
        });
      };
    });
  }

  // ------------------------------------------------------------------
  //  Help
  // ------------------------------------------------------------------
  async function pageHelp(main) {
    main.innerHTML = pageHead("Help", "How the student information system works.") +
      '<div class="cols two">' +
      '<section class="card"><h2>Enrolling a student</h2><ol class="steps"><li>A family opens an enrollment or transfer ticket in Discord.</li><li>Front office logs it under <b>Enrollment &amp; transfers</b>.</li><li>Press <b>Approve</b>, check the details, and save. The student gets an ID.</li><li>Add classes from the student\'s <b>Schedule &amp; grades</b> tab.</li><li>If the student wants their own login, they request access and a District Admin links it to their record.</li></ol></section>' +
      '<section class="card"><h2>Every session</h2><ol class="steps"><li>Teachers open <b>Attendance</b>, pick their class, and save.</li><li>Teachers enter marks in <b>' + (is("teacher") ? "My classes" : "Gradebook") + "</b>.</li><li>Problems go in as a <b>Discipline</b> referral.</li><li>Student Services tracks support in private cases.</li></ol></section>" +
      '<section class="card wide"><h2>One school site at a time</h2><p>Every school has its own school code. Staff type it when they sign in or request access, and it puts them in their school. Every staff login belongs to one school site and only sees that school\'s students, classes and records. The district office (District Admins) can switch between sites with the picker at the top, or view all of them together.</p></section>' +
      '<section class="card wide"><h2>Who can see what</h2>' + dl(L.roles.filter(function (r) { return r !== "pending" && r !== "inactive"; }).map(function (r) { return [ROLE_LABEL[r], ROLE_HELP[r]]; })) + "</section>" +
      '<section class="card wide"><h2>Roleplay only</h2><p>' + esc(DISCLAIMER) + "</p><p>Use roleplay names. Never put a real address, phone number, birthday, school or medical information in this site.</p></section></div>";
  }

  // ------------------------------------------------------------------
  //  Start-up
  // ------------------------------------------------------------------
  async function start() {
    var app = $("#app");
    try {
      if (!DB._ready) {
        await DB.init(); DB._ready = true;
        DB.onRecovery = function () { renderLogin("newpass"); };
      }
      if (DB.isDemo) await load(["profiles", "students", "schools", "school_codes"]);
      S.profile = await DB.currentProfile();
      if (location.hash.indexOf("type=recovery") >= 0) { renderLogin("newpass"); return; }
      if (!S.profile) { renderLogin("signin"); return; }
      if (S.profile.role === "pending" || S.profile.role === "inactive") {
        app.innerHTML = '<div class="login-page"><div class="login-card"><div class="brand big">' + LOGO + '<div><div class="brand-name">' + (S.profile.role === "pending" ? "Almost there" : "Access turned off") + "</div></div></div><p>" +
          (S.profile.role === "pending" ? "Your account is set up. A District Admin needs to give you access before you can see records. Let them know in Discord." : "Your access was turned off by a District Admin.") +
          '</p><button class="btn ghost full" id="so">Sign out</button><p class="disclaimer">' + esc(DISCLAIMER) + "</p></div></div>";
        $("#so").onclick = async function () { await DB.signOut(); start(); };
        return;
      }
      await load(["schools", "students"]);
      S.school = null;
      if (S.profile.role === "admin") { var saved = sessionStorage.getItem("sis-site"); if (saved && byId("schools", saved)) S.school = Number(saved); }
      renderShell();
      route();
    } catch (e) {
      console.error(e);
      app.innerHTML = '<div class="login-page"><div class="login-card"><h2>Couldn\'t start</h2><p>' + esc(e.message) + "</p><p class=\"muted\">If you just set this up, check the Supabase URL and key in js/config.js.</p></div></div>";
    }
  }
  window.SIS_START = start;
  start();
})();
