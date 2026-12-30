/** Clipboard adapter with an injectable browser Clipboard API. */
export async function copyText(text, clipboard = globalThis.navigator?.clipboard) {
  if (!clipboard || typeof clipboard.writeText !== "function") {
    return { copied: false, reason: "unavailable" };
  }

  try {
    await clipboard.writeText(String(text ?? ""));
    return { copied: true };
  } catch {
    return { copied: false, reason: "write-failed" };
  }
}
