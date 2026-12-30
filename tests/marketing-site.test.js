import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const landing = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../app.html", import.meta.url), "utf8");
const serviceWorker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const manifest = JSON.parse(readFileSync(new URL("../manifest.webmanifest", import.meta.url), "utf8"));

test("public website has clear product sections and links into the workspace", () => {
  for (const id of ["platform", "how-it-works", "businesses", "about"]) {
    assert.match(landing, new RegExp('id="' + id + '"'));
    assert.match(landing, new RegExp('href="#' + id + '"'));
  }
  assert.ok((landing.match(/href="\\.\\/app\\.html"/g) || []).length >= 3);
  assert.ok(landing.includes('href="./src/styles/marketing.css"'));
  assert.ok(existsSync(new URL("../src/styles/marketing.css", import.meta.url)));
});

test("workspace is a separate app entry and keeps its application module", () => {
  assert.match(workspace, /<title>Workspace \\| Quick Quote<\\/title>/);
  assert.match(workspace, /src\\/main\\.js/);
  assert.match(workspace, /href="\\.\\/"[^>]*>Visit website<\\/a>/);
  assert.match(workspace, /id="list"/);
  assert.match(workspace, /id="setup"/);
});

test("PWA opens the workspace and caches both public routes for offline use", () => {
  assert.equal(manifest.start_url, "./app.html");
  assert.match(serviceWorker, /"\\.\\/index\\.html"/);
  assert.match(serviceWorker, /"\\.\\/app\\.html"/);
  assert.match(serviceWorker, /url\\.pathname\\.endsWith\\("\\/app\\.html"\\)/);
});