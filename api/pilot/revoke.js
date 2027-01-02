import { timingSafeEqual } from "node:crypto";

const respond = (res, status, body) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  return res.status(status).json(body);
};

function authorised(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string" || !provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return respond(res, 405, { error: "Method not allowed" });
  if (!authorised(req.headers["x-pilot-admin-secret"], process.env.PILOT_ADMIN_SECRET)) {
    return respond(res, 401, { error: "Not authorised." });
  }
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return respond(res, 400, { error: "Enter a valid email address." });
  }
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return respond(res, 503, { error: "Pilot administration is not configured." });
  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", Prefer: "return=representation" };
  try {
    const result = await fetch(`${url}/rest/v1/pilot_trials?email=eq.${encodeURIComponent(email)}&revoked_at=is.null`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ revoked_at: new Date().toISOString() })
    });
    if (!result.ok) throw new Error("Could not revoke pilot access.");
    const rows = await result.json();
    if (!rows.length) return respond(res, 404, { error: "No active invitation was found for that email." });
    return respond(res, 200, { revoked: true, email });
  } catch (error) {
    return respond(res, 502, { error: error.message || "Could not revoke pilot access." });
  }
}
