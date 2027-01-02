const json = (res, status, body) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  return res.status(status).json(body);
};

export default async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { error: "Method not allowed" });
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!url || !anonKey || !serviceKey) return json(res, 503, { error: "Pilot access is not configured." });
  if (!token) return json(res, 401, { error: "Sign in is required." });

  try {
    const authResponse = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` }
    });
    if (!authResponse.ok) return json(res, 401, { error: "Your session is invalid. Please sign in again." });
    const user = await authResponse.json();
    if (!user.id || !user.email) return json(res, 401, { error: "A verified invited account is required." });

    const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" };
    const query = new URLSearchParams({ select: "id,email,user_id,started_at,expires_at,revoked_at", email: `eq.${user.email.toLowerCase()}`, limit: "1" });
    const lookup = await fetch(`${url}/rest/v1/pilot_trials?${query}`, { headers });
    if (!lookup.ok) throw new Error("Could not verify pilot access.");
    let rows = await lookup.json();
    if (!rows.length) return json(res, 403, { status: "not_invited", error: "This email address has not been invited to the pilot." });

    let trial = rows[0];
    if (trial.revoked_at) return json(res, 403, { status: "revoked", error: "Pilot access has been withdrawn." });
    if (trial.user_id && trial.user_id !== user.id) return json(res, 403, { status: "account_mismatch", error: "This invitation is linked to a different account." });

    if (!trial.started_at) {
      const startedAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
      const claimQuery = new URLSearchParams({ id: `eq.${trial.id}`, user_id: "is.null", started_at: "is.null", revoked_at: "is.null" });
      const claim = await fetch(`${url}/rest/v1/pilot_trials?${claimQuery}`, {
        method: "PATCH",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify({ user_id: user.id, started_at: startedAt, expires_at: expiresAt })
      });
      if (!claim.ok) throw new Error("Could not activate the pilot trial.");
      const claimed = await claim.json();
      if (claimed.length) trial = claimed[0];
      else {
        const retry = await fetch(`${url}/rest/v1/pilot_trials?${query}`, { headers });
        if (!retry.ok) throw new Error("Could not confirm pilot activation.");
        rows = await retry.json();
        trial = rows[0];
      }
    }

    if (trial.user_id !== user.id || !trial.expires_at) return json(res, 403, { status: "account_mismatch", error: "This invitation could not be activated for this account." });
    const remainingMs = new Date(trial.expires_at).getTime() - Date.now();
    if (!Number.isFinite(remainingMs) || remainingMs <= 0) return json(res, 403, { status: "expired", error: "Your 3-day Quick Quote evaluation has ended." });
    return json(res, 200, {
      status: "active",
      email: user.email,
      startedAt: trial.started_at,
      expiresAt: trial.expires_at,
      remainingSeconds: Math.floor(remainingMs / 1000)
    });
  } catch (error) {
    return json(res, 503, { error: error.message || "Pilot access could not be verified. Please try again." });
  }
}
