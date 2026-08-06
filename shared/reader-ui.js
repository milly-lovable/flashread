/* Flashread reader component — vanilla JS port of the web app's RSVP reader.
   Renders into any container (extension page or shadow DOM) and persists
   position/settings through FRStore. */
(() => {
  "use strict";
  const C = globalThis.FRCore;
  const S = globalThis.FRStore;

  const ICONS = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72c0 .84.93 1.35 1.63.9l10.06-6.86a1.08 1.08 0 0 0 0-1.8L9.63 4.24A1.08 1.08 0 0 0 8 5.14Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 19 2 12 11 5 11 19" fill="currentColor" stroke="none"/><polygon points="22 19 13 12 22 5 22 19" fill="currentColor" stroke="none"/></svg>',
    fwd: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="13 19 22 12 13 5 13 19" fill="currentColor"/><polygon points="2 19 11 12 2 5 2 19" fill="currentColor"/></svg>',
    restart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.5.87l-4.5-2.6a2 2 0 0 0-2 0l-4.5 2.6A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>',
    gauge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>',
    type: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v6"/><path d="M15 10H9"/><path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.5.87l-4.5-2.6a2 2 0 0 0-2 0l-4.5 2.6A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>',
    text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8l6 6v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    history: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>',
    dock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
    vfull: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="8 18 12 22 16 18"/><polyline points="8 6 12 2 16 6"/><line x1="12" y1="6" x2="12" y2="18"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    chevdown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
    chevup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 15 12 9 18 15"/></svg>',
    grip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 5 5 15"/><path d="M19 9 9 19"/></svg>',
  };

  function el(tag, className, html) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function toast(root, message) {
    const t = el("div", "fr-toast");
    t.textContent = message;
    root.appendChild(t);
    setTimeout(() => t.remove(), 3200);
  }

  function downloadJson(doc, data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = doc.createElement("a");
    a.href = url;
    a.download = filename;
    doc.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function dialog(root, { title, description, wide, body, actions }) {
    const backdrop = el("div", "fr-dialog-backdrop");
    const box = el("div", "fr-dialog" + (wide ? " fr-dialog--wide" : ""));
    const h = el("h3");
    h.textContent = title;
    box.appendChild(h);
    if (description) {
      const p = el("p");
      p.textContent = description;
      box.appendChild(p);
    }
    if (body) box.appendChild(body);
    const actionsRow = el("div", "fr-dialog__actions");
    for (const a of actions) actionsRow.appendChild(a);
    box.appendChild(actionsRow);
    backdrop.appendChild(box);
    backdrop.addEventListener("mousedown", (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
    root.appendChild(backdrop);
    return backdrop;
  }

  function button(label, variant, icon, title) {
    const b = el("button", `fr-btn fr-btn--${variant}`);
    if (icon) b.innerHTML = ICONS[icon];
    if (label) b.appendChild(document.createTextNode(label));
    if (title) b.title = title;
    b.type = "button";
    return b;
  }

  async function mount(container, opts) {
    const {
      text: initialText,
      title = null,
      initialIndex,
      initialWpm,
      onExit,
      onNewText,
      onIndexChange,
      allowEdit = true,
      exitLabel = "New text",
      contextPane = false,
    } = opts;

    const settings = await S.getSettings();

    let text = initialText;
    let tokens = C.tokenize(text);
    let key = C.hashKey(text);

    // Resume position: explicit override wins, otherwise stored history entry.
    let index = Math.max(0, initialIndex ?? 0);
    let wpm = initialWpm ?? settings.wpm;
    if (initialIndex === undefined || initialWpm === undefined) {
      const saved = await S.findHistory(key);
      if (saved) {
        if (initialIndex === undefined && typeof saved.index === "number") index = saved.index;
        if (initialWpm === undefined && typeof saved.wpm === "number") wpm = saved.wpm;
      }
    }
    // a saved index at/past the end means the passage was finished — restart
    // it rather than flashing the last word and stopping
    if (tokens.length && index >= tokens.length) index = 0;

    let playing = false;
    let lastNotified = -1;
    let fontSize = settings.fontSize;
    let font = settings.font in C.FONTS ? settings.font : "sans";
    let customTitle = null;
    let timer = null;
    let destroyed = false;
    const startIndex = index;

    const doc = container.ownerDocument;
    const root = container.closest(".fr-root") || container;

    // ---------- DOM ----------
    const wrap = el("div", "fr-reader");

    const meta = el("div", "fr-reader__meta");
    const metaTitle = el("div", "fr-reader__title");
    const metaStats = el("div", "fr-tabular");
    meta.append(metaTitle, metaStats);

    const frame = el("div", "fr-frame");
    frame.style.height = `${settings.readerHeight}px`;
    const guide = el("div", "fr-frame__guide");
    guide.setAttribute("aria-hidden", "true");
    const stage = el("div", "fr-frame__stage");
    const word = el("div", "fr-word");
    const before = el("span", "fr-word__before");
    const pivot = el("span", "fr-word__pivot");
    const after = el("span", "fr-word__after");
    word.append(before, pivot, after);
    stage.appendChild(word);
    const progress = el("div", "fr-frame__progress");
    const progressFill = el("div", "fr-frame__progress-fill");
    progress.appendChild(progressFill);
    frame.append(guide, stage, progress);

    const controls = el("div", "fr-reader__controls");
    const transport = el("div", "fr-reader__transport");

    const backBtn = button("", "ghost fr-btn--icon", "back", "Back 10 words (Shift+←)");
    const playBtn = button("", "play", "play", "Play / Pause (Space)");
    const fwdBtn = button("", "ghost fr-btn--icon", "fwd", "Forward 10 words (Shift+→)");
    const restartBtn = button("", "ghost fr-btn--icon", "restart", "Restart (R)");
    const saveBtn = button("Save", "ghost", "save", "Save this passage to your library with a name");
    const exportBtn = button("Export", "ghost", "download", "Download a bookmark file with your text and current position");
    const followBtn = button("Follow", "ghost", "book", "Follow along in the full text — the current word is highlighted");
    const editBtn = button("Edit", "ghost", "edit", "Edit the underlying text");
    const exitBtn = button(exitLabel, "ghost", null, null);

    transport.append(backBtn, playBtn, fwdBtn, restartBtn, saveBtn, exportBtn);
    if (contextPane) transport.append(followBtn);
    if (allowEdit) transport.append(editBtn);
    if (onExit) transport.append(exitBtn);

    // Settings panels
    const panels = el("div", "fr-panels");

    function panel(icon, label) {
      const p = el("div", "fr-panel");
      const head = el("div", "fr-panel__head");
      const left = el("div", "fr-panel__row");
      left.innerHTML = ICONS[icon];
      left.querySelector("svg").style.width = "14px";
      left.querySelector("svg").style.height = "14px";
      left.appendChild(document.createTextNode(" " + label));
      const value = el("span", "fr-panel__value");
      head.append(left, value);
      p.appendChild(head);
      return { p, value };
    }

    const speedPanel = panel("gauge", "Speed");
    const speedSlider = el("input", "fr-range");
    Object.assign(speedSlider, { type: "range", min: 80, max: 1000, step: 10 });
    speedSlider.setAttribute("aria-label", "Reading speed");
    speedPanel.p.appendChild(speedSlider);

    const sizePanel = panel("type", "Font size");
    const sizeRow = el("div", "fr-panel__row");
    const sizeMinus = button("", "outline fr-btn--icon", "minus", "Smaller");
    const sizeSlider = el("input", "fr-range");
    Object.assign(sizeSlider, { type: "range", min: 24, max: 140, step: 2 });
    sizeSlider.setAttribute("aria-label", "Font size");
    const sizePlus = button("", "outline fr-btn--icon", "plus", "Bigger");
    sizeRow.append(sizeMinus, sizeSlider, sizePlus);
    sizePanel.p.appendChild(sizeRow);

    const fontPanel = panel("type", "Typeface");
    const fontSelect = el("select", "fr-select");
    fontSelect.setAttribute("aria-label", "Typeface");
    for (const [k, v] of Object.entries(C.FONTS)) {
      const o = el("option");
      o.value = k;
      o.textContent = v.label;
      fontSelect.appendChild(o);
    }
    fontPanel.p.appendChild(fontSelect);

    panels.append(speedPanel.p, sizePanel.p, fontPanel.p);
    controls.append(transport, panels);

    const hint = el("div", "fr-reader__hint");
    hint.textContent =
      "Space = play/pause · ← → step · Shift+← → skip 10 · ↑ ↓ speed · R restart" +
      (onExit ? " · Esc close" : "");

    // ---------- follow-along text pane (PDFs, pasted text — anything without
    // a live page to highlight) ----------
    const CONTEXT_HL = "flashread-context";
    let contextVisible = contextPane && settings.contextPane !== false;
    let contextBody = null;
    let contextNode = null;
    let tokenOffsets = null;
    const contextWrap = el("div", "fr-context");
    if (contextPane) {
      contextBody = el("div", "fr-context__body");
      contextNode = document.createTextNode(text);
      contextBody.appendChild(contextNode);
      contextWrap.appendChild(contextBody);
      contextWrap.hidden = !contextVisible;
    }

    // char offsets per kept token — same whitespace-split + keep rule as tokenize()
    function computeOffsets(src) {
      const out = [];
      for (const m of src.matchAll(/\S+/g)) {
        if (C.tokenize(m[0]).length === 1) out.push([m.index, m.index + m[0].length]);
      }
      return out;
    }

    function updateContextHighlight(shown) {
      if (!contextPane || !contextVisible || !contextNode) return;
      if (typeof Highlight === "undefined" || typeof CSS === "undefined" || !CSS.highlights) return;
      tokenOffsets ??= computeOffsets(text);
      const off = tokenOffsets[shown];
      if (!off) return;
      const range = new Range();
      range.setStart(contextNode, off[0]);
      range.setEnd(contextNode, off[1]);
      CSS.highlights.set(CONTEXT_HL, new Highlight(range));
      const rect = range.getBoundingClientRect();
      const box = contextWrap.getBoundingClientRect();
      if (rect.top < box.top + 20 || rect.bottom > box.bottom - 20) {
        contextWrap.scrollTop += rect.top - (box.top + box.height * 0.4);
      }
    }

    function clearContextHighlight() {
      try {
        if (typeof CSS !== "undefined" && CSS.highlights) CSS.highlights.delete(CONTEXT_HL);
      } catch {}
    }

    if (contextPane) {
      followBtn.addEventListener("click", () => {
        contextVisible = !contextVisible;
        contextWrap.hidden = !contextVisible;
        S.patchSettings({ contextPane: contextVisible });
        if (contextVisible) updateContextHighlight(Math.min(index, Math.max(0, tokens.length - 1)));
        else clearContextHighlight();
      });
    }

    wrap.append(meta, frame);
    if (contextPane) wrap.append(contextWrap);
    wrap.append(controls, hint);
    container.appendChild(wrap);

    // ---------- persistence ----------
    let persistTimer = null;
    function persist(immediate = false) {
      clearTimeout(persistTimer);
      const write = () =>
        S.upsertHistory({
          key,
          title: customTitle ?? title ?? null,
          text,
          // index === total marks a finished passage (resume restarts it)
          index: Math.min(index, tokens.length),
          wpm,
          total: tokens.length,
        }).catch(() => {}); // storage quota/teardown — never break playback
      if (immediate) write();
      else persistTimer = setTimeout(write, 250);
    }

    // ---------- rendering ----------
    function currentToken() {
      return tokens[Math.min(index, tokens.length - 1)] ?? { word: "", raw: "" };
    }

    function layoutWord() {
      const w = word.getBoundingClientRect().width;
      const pivotHalf = pivot.getBoundingClientRect().width / 2;
      const anchor = w * 0.38;
      before.style.right = `${w - (anchor - pivotHalf)}px`;
      after.style.left = `${anchor + pivotHalf}px`;
    }

    function render() {
      const t = currentToken();
      const raw = t.raw;
      const inRaw = raw.indexOf(t.word);
      const orp = C.orpIndex(t.word);
      const pivotAt = inRaw >= 0 ? inRaw + orp : C.orpIndex(raw);

      word.style.fontFamily = C.FONTS[font].stack;
      word.style.fontSize = `${fontSize}px`;
      word.style.height = `${fontSize * 1.2}px`;

      before.textContent = raw.slice(0, pivotAt);
      pivot.textContent = raw.charAt(pivotAt) || " ";
      after.textContent = raw.slice(pivotAt + 1);
      layoutWord();

      const total = tokens.length;
      const shown = Math.min(index, Math.max(0, total - 1));
      if (shown !== lastNotified) {
        lastNotified = shown;
        try { onIndexChange?.(shown, t); } catch {}
        updateContextHighlight(shown);
      }
      const secsLeft = Math.max(0, Math.round((total - index) * (60 / Math.max(60, wpm))));
      const m = Math.floor(secsLeft / 60);
      const s = secsLeft % 60;
      metaTitle.textContent = customTitle ?? title ?? "Untitled passage";
      metaStats.textContent = `${shown + 1} / ${total} · ${m}:${String(s).padStart(2, "0")} left`;
      progressFill.style.width = `${total === 0 ? 0 : Math.min(100, (index / total) * 100)}%`;

      playBtn.innerHTML = playing ? ICONS.pause : ICONS.play;
      playBtn.title = "Play / Pause (Space)";
      speedSlider.value = String(wpm);
      speedPanel.value.textContent = `${wpm} wpm`;
      sizeSlider.value = String(fontSize);
      sizePanel.value.textContent = `${fontSize}px`;
      fontSelect.value = font;
      fontPanel.value.textContent = C.FONTS[font].label.split(" ")[0];
    }

    // ---------- engine ----------
    function stopTimer() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function tick() {
      stopTimer();
      if (!playing || destroyed) return;
      if (index >= tokens.length) {
        playing = false;
        render();
        persist();
        return;
      }
      const t = currentToken();
      const delay = C.wordDelayMs(wpm, t.raw, t.brk);
      timer = setTimeout(() => {
        index += 1;
        render();
        persist();
        tick();
      }, delay);
    }

    function setPlaying(next) {
      playing = next;
      if (playing && index >= tokens.length) index = 0;
      render();
      tick();
    }

    function setIndex(next) {
      index = Math.max(0, Math.min(tokens.length - 1, next));
      render();
      persist();
      if (playing) tick();
    }

    function setWpm(next) {
      wpm = Math.max(80, Math.min(1200, next));
      render();
      persist();
      S.patchSettings({ wpm });
      if (playing) tick();
    }

    function setFontSize(next) {
      fontSize = Math.max(24, Math.min(140, next));
      render();
      S.patchSettings({ fontSize });
    }

    function setText(nextText) {
      const clamped = Math.min(index, Math.max(0, C.tokenize(nextText).length - 1));
      text = nextText;
      tokens = C.tokenize(text);
      key = C.hashKey(text);
      index = clamped;
      if (contextNode) {
        contextNode.nodeValue = text;
        tokenOffsets = null;
      }
      lastNotified = -1;
      render();
      persist();
      if (onNewText) onNewText(text);
    }

    // ---------- dialogs ----------
    function openSaveDialog() {
      const input = el("input", "fr-input");
      input.placeholder = "e.g. Sapiens, chapter 3";
      input.value = customTitle ?? title ?? "";
      const cancel = button("Cancel", "ghost");
      const save = button("Save", "primary");
      const dlg = dialog(root, {
        title: "Save this passage",
        description: "Give it a name so you can find it later in your reading history.",
        body: input,
        actions: [cancel, save],
      });
      const commit = () => {
        const v = input.value.trim();
        if (!v) return;
        customTitle = v;
        persist();
        render();
        dlg.remove();
        toast(root, "Saved to your reading history.");
      };
      save.addEventListener("click", commit);
      input.addEventListener("keydown", (e) => e.key === "Enter" && commit());
      cancel.addEventListener("click", () => dlg.remove());
      input.focus();
    }

    function openExitDialog() {
      const field = el("div");
      const label = el("div", "fr-xs fr-muted");
      label.textContent = "Name (used if you save)";
      label.style.marginBottom = "6px";
      const input = el("input", "fr-input");
      input.placeholder = "Untitled passage";
      input.value = customTitle ?? title ?? "";
      field.append(label, input);
      const cancel = button("Cancel", "ghost");
      const del = button("Delete", "danger");
      const save = button("Save & exit", "primary");
      const dlg = dialog(root, {
        title: "Before you start a new one",
        description: "Save this passage to your reading history, or delete it?",
        body: field,
        actions: [cancel, del, save],
      });
      cancel.addEventListener("click", () => dlg.remove());
      save.addEventListener("click", async () => {
        clearTimeout(persistTimer);
        await S.upsertHistory({
          key,
          title: input.value.trim() || customTitle || title || "Untitled passage",
          text,
          index: Math.min(index, Math.max(0, tokens.length - 1)),
          wpm,
          total: tokens.length,
        });
        dlg.remove();
        exit();
      });
      del.addEventListener("click", async () => {
        clearTimeout(persistTimer);
        await S.removeHistory(key);
        dlg.remove();
        exit();
      });
    }

    function openEditDialog() {
      setPlaying(false);
      const ta = el("textarea", "fr-textarea");
      ta.style.minHeight = "260px";
      ta.value = text;
      const cancel = button("Cancel", "ghost");
      const save = button("Save text", "primary");
      const dlg = dialog(root, {
        title: "Edit text",
        description:
          "Tweak the passage — fix transcription mistakes, trim filler, or add a note. Your position will be kept (or clamped to the new end).",
        wide: true,
        body: ta,
        actions: [cancel, save],
      });
      cancel.addEventListener("click", () => dlg.remove());
      save.addEventListener("click", () => {
        const v = ta.value;
        if (v.trim() && v !== text) setText(v);
        dlg.remove();
      });
      ta.focus();
    }

    function exportBookmark() {
      downloadJson(
        doc,
        S.makeBookmark({ title: customTitle ?? title, text, index, wpm }),
        `${(customTitle ?? title ?? "flashread").replace(/[^a-z0-9-_]+/gi, "_").slice(0, 40) || "flashread"}-bookmark.json`
      );
      toast(root, "Bookmark downloaded.");
    }

    function exit() {
      handle.destroy();
      onExit?.();
    }

    function requestExit() {
      if (!onExit) return;
      if (index === startIndex && !customTitle) {
        exit();
        return;
      }
      setPlaying(false);
      openExitDialog();
    }

    // ---------- events ----------
    backBtn.addEventListener("click", () => setIndex(index - 10));
    fwdBtn.addEventListener("click", () => setIndex(index + 10));
    playBtn.addEventListener("click", () => setPlaying(!playing));
    restartBtn.addEventListener("click", () => {
      index = 0;
      setPlaying(true);
    });
    saveBtn.addEventListener("click", openSaveDialog);
    exportBtn.addEventListener("click", exportBookmark);
    editBtn.addEventListener("click", openEditDialog);
    exitBtn.addEventListener("click", requestExit);

    speedSlider.addEventListener("input", () => setWpm(Number(speedSlider.value)));
    sizeSlider.addEventListener("input", () => setFontSize(Number(sizeSlider.value)));
    sizeMinus.addEventListener("click", () => setFontSize(fontSize - 4));
    sizePlus.addEventListener("click", () => setFontSize(fontSize + 4));
    fontSelect.addEventListener("change", () => {
      font = fontSelect.value;
      render();
      S.patchSettings({ font });
    });

    function onKeyDown(e) {
      // browser chords (⌘R reload, ⌘← back, Ctrl+Space …) must not drive the
      // reader — bare Shift stays allowed (Shift+arrows = skip 10)
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.composedPath?.()[0] ?? e.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setPlaying(!playing);
      } else if (e.code === "ArrowLeft") {
        setIndex(index - (e.shiftKey ? 10 : 1));
      } else if (e.code === "ArrowRight") {
        setIndex(index + (e.shiftKey ? 10 : 1));
      } else if (e.code === "ArrowUp") {
        e.preventDefault();
        setWpm(wpm + 25);
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        setWpm(wpm - 25);
      } else if (e.key === "r" || e.key === "R") {
        setIndex(0);
      } else if (e.key === "Escape") {
        requestExit();
      }
    }
    doc.addEventListener("keydown", onKeyDown, true);

    let heightTimer = null;
    const ro = new ResizeObserver(() => {
      layoutWord();
      clearTimeout(heightTimer);
      heightTimer = setTimeout(() => {
        // docked overlay forces a fixed, non-resizable height — don't persist it
        if (getComputedStyle(frame).resize === "none") return;
        const h = Math.round(frame.getBoundingClientRect().height);
        if (Math.abs(h - settings.readerHeight) > 1) {
          settings.readerHeight = h;
          S.patchSettings({ readerHeight: h });
        }
      }, 400);
    });
    ro.observe(frame);

    render();
    // immediate initial save — a session must survive even if the page is
    // closed right after opening (e.g. share → glance → close)
    persist(true);

    const handle = {
      destroy() {
        if (destroyed) return;
        destroyed = true;
        stopTimer();
        clearTimeout(persistTimer);
        clearTimeout(heightTimer);
        ro.disconnect();
        clearContextHighlight();
        doc.removeEventListener("keydown", onKeyDown, true);
        wrap.remove();
      },
      requestExit,
      setPlaying,
      getState: () => ({
        index,
        wpm,
        playing,
        fontSize,
        font,
        key,
        text,
        title: customTitle ?? title ?? null,
        total: tokens.length,
      }),
    };
    return handle;
  }

  globalThis.FRReader = { mount, ICONS, el, toast, dialog, button, downloadJson };
})();
