// Gives the SIS website its PUBLIC (publishable) key, so the key doesn't have to be typed into the site.
// This only ever returns the publishable key, which is meant to be public. It never returns a secret key.
// Deploy with JWT verification turned off, so the site can call it before anyone signs in.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve((req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let key = "";
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    key = keys["default"] || Object.values(keys)[0] || "";
  } catch (_e) { key = ""; }
  if (!key || !String(key).startsWith("sb_publishable_")) {
    return new Response(JSON.stringify({ error: "No publishable key available" }), {
      status: 500, headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
  return new Response(JSON.stringify({ supabaseKey: key }), {
    headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "public, max-age=300" },
  });
});
