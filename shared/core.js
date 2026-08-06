/* Flashread core — tokenization, ORP, timing. Ported 1:1 from the web app. */
(() => {
  "use strict";

  // Split text into { word, raw, brk } tokens. `word` is the raw token
  // stripped of surrounding punctuation (used for ORP placement); `raw` keeps
  // punctuation (display + pause timing); `brk` records the separator that
  // FOLLOWED the token (0 = space, 1 = newline, 2 = blank line) so paragraph
  // ends still pause even though raw tokens can never contain whitespace.
  function tokenize(text) {
    const tokens = [];
    const parts = text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        const brk = /\n\s*\n/.test(part) ? 2 : part.includes("\n") ? 1 : 0;
        if (tokens.length && brk > tokens[tokens.length - 1].brk) {
          tokens[tokens.length - 1].brk = brk;
        }
        continue;
      }
      const word = part
        .replace(/[^\p{L}\p{N}'\-]+/gu, "")
        .replace(/^[-']+|[-']+$/g, "");
      if (word) tokens.push({ word, raw: part, brk: 0 });
    }
    return tokens;
  }

  // Optimal Recognition Point index inside a word.
  function orpIndex(word) {
    const n = word.length;
    return n <= 2 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : n <= 13 ? 3 : 4;
  }

  // Per-word delay multiplier: longer words, trailing punctuation, and
  // line/paragraph breaks after the word slow down. `brk` comes from
  // tokenize() — raw tokens themselves can never contain whitespace.
  function delayMultiplier(raw, brk = 0) {
    let m = 1;
    const letters = raw.replace(/[^\p{L}\p{N}]/gu, "");
    if (letters.length >= 8) m += 0.25;
    if (letters.length >= 12) m += 0.25;
    if (/(\.{3}|…)["'”’)\]]*$/.test(raw)) m += 1.8;
    else if (/[.!?]["'”’)\]]*$/.test(raw)) m += 1.4;
    else if (/[;:]["'”’)\]]*$/.test(raw)) m += 0.8;
    else if (/[,—–-]["'”’)\]]*$/.test(raw)) m += 0.45;
    else if (/[)\]”’"']$/.test(raw)) m += 0.2;
    if (brk === 2) m += 1.2;
    else if (brk === 1) m += 0.6;
    return m;
  }

  function wordDelayMs(wpm, raw, brk = 0) {
    return (60000 / Math.max(60, wpm)) * delayMultiplier(raw, brk);
  }

  // Stable key for a text (djb2 hash), same scheme as the web app.
  function hashKey(text) {
    let h = 5381;
    for (let i = 0; i < text.length; i++) {
      h = ((h << 5) + h + text.charCodeAt(i)) | 0;
    }
    return "rsvp:" + (h >>> 0).toString(36) + ":" + text.length;
  }

  function timeAgo(ts) {
    const mins = Math.round((Date.now() - ts) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.round(hours / 24);
    return days < 30 ? `${days}d ago` : new Date(ts).toLocaleDateString();
  }

  const FONTS = {
    sans: { label: "Sans (Inter)", stack: '"Inter", ui-sans-serif, system-ui, -apple-system, sans-serif' },
    serif: { label: "Serif (Lora)", stack: '"Lora", ui-serif, Georgia, serif' },
    mono: { label: "Mono (JetBrains)", stack: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace' },
  };

  const SAMPLE_TEXT =
    "Reading word by word at a fixed point lets your eyes stop hunting across the page. Your brain still has to decode each word, but it no longer has to plan saccades, fix on the next chunk, and re-focus. The red letter you see in the middle is the pivot, the place where your eye naturally lands inside a word. By aligning every word on that pivot, the entire string snaps into focus instantly. Try a comfortable speed first, then push it higher every few sessions.";

  const DEFAULTS = {
    wpm: 350,
    fontSize: 64,
    font: "sans",
    theme: "dark",
    readerHeight: 280,
    overlayMode: "dock",
    // docked panel geometry: { x, y, w, h, full } — null = default right-center
    overlayRect: null,
    // follow-along text pane visibility (app/desktop reader)
    contextPane: true,
  };

  globalThis.FRCore = {
    tokenize,
    orpIndex,
    delayMultiplier,
    wordDelayMs,
    hashKey,
    timeAgo,
    FONTS,
    SAMPLE_TEXT,
    DEFAULTS,
  };
})();
