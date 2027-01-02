import { timingSafeEqual } from "node:crypto";

const respond = (res, status, body) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  return res.status(status).json(body);
};

function secretMatches(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return respond(res, 405, { error: "Method not allowed" });
  if (!secretMatches(req.headers["x-pilot-admin-secret"], process.env.PILOT_ADMIN_SECRET)) {
    return respond(res, 401, { error: "Not authorised." });
  }

  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return respond(res, 400, { error: "Enter a valid email address." });
  }

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const redirectTo = process.env.PILOT_REDIRECT_URL;
  if (!url || !serviceKey || !redirectTo) return respond(res, 503, { error: "Pilot invitation is not configured." });

  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" };
  let trialId;
  try {
    const insert = await fetch(`${url}/rest/v1/pilot_trials`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=representation" },
      body: JSON.stringify({ email, invited_at: new Date().toISOString() })
    });
    if (!insert.ok) {
      const detail = await insert.text();
      if (insert.status === 409) return respond(res, 409, { error: "This email has already been invited." });
      throw new Error(detail || "Could not create the pilot invitation.");
    }
    const rows = await insert.json();
    trialId = rows[0]?.id;

    const invite = await fetch(`${url}/auth/v1/invite?redirect_to=${encodeURIComponent(redirectTo)}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ email })
    });
    if (!invite.ok) {
      await fetch(`${url}/rest/v1/pilot_trials?id=eq.${trialId}`, { method: "DELETE", headers });
      const detail = await invite.text();
      return respond(res, invite.status === 422 || invite.status === 409 ? 409 : 502, {
        error: invite.status === 422 || invite.status === 409
          ? "This email may already have a Supabase account. Revoke or review that account before inviting it."
          : "The invitation email could not be sent.",
        detail: detail.slice(0, 300)
      });
    }
    return respond(res, 201, { invited: true, email, trialLengthHours: 72, starts: "when the invited user first opens the authenticated workspace" });
  } catch (error) {
    if (trialId) await fetch(`${url}/rest/v1/pilot_trials?id=eq.${trialId}`, { method: "DELETE", headers });
    return respond(res, 502, { error: error.message || "Could not send the invitation." });
  }
}
