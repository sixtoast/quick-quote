/** Browser download adapter for a generated PDF Blob. */
export function downloadPdf(blob, filename, {
  document = globalThis.document,
  urlApi = globalThis.URL
} = {}) {
  if (!blob || blob.type !== "application/pdf") {
    return { downloaded: false, reason: "invalid-pdf" };
  }
  if (!document?.createElement || !urlApi?.createObjectURL) {
    return { downloaded: false, reason: "unavailable" };
  }

  let objectUrl;
  try {
    objectUrl = urlApi.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    return { downloaded: true };
  } catch {
    return { downloaded: false, reason: "download-failed" };
  } finally {
    if (objectUrl) urlApi.revokeObjectURL?.(objectUrl);
  }
}
