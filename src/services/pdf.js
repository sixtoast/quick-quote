/**
 * Minimal A4 PDF generator extracted from the original prototype.
 * Supply a text-width function (normally backed by a canvas 2D context).
 */
export function createQuotePdf(details, measureText) {
  if (!details || !Array.isArray(details.lines)) {
    throw new TypeError("Valid quote details are required");
  }
  if (typeof measureText !== "function") {
    throw new TypeError("A text measurement function is required");
  }

  const pages = [[]];
  let y = 780;
  const width = (text, size, bold) => measureText(text, size, bold);
  const clean = value => String(value)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7e\xa0-\xff]/g, "?");
  const escapePdf = value => value.replace(/[\\()]/g, "\\$&");
  const put = (value, x, size = 11, bold = false, colour = "0.09 0.14 0.12") => {
    pages[pages.length - 1].push(
      "BT /F" + (bold ? 2 : 1) + " " + size + " Tf " + colour + " rg " +
      x.toFixed(1) + " " + y + " Td (" + escapePdf(clean(value)) + ") Tj ET"
    );
  };
  const right = (value, size = 11, bold = false, colour) =>
    put(value, 545 - width(clean(value), size, bold), size, bold, colour);
  const down = amount => {
    y -= amount;
    if (y < 60) {
      pages.push([]);
      y = 780;
    }
  };
  const rule = () => {
    down(8);
    pages[pages.length - 1].push("0.85 0.84 0.8 RG 50 " + y + " m 545 " + y + " l S");
    down(18);
  };
  const wrap = (value, maxWidth, size, bold = false) => {
    const output = [""];
    clean(value).split(/\s+/).forEach(word => {
      while (width(word, size, bold) > maxWidth) {
        let cut = word.length - 1;
        while (cut > 1 && width(word.slice(0, cut), size, bold) > maxWidth) cut--;
        output.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      const current = output[output.length - 1];
      const next = current ? current + " " + word : word;
      if (width(next, size, bold) <= maxWidth) output[output.length - 1] = next;
      else output.push(word);
    });
    return output.filter(Boolean);
  };

  wrap(details.business, 490, 22, true).forEach(line => {
    put(line, 50, 22, true, "0.06 0.42 0.29");
    down(26);
  });
  if (details.contact) {
    put(details.contact, 50);
    down(16);
  }
  if (details.address) {
    wrap(details.address, 490, 10).forEach(line => {
      put(line, 50, 10);
      down(14);
    });
  }
  if (details.vatNumber) {
    put("VAT number: " + details.vatNumber, 50, 10);
    down(14);
  }
  down(14);
  put("QUOTE", 50, 13, true);
  down(20);
  wrap("For: " + details.client, 490, 11).forEach(line => {
    put(line, 50);
    down(15);
  });
  put("Date: " + details.date, 50);
  down(14);
  rule();
  put("Item", 50, 10, true);
  put("Qty", 330, 10, true);
  put("Price", 390, 10, true);
  right("Amount", 10, true);
  down(20);

  details.lines.forEach(item => {
    const nameLines = wrap(item.name, 265, 11);
    put(nameLines[0] || "", 50);
    put(String(item.quantity), 330);
    put(item.unitPrice, 390);
    right(item.amount, 11);
    down(16);
    nameLines.slice(1).forEach(line => {
      put(line, 50);
      down(16);
    });
  });

  rule();
  if (details.adjustments.length) {
    [["Subtotal", details.subtotal], ...details.adjustments].forEach(([label, value]) => {
      put(label, 330);
      right(value);
      down(17);
    });
    down(6);
  }
  put("TOTAL", 330, 15, true);
  right(details.total, 15, true);
  down(24);

  if (details.depositPercent) {
    put("Deposit to book (" + details.depositPercent + "%)", 330, 11, true, "0.06 0.42 0.29");
    right(details.deposit, 11, true, "0.06 0.42 0.29");
    down(22);
  }
  if (Object.values(details.payment || {}).some(Boolean)) {
    down(10);
    put("EFT PAYMENT DETAILS", 50, 11, true, "0.06 0.42 0.29");
    down(17);
    [
      ["Bank", details.payment.bankName],
      ["Account holder", details.payment.accountName],
      ["Account number", details.payment.accountNumber],
      ["Branch code", details.payment.branchCode],
      ["Account type", details.payment.accountType],
      ["Reference", details.payment.paymentReference]
    ].forEach(([label, value]) => {
      if (!value) return;
      wrap(label + ": " + value, 490, 10).forEach(line => {
        put(line, 50, 10);
        down(14);
      });
    });
  }
  down(18);
  put("This quote is valid until " + details.validUntil + ".", 50);

  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "",
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>",
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>"
  ];
  const kids = [];
  pages.forEach(page => {
    const stream = page.join("\n");
    const pageObject = objects.length + 1;
    kids.push(pageObject + " 0 R");
    objects.push(
      "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents " + (pageObject + 1) + " 0 R>>",
      "<</Length " + stream.length + ">>\nstream\n" + stream + "\nendstream"
    );
  });
  objects[1] = "<</Type/Pages/Kids[" + kids.join(" ") + "]/Count " + kids.length + ">>";

  let output = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = output.length;
    output += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
    return offset;
  });
  const xrefOffset = output.length;
  output += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  output += offsets.map(offset => String(offset).padStart(10, "0") + " 00000 n \n").join("");
  output += "trailer\n<</Size " + (objects.length + 1) + "/Root 1 0 R>>\n";
  output += "startxref\n" + xrefOffset + "\n%%EOF";

  return new Blob([
    Uint8Array.from(output, character => character.charCodeAt(0))
  ], { type: "application/pdf" });
}
