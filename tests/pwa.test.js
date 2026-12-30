import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("PWA manifest launches the standalone South African English business workspace", async () => {
  const manifest = JSON.parse(await read("../manifest.webmanifest"));
  assert.equal(manifest.name, "Quick Quote Business Workspace");
  assert.equal(manifest.lang, "en-ZA");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./app.html");
  assert.equal(manifest.scope, "./");
  assert.ok(manifest.icons.some(icon => icon.src === "./icons/quick-quote.svg"));
  assert.match(await read("../icons/quick-quote.svg"), /<svg/);
});

test("service worker precaches both website routes and uses the matching offline fallback", async () => {
  const worker = await read("../sw.js");
  const html = await read("../index.html");
  const app = await read("../app.html");
  assert.match(html, /rel="icon"/);
  assert.match(app, /rel="manifest" href="\\.\\/manifest\\.webmanifest"/);
  assert.match(worker, /cache\\.addAll\\(APP_SHELL\\)/);
  assert.match(worker, /fetch\\(request\\)\\.catch/);
  assert.match(worker, /url\\.pathname\\.endsWith\\("\\/app\\.html"\\)/);
  assert.match(worker, /cache\\.match\\(fallback\\)/);
  assert.match(worker, /quick-quote-shell-/);
  assert.match(worker, /request\\.method !== "GET"/);
});

test("workspace registers the service worker and reports connectivity changes", async () => {
  const main = await read("../src/main.js");
  const app = await read("../app.html");
  assert.match(app, /id="connectionStatus"/);
  assert.match(main, /serviceWorker\\.register\\("\\.\\/sw\\.js"\\)/);
  assert.match(main, /addEventListener\\("offline", updateConnectionStatus\\)/);
  assert.match(main, /addEventListener\\("online", updateConnectionStatus\\)/);
});
