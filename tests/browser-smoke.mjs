import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml" };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const path = resolve(root, "." + (pathname === "/" ? "/index.html" : pathname));
    if (path !== root && !path.startsWith(root + sep)) throw new Error("Invalid path");
    const data = await readFile(path);
    res.writeHead(200, { "content-type": mime[extname(path)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});

const business = {
  biz: "Browser Test Studio",
  type: "Other",
  cats: { Other: [{ n: "Consultation", p: 500, c: 150 }] },
  quotes: [{ id: "q1", reference: "QQ-TEST-001", client: "Test Customer", total: 500, status: "Draft", payments: [] }],
  customers: [{ id: "c1", name: "Test Customer", phone: "0710000000", email: "test@example.com", address: "", notes: "" }],
  expenses: [{ id: "e1", description: "Test supplies", amount: 50, date: "2026-12-30", category: "Materials", notes: "" }],
  bankDetails: {}
};
const backup = {
  app: "Quick Quote", schemaVersion: 1, exportedAt: "2026-12-30T12:00:00.000Z",
  business: { ...business, biz: "Restored Test Studio" }
};
const browser = await chromium.launch({ headless: true });
let failures = 0;
const check = async (name, fn) => {
  try { await fn(); console.log("PASS " + name); }
  catch (error) { failures++; console.error("FAIL " + name + ": " + error.message); }
};

try {
  await new Promise(resolveListen => server.listen(4173, "127.0.0.1", resolveListen));

  await check("workspace boots and existing business records load", async () => {
    const context = await browser.newContext();
    await context.addInitScript(data => localStorage.setItem("quote2", JSON.stringify(data)), business);
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/app.html");
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.locator("#biz").waitFor();
    assert.equal(await page.locator("#biz").inputValue(), business.biz);
    await page.getByRole("button", { name: /Overview/ }).click();
    await page.getByRole("button", { name: /Quotes/ }).click();
    await page.locator("#quotesList").getByText("QQ-TEST-001").waitFor();
    await page.close(); await context.close();
  });

  await check("SaaS navigation works on desktop and mobile", async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await page.goto("http://127.0.0.1:4173/app.html");
    const nav = page.getByRole("navigation", { name: "Workspace navigation" });
    await nav.waitFor();
    assert.equal(await nav.isVisible(), true);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const overviewButton = nav.getByRole("button", { name: /Overview/ });
    assert.equal(await overviewButton.evaluate(element => element.matches(":focus-visible")), true);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    const catalogueButton = nav.getByRole("button", { name: /Catalogue/ });
    assert.equal(await page.locator("#setup").isVisible(), true);
    assert.equal(await nav.getByRole("button", { name: /Catalogue/ }).getAttribute("aria-current"), "true");
    await page.setViewportSize({ width: 768, height: 1024 });
    let dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
    assert.ok(dimensions.width <= dimensions.viewport, "tablet layout should not overflow horizontally");
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await nav.isVisible(), true);
    dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
    assert.ok(dimensions.width <= dimensions.viewport, "mobile layout should not overflow horizontally");
    await page.close();
  });

  await check("dedicated workspace pages render their own records", async () => {
    const context = await browser.newContext();
    await context.addInitScript(data => localStorage.setItem("quote2", JSON.stringify(data)), business);
    const page = await context.newPage({ viewport: { width: 1365, height: 900 } });
    await page.goto("http://127.0.0.1:4173/app.html");
    const nav = page.getByRole("navigation", { name: "Workspace navigation" });
    for (const [label, title] of [["Quotes", "Quotes"], ["Payments", "Payments"], ["Expenses", "Expenses"], ["Reports", "Reports"], ["Settings", "Settings"]]) {
      await nav.getByRole("button", { name: new RegExp(label) }).click();
      await page.locator("#pageTitle").waitFor();
      assert.equal((await page.locator("#pageTitle").textContent()).trim(), title);
      assert.equal(await nav.getByRole("button", { name: new RegExp(label) }).getAttribute("aria-current"), "true");
    }
    await nav.getByRole("button", { name: /Quotes/ }).click();
    await page.locator("#quotesList").getByText("QQ-TEST-001").waitFor();
    await nav.getByRole("button", { name: /Expenses/ }).click();
    await page.locator("#expenseList").getByText(/Test supplies/).waitFor();
    await nav.getByRole("button", { name: /Reports/ }).click();
    await page.locator("#financeStats").waitFor();
    await nav.getByRole("button", { name: /Settings/ }).click();
    assert.equal(await page.locator("#biz").inputValue(), business.biz);
    const duplicateIds = await page.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map(node => node.id);
      return ids.filter((id, index) => ids.indexOf(id) !== index);
    });
    assert.deepEqual(duplicateIds, []);
    await context.close();
  });

  await check("workspace landmarks, form labels and navigation contrast are accessible", async () => {
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:4173/app.html");
    assert.equal(await page.getByRole("main").count(), 1);
    assert.equal(await page.getByRole("navigation", { name: "Workspace navigation" }).count(), 1);
    assert.equal(await page.locator("#pageTitle").count(), 1);
    await page.getByRole("button", { name: /Settings/ }).click();
    const unlabeled = await page.evaluate(() => [...document.querySelectorAll("input:not([type=hidden]), select, textarea")]
      .filter(element => !element.labels?.length && !element.getAttribute("aria-label") && !element.getAttribute("aria-labelledby"))
      .map(element => element.id || element.outerHTML.slice(0, 80)));
    assert.deepEqual(unlabeled, []);
    const color = await page.locator(".nav-copy small").first().evaluate(element => getComputedStyle(element).color);
    const contrast = await page.evaluate(rgb => {
      const channels = rgb.match(/\\d+/g).slice(0, 3).map(Number).map(value => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
      return (1.05) / (luminance + 0.05);
    }, color);
    assert.ok(contrast >= 4.5, "small navigation text should meet WCAG AA contrast against white");
    await page.close();
  });

  await check("quote, customer, PDF, WhatsApp, payment and expense workflows remain connected", async () => {
    const context = await browser.newContext({ acceptDownloads: true });
    await context.addInitScript(data => localStorage.setItem("quote2", JSON.stringify(data)), business);
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/app.html");
    const nav = page.getByRole("navigation", { name: "Workspace navigation" });
    await nav.getByRole("button", { name: /New quote/ }).click();
    await page.locator("#client").fill("Workflow Customer");
    await page.getByRole("button", { name: "One more" }).first().click();
    await page.locator("#toSend").click();
    await page.locator("#preview").getByText("Workflow Customer").waitFor();
    assert.match(await page.locator("#wa").getAttribute("href"), /^https:\/\/wa\.me\//);
    const downloadPromise = page.waitForEvent("download");
    await page.locator("#pdf").click();
    const download = await downloadPromise;
    assert.match(download.suggestedFilename(), /\.pdf$/i);
    await page.locator("#save").click();
    await nav.getByRole("button", { name: /Quotes/ }).click();
    await page.locator("#quotesList").getByText("Workflow Customer").waitFor();
    const paymentInput = page.locator('#quotesList input[aria-label="Payment amount in rand"]').first();
    await paymentInput.fill("200");
    await page.locator("#quotesList").getByRole("button", { name: "Add payment" }).first().click();
    await nav.getByRole("button", { name: /Payments/ }).click();
    await page.locator("#paymentList").getByText(/Received R\s?200/).waitFor();
    await nav.getByRole("button", { name: /Customers/ }).click();
    await page.locator("#customerList").getByText("Workflow Customer").waitFor();
    await nav.getByRole("button", { name: /Expenses/ }).click();
    await page.locator("#expenseDescription").fill("Workflow materials");
    await page.locator("#expenseAmount").fill("40");
    await page.locator("#addExpense").click();
    await page.locator("#expenseList").getByText(/Workflow materials/).waitFor();
    await context.close();
  });

  await check("valid backup restores and persists", async () => {
    const context = await browser.newContext();
    await context.addInitScript(data => localStorage.setItem("quote2", JSON.stringify(data)), business);
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/app.html");
    await page.getByRole("button", { name: /Settings/ }).click();
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#restoreBackup").setInputFiles({ name: "valid-backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
    await page.getByText("Backup restored successfully.").waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("quote2")).biz), "Restored Test Studio");
    await page.close(); await context.close();
  });

  await check("malformed backup is rejected without replacing saved data", async () => {
    const context = await browser.newContext();
    await context.addInitScript(data => localStorage.setItem("quote2", JSON.stringify(data)), business);
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/app.html");
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.locator("#restoreBackup").setInputFiles({ name: "invalid.json", mimeType: "application/json", buffer: Buffer.from("{bad json") });
    await page.getByText("That file is not valid JSON.").waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("quote2")).biz), business.biz);
    await page.close(); await context.close();
  });

  await check("oversized backup is rejected", async () => {
    const context = await browser.newContext();
    await context.addInitScript(data => localStorage.setItem("quote2", JSON.stringify(data)), business);
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/app.html");
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.locator("#restoreBackup").setInputFiles({ name: "oversized.json", mimeType: "application/json", buffer: Buffer.alloc(10 * 1024 * 1024 + 1, 32) });
    await page.getByText("Backup files must be 10 MB or smaller.").waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("quote2")).biz), business.biz);
    await page.close(); await context.close();
  });

  await check("quota errors are surfaced to the user", async () => {
    const context = await browser.newContext();
    await context.addInitScript(data => {
      localStorage.setItem("quote2", JSON.stringify(data));
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key === "quote2") { const error = new Error("storage full"); error.name = "QuotaExceededError"; throw error; }
        return original.call(this, key, value);
      };
    }, business);
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/app.html");
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.locator("#biz").fill("Unsaved Change");
    await page.getByText(/browser storage is full/).waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("quote2")).biz), business.biz);
    await page.close(); await context.close();
  });

  await check("malformed existing local data is preserved and warned", async () => {
    const context = await browser.newContext();
    await context.addInitScript(() => localStorage.setItem("quote2", "{broken"));
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/app.html");
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.locator("#biz").fill("Do not overwrite");
    await page.getByText(/Existing business data could not be read/).waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem("quote2")), "{broken");
    await page.close(); await context.close();
  });

  await check("unavailable browser storage is surfaced", async () => {
    const context = await browser.newContext();
    await context.addInitScript(() => Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new DOMException("Blocked", "SecurityError"); } }));
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/app.html");
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.locator("#biz").fill("Not persisted");
    await page.getByText(/browser storage is unavailable/).waitFor();
    await page.close(); await context.close();
  });
} finally {
  await browser.close();
  server.close();
}
if (failures) process.exitCode = 1;
