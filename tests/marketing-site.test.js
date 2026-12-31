import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const landing = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../app.html", import.meta.url), "utf8");
const serviceWorker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const manifest = JSON.parse(readFileSync(new URL("../manifest.webmanifest", import.meta.url), "utf8"));

test("public website has clear product sections and links into the workspace", () => {
  for (const id of ["platform", "how-it-works", "businesses", "about", "faq"]) {
    assert.ok(landing.includes('id="' + id + '"'));
    assert.ok(landing.includes('href="#' + id + '"'));
  }
  assert.ok(landing.split('href="./app.html"').length - 1 >= 3);
  assert.ok(landing.includes('href="./src/styles/marketing.css"'));
  assert.ok(existsSync(new URL("../src/styles/marketing.css", import.meta.url)));
  assert.ok(landing.includes('class="mobile-menu"'));
  assert.ok(landing.includes("Illustrative workspace preview"));
  const marketingStyles = readFileSync(new URL("../src/styles/marketing.css", import.meta.url), "utf8");
  assert.ok(marketingStyles.includes(".dashboard-window .preview-disclaimer {\n  position: static;"));
  assert.ok(marketingStyles.includes("text-align: right;"));
  assert.match(marketingStyles, /@media \\(max-width: 420px\\) \\{\\s*\\.site-header \\.header-cta \\{ display: none; \\}/);
  assert.ok(marketingStyles.includes(".mobile-menu summary:focus-visible"));
  assert.ok(landing.includes('class="section-title"><div class="eyebrow">THE PLATFORM / 02</div>'));
  assert.ok(!landing.includes("MONDAY, 30 DECEMBER"));
  assert.equal((landing.match(/class="faq-item"/g) || []).length, 5);
  assert.ok(landing.includes('class="footer-links"'));
  assert.ok(existsSync(new URL("../src/styles/marketing.css", import.meta.url)));
  assert.ok(readFileSync(new URL("../src/styles/marketing.css", import.meta.url), "utf8").includes(".faq-item"));
});

test("workspace is a separate app entry and keeps its application module", () => {
  assert.ok(workspace.includes("<title>Workspace | Quick Quote</title>"));
  assert.ok(workspace.includes('src/main.js'));
  assert.ok(workspace.includes('href="./">Visit website</a>'));
  assert.ok(workspace.includes('id="list"'));
  assert.ok(workspace.includes('id="setup"'));
  assert.doesNotMatch(landing + workspace, /[\p{Emoji_Presentation}\p{Regional_Indicator}\uFE0F\u200D⚙✳♙↗]/u);
  const marketingCss = readFileSync(new URL("../src/styles/marketing.css", import.meta.url), "utf8");
  const workspaceCss = readFileSync(new URL("../src/styles/theme.css", import.meta.url), "utf8");
  assert.ok(marketingCss.includes("Alignment pass: consistent page rails"));
  assert.ok(marketingCss.includes(".feature-visual, .feature-large .feature-visual { height: 260px;"));
  assert.ok(workspaceCss.includes("Alignment pass: shared workspace rails"));
  assert.ok(workspaceCss.includes(".field-grid { align-items: end; }"));
});

test("PWA opens the workspace and caches both public routes for offline use", () => {
  assert.equal(manifest.start_url, "./app.html");
  assert.ok(serviceWorker.includes('"./index.html"'));
  assert.ok(serviceWorker.includes('"./app.html"'));
  assert.ok(serviceWorker.includes('url.pathname.endsWith("/app.html")'));
});

test("homepage workflow markers are consistent and decorative arrows are absent", () => {
  assert.doesNotMatch(landing, /[↑→↓⌄›⌁▤◎]/u);
  assert.equal(landing.split('class="step-icon" aria-hidden="true">').length - 1, 4);
});
