/* Thin wrapper around pdf.js for text extraction. Works in extension pages
   (chrome-extension://) and plain pages/Electron (resolved relative to this file). */
import * as pdfjs from "./pdf.min.mjs";

const api = globalThis.browser ?? globalThis.chrome;
pdfjs.GlobalWorkerOptions.workerSrc =
  api?.runtime?.getURL?.("vendor/pdf.worker.min.mjs") ??
  new URL("./pdf.worker.min.mjs", import.meta.url).href;

export async function extractPdfText(file) {
  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;
  try {
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      let text = "";
      let lastY = null;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const y = item.transform?.[5];
        if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 2) text += "\n";
        else if (text && !text.endsWith("\n") && !text.endsWith(" ")) text += " ";
        text += item.str;
        if (y !== undefined) lastY = y;
      }
      const cleaned = text.replace(/[ \t]+/g, " ").trim();
      if (cleaned) pages.push(cleaned);
    }
    return pages.join("\n\n").trim();
  } finally {
    // a corrupt page mid-loop must not leak the document + its web worker
    await doc.destroy().catch(() => {});
  }
}
