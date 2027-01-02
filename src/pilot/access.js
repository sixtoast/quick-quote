const GATE_ID = "pilotGate";
const SESSION_KEY = "qq_pilot_session";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

const gate = document.getElementById(GATE_ID);
const appShell = document.querySelector(".app-shell");
const $ = id => document.getElementById(id);

function showGate(title, message, mode = "login") {
  appShell.hidden = true;
  gate.hidden = false;
  $("pilotGateTitle").textContent = title;
  $("pilotGateMessage").textContent = message;
  $("pilotLoginForm").hidden = mode !== "login";
  $("pilotPasswordForm").hidden = mode !== "password";
  $("pilotGateError").textContent = "";
}

async function showApp(session, access) {
  const alreadyStarted = Boolean(window.QuickQuotePilot?.started);
  window.QuickQuotePilot = { userId: session.user.id, email: session.user.email, expiresAt: access.expiresAt, started: alreadyStarted };
  gate.hidden = true;
  appShell.hidden = false;
  const notice = $("pilotNotice");
  notice.hidden = false;
  notice.textContent = "3-day evaluation · Access ends " + new Date(access.expiresAt).toLocaleString();
  const context = document.querySelector(".header-context");
  if (context && !$("pilotSignOut")) {
    const button = document.createElement("button");
    button.type = "button";
    button.id = "pilotSignOut";
    button.className = "pilot-signout";
    button.textContent = "Sign out";
    button.addEventListener("click", signOut);
    context.append(button);
  }
  if (!alreadyStarted) {
    window.QuickQuotePilot.started = true;
    await import("../main.js");
  }
}

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); }
  catch { return null; }
}

function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

async function loadConfig() {
  const response = await fetch("/api/pilot/config", { cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Pilot access is not configured.");
  return data;
}

let config;
let session;

async function authRequest(path, options = {}) {
  const response = await fetch(config.supabaseUrl + "/auth/v1" + path, {
    ...options,
    headers: {
      apikey: config.supabaseAnonKey,
      "Content-Type": "application/json",
      ...(session?.access_token ? { Authorization: "Bearer " + session.access_token } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || data.error || "Authentication failed.");
  return data;
}

async function refreshSession() {
  if (!session?.refresh_token) return false;
  const refreshed = await authRequest("/token?grant_type=refresh_token", {
    method: "POST",
    body: JSON.stringify({ refresh_token: session.refresh_token })
  });
  session = { ...refreshed, expires_at: Math.floor(Date.now() / 1000) + (refreshed.expires_in || 3600) };
  saveSession(session);
  return true;
}

async function ensureFreshSession() {
  if (!session?.access_token) return false;
  if (session.expires_at && session.expires_at * 1000 < Date.now() + 60000) {
    try { return await refreshSession(); } catch { session = null; localStorage.removeItem(SESSION_KEY); return false; }
  }
  return true;
}

async function verifyAccess() {
  if (!await ensureFreshSession()) return false;
  let response;
  try {
    response = await fetch("/api/pilot/access", {
      headers: { Authorization: "Bearer " + session.access_token },
      cache: "no-store"
    });
  } catch {
    showGate("Access check unavailable", "Quick Quote could not verify your pilot access. Reconnect to the internet and sign in again.");
    return false;
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      session = null;
      localStorage.removeItem(SESSION_KEY);
      showGate("Sign in to Quick Quote", result.error || "Please sign in again.");
    } else if (result.status === "expired" || result.status === "revoked") {
      showGate("Your evaluation has ended", result.error || "Pilot access is no longer active.");
    } else {
      showGate("Pilot access unavailable", result.error || "We could not verify your invitation. Please contact the Quick Quote team.");
    }
    return false;
  }
  showApp(session, result);
  return true;
}

function persistScopedData() {
  const userId = window.QuickQuotePilot?.userId;
  if (!userId) return;
  try {
    const current = localStorage.getItem("quote2");
    if (current !== null) localStorage.setItem("qq_pilot_workspace_" + userId, current);
  } catch { /* The workspace already displays its storage warning. */ }
}

async function signOut() {
  persistScopedData();
  try {
    if (session?.access_token && config) {
      await authRequest("/logout", { method: "POST" });
    }
  } catch { /* Local session is still cleared if the network is unavailable. */ }
  session = null;
  localStorage.removeItem(SESSION_KEY);
  window.QuickQuotePilot = null;
  location.reload();
}

async function handleLogin(event) {
  event.preventDefault();
  const email = $("pilotEmail").value.trim().toLowerCase();
  const password = $("pilotPassword").value;
  $("pilotLoginButton").disabled = true;
  $("pilotGateError").textContent = "Signing in…";
  try {
    const result = await authRequest("/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    session = { ...result, expires_at: Math.floor(Date.now() / 1000) + (result.expires_in || 3600) };
    saveSession(session);
    if (!await verifyAccess()) return;
  } catch (error) {
    $("pilotGateError").textContent = "We could not sign you in. Check your details or use the invitation email link.";
  } finally {
    $("pilotLoginButton").disabled = false;
  }
}

async function handlePasswordSetup(event) {
  event.preventDefault();
  const password = $("pilotNewPassword").value;
  if (password.length < 10) {
    $("pilotGateError").textContent = "Choose a password with at least 10 characters.";
    return;
  }
  try {
    await authRequest("/user", { method: "PUT", body: JSON.stringify({ password }) });
    history.replaceState({}, document.title, location.pathname);
    if (!await verifyAccess()) showGate("Sign in to Quick Quote", "Your password is set. Sign in to continue.");
  } catch (error) {
    $("pilotGateError").textContent = error.message;
  }
}

$("pilotLoginForm").addEventListener("submit", handleLogin);
$("pilotPasswordForm").addEventListener("submit", handlePasswordSetup);
window.addEventListener("pagehide", persistScopedData);

if (LOCAL_HOSTS.has(location.hostname)) {
  window.QuickQuotePilot = { userId: null, email: "local-development", expiresAt: null, started: false };
  gate.hidden = true;
  appShell.hidden = false;
  window.QuickQuotePilot.started = true;
  await import("../main.js");
} else {
  try {
    config = await loadConfig();
    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    const authType = hash.get("type");
    if (accessToken && refreshToken) {
      session = {
        access_token: accessToken,
        refresh_token: refreshToken,
        token_type: hash.get("token_type") || "bearer",
        expires_at: Math.floor(Date.now() / 1000) + Number(hash.get("expires_in") || 3600),
        user: null
      };
      const userResponse = await fetch(config.supabaseUrl + "/auth/v1/user", {
        headers: { apikey: config.supabaseAnonKey, Authorization: "Bearer " + accessToken }
      });
      if (userResponse.ok) session.user = await userResponse.json();
      saveSession(session);
      history.replaceState({}, document.title, location.pathname);
      if (authType === "invite") showGate("Set your pilot password", "Your invitation is verified. Choose a password for future sign-ins.", "password");
    } else {
      session = readSession();
    }
    if (session?.user && authType === "invite") {
      showGate("Set your pilot password", "Your invitation is verified. Choose a password for future sign-ins.", "password");
    } else if (session?.user) {
      await verifyAccess();
    } else {
      showGate("Sign in to Quick Quote", "This workspace is available to invited pilot businesses only.");
    }
    window.setInterval(() => { if (session?.user) verifyAccess(); }, 15000);
  } catch (error) {
    showGate("Pilot access is not ready", error.message || "Please contact the Quick Quote team.");
    $("pilotLoginForm").hidden = true;
  }
}
