/* Universal document importer: PDF, EPUB, DOCX, HTML, TXT/Markdown.
   Dependency-free — EPUB/DOCX are zip containers, unpacked with a minimal
   zip reader on top of the platform's native DecompressionStream. */

// ---------- minimal zip reader (stored + deflate entries) ----------
async function unzip(buf) {
  const dv = new DataView(buf);
  let eocd = -1;
  const minPos = Math.max(0, buf.byteLength - 65558);
  for (let i = buf.byteLength - 22; i >= minPos; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Not a zip archive.");
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const entries = new Map();
  const td = new TextDecoder();
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true);
    const csize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const commentLen = dv.getUint16(off + 32, true);
    const lho = dv.getUint32(off + 42, true);
    const name = td.decode(new Uint8Array(buf, off + 46, nameLen));
    entries.set(name, { method, csize, lho });
    off += 46 + nameLen + extraLen + commentLen;
  }
  async function read(name) {
    const e = entries.get(name);
    if (!e) return null;
    if (dv.getUint32(e.lho, true) !== 0x04034b50) throw new Error("Corrupt zip entry.");
    const nameLen = dv.getUint16(e.lho + 26, true);
    const extraLen = dv.getUint16(e.lho + 28, true);
    const start = e.lho + 30 + nameLen + extraLen;
    const data = new Uint8Array(buf, start, e.csize);
    if (e.method === 0) return data;
    if (e.method === 8) {
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    throw new Error("Unsupported zip compression method.");
  }
  const readText = async (name) => {
    const data = await read(name);
    return data ? new TextDecoder().decode(data) : null;
  };
  return { names: [...entries.keys()], read, readText };
}

// ---------- html/xhtml → readable text ----------
const LEAF_BLOCKS = "p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,td,dd,dt,figcaption";

function docToText(doc) {
  for (const el of doc.querySelectorAll("script,style,noscript,template,nav,header,footer,aside")) el.remove();
  const blocks = [];
  for (const b of doc.querySelectorAll(LEAF_BLOCKS)) {
    if (b.querySelector(LEAF_BLOCKS)) continue; // take leaf blocks only, no double counting
    const t = b.textContent.replace(/\s+/g, " ").trim();
    if (t) blocks.push(t);
  }
  if (blocks.length) return blocks.join("\n\n");
  return (doc.body ?? doc.documentElement)?.textContent.replace(/\s+/g, " ").trim() ?? "";
}

function htmlToText(html) {
  return docToText(new DOMParser().parseFromString(html, "text/html"));
}

// ---------- epub ----------
async function extractEpub(buf) {
  const zip = await unzip(buf);
  const container = (await zip.readText("META-INF/container.xml")) ?? "";
  const opfPath =
    container.match(/full-path="([^"]+)"/)?.[1] ?? zip.names.find((n) => n.toLowerCase().endsWith(".opf"));
  if (!opfPath) throw new Error("Not a valid EPUB (no package file).");
  const opfXml = await zip.readText(opfPath);
  if (!opfXml) throw new Error("Not a valid EPUB (missing package file).");
  const opf = new DOMParser().parseFromString(opfXml, "application/xml");
  const baseDir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";

  const manifest = new Map();
  for (const item of opf.getElementsByTagNameNS("*", "item")) {
    manifest.set(item.getAttribute("id"), {
      href: item.getAttribute("href") ?? "",
      type: item.getAttribute("media-type") ?? "",
    });
  }
  const spine = [...opf.getElementsByTagNameNS("*", "itemref")]
    .map((ref) => manifest.get(ref.getAttribute("idref")))
    .filter((item) => item && /html/.test(item.type));

  const chapters = [];
  for (const item of spine) {
    const path = baseDir + decodeURIComponent(item.href.split("#")[0]);
    const xhtml = await zip.readText(path);
    if (!xhtml) continue;
    const text = htmlToText(xhtml);
    if (text) chapters.push(text);
  }
  if (!chapters.length) throw new Error("No readable chapters found in this EPUB.");
  const title = opf.getElementsByTagNameNS("*", "title")[0]?.textContent.trim() || null;
  return { text: chapters.join("\n\n"), title };
}

// ---------- docx ----------
async function extractDocx(buf) {
  const zip = await unzip(buf);
  const xml = await zip.readText("word/document.xml");
  if (!xml) throw new Error("Not a valid DOCX (missing document.xml).");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const paras = [];
  for (const p of doc.getElementsByTagNameNS("*", "p")) {
    // walk runs in document order: w:br and w:tab must contribute separators
    // or the words around them fuse into one token
    let s = "";
    for (const node of p.getElementsByTagNameNS("*", "*")) {
      if (node.localName === "t") s += node.textContent;
      else if (node.localName === "br" || node.localName === "cr") s += "\n";
      else if (node.localName === "tab") s += " ";
    }
    const trimmed = s.replace(/\s+/g, " ").trim();
    if (trimmed) paras.push(trimmed);
  }
  if (!paras.length) throw new Error("No text found in this DOCX.");
  return paras.join("\n\n");
}

// ---------- dispatcher ----------
export async function extractFromFile(file) {
  const name = file.name ?? "document";
  const ext = name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? "";
  const baseTitle = name.replace(/\.[a-z0-9]+$/i, "");

  if (["txt", "md", "markdown", "text"].includes(ext) || file.type === "text/plain") {
    const text = (await file.text()).trim();
    if (!text) throw new Error("That file is empty.");
    return { text, title: name };
  }
  if (["html", "htm", "xhtml"].includes(ext) || file.type === "text/html") {
    const doc = new DOMParser().parseFromString(await file.text(), "text/html");
    const title = doc.querySelector("title")?.textContent.trim() || doc.querySelector("h1")?.textContent.trim() || name;
    const text = docToText(doc);
    if (!text) throw new Error("No readable text found in that HTML file.");
    return { text, title };
  }

  const buf = await file.arrayBuffer();
  const head = String.fromCharCode(...new Uint8Array(buf.slice(0, 5)));

  if (ext === "pdf" || head.startsWith("%PDF-")) {
    const { extractPdfText } = await import("./pdf-extract.mjs");
    const text = await extractPdfText(new Blob([buf]));
    if (!text) throw new Error("No text found in this PDF (it may be scanned).");
    return { text, title: name };
  }
  if (head.startsWith("PK")) {
    if (ext === "docx") return { text: await extractDocx(buf), title: name };
    if (ext === "epub") {
      const r = await extractEpub(buf);
      return { text: r.text, title: r.title || baseTitle };
    }
    // unlabeled zip container — try both
    try {
      const r = await extractEpub(buf);
      return { text: r.text, title: r.title || baseTitle };
    } catch {}
    try {
      return { text: await extractDocx(buf), title: name };
    } catch {}
    throw new Error("Unsupported archive — expected an EPUB or DOCX.");
  }
  // last resort: plain text without a known extension (reject binary)
  const asText = new TextDecoder().decode(buf);
  if (asText.trim() && !asText.slice(0, 1000).includes("\u0000")) {
    return { text: asText.trim(), title: name };
  }
  throw new Error(`Unsupported file type${ext ? `: .${ext}` : ""}. Use PDF, EPUB, DOCX, HTML, TXT, or Markdown.`);
}
