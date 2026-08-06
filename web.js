/* Flashread web (PWA) — home + reader. Entry points: paste, files, clipboard,
   and shared text via the Web Share Target / ?text= URL params. */
(() => {
  "use strict";
  const C = globalThis.FRCore;
  const S = globalThis.FRStore;
  const R = globalThis.FRReader;

  const root = document.getElementById("root");
  const homeView = document.getElementById("home-view");
  const readerView = document.getElementById("reader-view");
  const readerMount = document.getElementById("reader-mount");
  const themeToggle = document.getElementById("theme-toggle");
  const historySection = document.getElementById("history-section");
  const historyGrid = document.getElementById("history-grid");
  const historyHead = historySection.querySelector("h2");
  const viewAllBtn = document.getElementById("view-all");
  const pasteInput = document.getElementById("paste-input");
  const useSampleBtn = document.getElementById("use-sample");
  const startBtn = document.getElementById("start-reading");
  const readClipboardBtn = document.getElementById("read-clipboard");
  const resumeBtn = document.getElementById("resume-bookmark");
  const bookmarkFile = document.getElementById("bookmark-file");
  const fileInput = document.getElementById("file-input");
  const fileDrop = document.getElementById("file-drop");
  const fileDropLabel = document.getElementById("file-drop-label");
  const FILE_DROP_DEFAULT = "Tap to open a document — PDF, EPUB, DOCX, HTML, TXT, or Markdown";

  let pasteTitle = null;

  readClipboardBtn.innerHTML = R.ICONS.zap + " Read clipboard";
  resumeBtn.innerHTML = R.ICONS.bookmark + " Resume from bookmark";
  useSampleBtn.innerHTML = R.ICONS.book + " Use sample";
  startBtn.innerHTML = R.ICONS.zap + " Start reading";
  historyHead.innerHTML = R.ICONS.history + " Recently read";
  fileDrop.insertBefore(
    new DOMParser().parseFromString(R.ICONS.upload, "text/html").body.firstChild,
    fileDropLabel
  );
  const tabDecor = { text: R.ICONS.text + " Text", file: R.ICONS.upload + " File" };
  for (const tab of document.querySelectorAll(".app-tab")) {
    tab.innerHTML = tabDecor[tab.dataset.tab];
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeToggle.innerHTML = R.ICONS[theme === "dark" ? "sun" : "moon"];
  }
  themeToggle.addEventListener("click", async () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    await S.patchSettings({ theme: next });
    applyTheme(next);
  });

  for (const tab of document.querySelectorAll(".app-tab")) {
    tab.addEventListener("click", () => {
      for (const t of document.querySelectorAll(".app-tab")) {
        t.setAttribute("aria-selected", String(t === tab));
      }
      for (const p of document.querySelectorAll(".app-tabpanel")) {
        p.hidden = p.dataset.panel !== tab.dataset.tab;
      }
    });
  }

  let readerHandle = null;

  function showHome() {
    readerHandle?.destroy?.();
    readerHandle = null;
    readerView.hidden = true;
    homeView.hidden = false;
    renderHistory();
  }

  async function openReader(text, title, extra = {}) {
    const clean = (text ?? "").trim();
    if (!clean) {
      R.toast(root, "Nothing to read. Paste text or share some first.");
      return;
    }
    // a reader may already be open (hashchange share while reading) — destroy
    // it or its keyboard listeners/timers double-handle every keypress
    readerHandle?.destroy?.();
    homeView.hidden = true;
    readerView.hidden = false;
    readerMount.innerHTML = "";
    readerHandle = await R.mount(readerMount, {
      text: clean,
      title: title ?? null,
      initialIndex: extra.index,
      initialWpm: extra.wpm,
      contextPane: true,
      onExit: showHome,
    });
  }

  // ---------- history ----------
  function historyRow(entry) {
    const pct = Math.min(100, Math.round((entry.index / Math.max(1, entry.total)) * 100));
    const card = R.el("div", "fr-card");
    const main = R.el("button", "fr-card__main");
    main.type = "button";
    main.title = "Resume reading";
    const t = R.el("div", "fr-card__title");
    t.textContent = entry.title || "Untitled passage";
    const ex = R.el("div", "fr-card__excerpt");
    ex.textContent = entry.text.slice(0, 140);
    const stats = R.el("div", "fr-card__stats");
    stats.innerHTML = `<span>${pct}% · ${entry.wpm} wpm</span><span>${C.timeAgo(entry.updatedAt)}</span>`;
    const bar = R.el("div", "fr-card__bar");
    const fill = R.el("div", "fr-card__bar-fill");
    fill.style.width = `${pct}%`;
    bar.appendChild(fill);
    main.append(t, ex, stats, bar);
    main.addEventListener("click", () => {
      openReader(entry.text, entry.title, { index: entry.index, wpm: entry.wpm });
    });
    const tools = R.el("div", "fr-card__tools");
    const delBtn = R.button("", "ghost fr-btn--icon", "trash", "Remove from history");
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await S.removeHistory(entry.key);
      renderHistory();
    });
    tools.append(delBtn);
    card.append(main, tools);
    return card;
  }

  async function renderHistory() {
    const list = await S.getHistory();
    historySection.hidden = list.length === 0;
    viewAllBtn.textContent = `Clear all (${list.length})`;
    historyGrid.innerHTML = "";
    for (const entry of list.slice(0, 6)) historyGrid.appendChild(historyRow(entry));
  }
  viewAllBtn.addEventListener("click", async () => {
    await S.clearHistory();
    renderHistory();
  });

  // ---------- inputs ----------
  useSampleBtn.addEventListener("click", () => {
    pasteInput.value = C.SAMPLE_TEXT;
    pasteTitle = "Sample passage";
  });
  pasteInput.addEventListener("input", () => {
    pasteTitle = null;
  });
  startBtn.addEventListener("click", () => openReader(pasteInput.value, pasteTitle));

  readClipboardBtn.addEventListener("click", async () => {
    try {
      const text = (await navigator.clipboard.readText())?.trim();
      if (!text) return R.toast(root, "Clipboard is empty — copy some text first.");
      openReader(text, "Clipboard");
    } catch {
      R.toast(root, "Couldn't read the clipboard — paste the text below instead.");
    }
  });

  resumeBtn.addEventListener("click", () => bookmarkFile.click());
  bookmarkFile.addEventListener("change", async () => {
    const file = bookmarkFile.files?.[0];
    bookmarkFile.value = "";
    if (!file) return;
    try {
      const bm = S.parseBookmark(await file.text());
      openReader(bm.text, bm.title ?? file.name, { index: bm.index, wpm: bm.wpm });
    } catch (err) {
      R.toast(root, err?.message ?? "Couldn't read that bookmark file.");
    }
  });

  fileDrop.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    fileDrop.disabled = true;
    fileDropLabel.textContent = "Extracting text…";
    try {
      const { extractFromFile } = await import("./vendor/file-import.mjs");
      const { text, title } = await extractFromFile(file);
      openReader(text, title);
    } catch (err) {
      R.toast(root, err?.message ?? "Failed to read that file.");
    } finally {
      fileDrop.disabled = false;
      fileDropLabel.textContent = FILE_DROP_DEFAULT;
    }
  });

  // ---------- share target / URL param entry ----------
  // Android (installed PWA): share sheet issues GET ./?title=…&text=…&url=…
  // iOS: a Shortcut opens ./?text=<shared text> (see README)
  function consumeEntryParams() {
    const qs = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
    const pick = (k) => qs.get(k) ?? hash.get(k);
    const hadParams = location.search.length > 1 || location.hash.length > 1;
    const text = pick("text");
    const title = pick("title");
    const url = pick("url");
    if (hadParams) history.replaceState(null, "", location.pathname);

    if (text && text.trim()) {
      openReader(text, title?.trim() || "Shared text");
      return true;
    }
    if (url && url.trim()) {
      pasteInput.value = url.trim();
      R.toast(root, "A link was shared. Flashread can't fetch pages here — share or paste the article text instead.");
      return false;
    }
    if (hadParams && (qs.has("text") || hash.has("text"))) {
      R.toast(root, "Nothing to read in the shared content.");
    }
    return false;
  }

  // If the app is already open when a share/Shortcut navigates to #text=…,
  // it's a same-document navigation — handle it live.
  window.addEventListener("hashchange", () => {
    consumeEntryParams();
  });

  // ---------- boot ----------
  (async () => {
    const settings = await S.getSettings();
    applyTheme(settings.theme);
    if (!consumeEntryParams()) renderHistory();
    if ("serviceWorker" in navigator) {
      try {
        await navigator.serviceWorker.register("./sw.js");
      } catch {}
    }
  })();
})();
