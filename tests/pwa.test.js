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
  assert.ok(html.includes('href="./src/styles/marketing.css"'));
  assert.ok(app.includes('rel="manifest" href="./manifest.webmanifest"'));
  assert.ok(worker.includes("cache.addAll(APP_SHELL)"));
  assert.ok(worker.includes("fetch(request).catch"));
  assert.ok(worker.includes('url.pathname.endsWith("/app.html")'));
  assert.ok(worker.includes("cache.match(fallback)"));
  assert.ok(worker.includes("quick-quote-shell-"));
  assert.ok(worker.includes('request.method !== "GET"'));
});

test("workspace registers the service worker and reports connectivity changes", async () => {
  const main = await read("../src/main.js");
  const app = await read("../app.html");
  assert.ok(app.includes('id="connectionStatus"'));
  assert.ok(main.includes('serviceWorker.register("./sw.js")'));
  assert.ok(main.includes('addEventListener("offline", updateConnectionStatus)'));
  assert.ok(main.includes('addEventListener("online", updateConnectionStatus)'));
});
