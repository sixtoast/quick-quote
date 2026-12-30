import test from "node:test";
import assert from "node:assert/strict";
import { downloadPdf } from "../src/services/pdf-download.js";

test("creates and revokes a temporary URL for a PDF download", () => {
  const calls = [];
  const anchor = {
    click: () => calls.push("click"),
    remove: () => calls.push("remove")
  };
  const document = {
    createElement: () => anchor,
    body: { append: () => calls.push("append") }
  };
  const urlApi = {
    createObjectURL: () => "blob:quote",
    revokeObjectURL: url => calls.push("revoke:" + url)
  };

  const result = downloadPdf(new Blob(["pdf"], { type: "application/pdf" }), "quote.pdf", {
    document, urlApi
  });
  assert.deepEqual(result, { downloaded: true });
  assert.equal(anchor.href, "blob:quote");
  assert.equal(anchor.download, "quote.pdf");
  assert.deepEqual(calls, ["append", "click", "remove", "revoke:blob:quote"]);
});

test("rejects invalid blobs and unavailable browser APIs", () => {
  assert.deepEqual(downloadPdf(new Blob(["x"]), "x.pdf"), {
    downloaded: false, reason: "invalid-pdf"
  });
  assert.deepEqual(downloadPdf(new Blob(["x"], { type: "application/pdf" }), "x.pdf", {
    document: null, urlApi: null
  }), { downloaded: false, reason: "unavailable" });
});
