import test from "node:test";
import assert from "node:assert/strict";
import { buildWhatsAppUrl } from "../src/services/whatsapp.js";
import { copyText } from "../src/services/clipboard.js";

test("builds an encoded WhatsApp URL without requiring a phone number", () => {
  assert.equal(
    buildWhatsAppUrl("Hello there"),
    "https://wa.me/?text=Hello%20there"
  );
});

test("supports a recipient number in a WhatsApp URL", () => {
  assert.equal(
    buildWhatsAppUrl("Hello", "+27 82 123 4567"),
    "https://wa.me/27821234567?text=Hello"
  );
});

test("copies text through an injected clipboard implementation", async () => {
  let copied = "";
  const clipboard = { writeText: async value => { copied = value; } };
  assert.deepEqual(await copyText("Quote text", clipboard), { copied: true });
  assert.equal(copied, "Quote text");
});

test("reports unavailable and rejected clipboard operations", async () => {
  assert.deepEqual(await copyText("x", null), { copied: false, reason: "unavailable" });
  assert.deepEqual(
    await copyText("x", { writeText: async () => { throw new Error("denied"); } }),
    { copied: false, reason: "write-failed" }
  );
});
