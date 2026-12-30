import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("PWA manifest declares a standalone South African English app and an existing icon", async () => {
  const manifest = JSON.parse(await read("../manifest.webmanifest"));
  assert.equal(manifest.name, "Quick Quote");
  assert.equal(manifest.lang, "en-ZA");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.ok(manifest.icons.some(icon => icon.src === "./icons/quick-quote.svg"));
  assert.match(await read("../icons/quick-quote.svg"), /<svg/);
});

test("service worker precaches the local app shell and provides an offline navigation fallback", async () => {
  const worker = await read("../sw.js");
  const html = await read("../index.html");
  assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
  assert.match(worker, /cache\.addAll\(APP_SHELL\)/);
  assert.match(worker, /fetch\(request\)\.catch/);
  assert.match(worker, /cache\.match\("\.\/index\.html"\)/);
  assert.match(worker, /quick-quote-shell-/);
  assert.match(worker, /request\.method !== "GET"/);
});

test("application registers the service worker and reports connectivity changes", async () => {
  const main = await read("../src/main.js");
  const html = await read("../index.html");
  assert.match(html, /id="connectionStatus"/);
  assert.match(main, /serviceWorker\.register\("\.\/sw\.js"\)/);
  assert.match(main, /addEventListener\("offline", updateConnectionStatus\)/);
  assert.match(main, /addEventListener\("online", updateConnectionStatus\)/);
});
