/* FRStore for the desktop app — same interface as the extension's storage.js,
   backed by localStorage. Must load before shared/reader-ui.js. */
(() => {
  "use strict";
  const SETTINGS_KEY = "flashread:settings:v1";
  const HISTORY_KEY = "flashread:history:v1";
  const HISTORY_MAX = 50;

  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  };

  async function getSettings() {
    return { ...globalThis.FRCore.DEFAULTS, ...read(SETTINGS_KEY, {}) };
  }

  async function patchSettings(patch) {
    const next = { ...(await getSettings()), ...patch };
    write(SETTINGS_KEY, next);
    return next;
  }

  async function getHistory() {
    const list = read(HISTORY_KEY, []);
    return (Array.isArray(list) ? list : []).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async function setHistory(list) {
    write(HISTORY_KEY, list.slice(0, HISTORY_MAX));
  }

  async function upsertHistory(entry) {
    const list = (await getHistory()).filter((e) => e.key !== entry.key);
    list.unshift({ ...entry, updatedAt: Date.now() });
    await setHistory(list);
  }

  async function removeHistory(key) {
    await setHistory((await getHistory()).filter((e) => e.key !== key));
  }

  async function clearHistory() {
    await setHistory([]);
  }

  async function renameHistory(key, title) {
    await setHistory(
      (await getHistory()).map((e) =>
        e.key === key ? { ...e, title: title.trim() || null, updatedAt: Date.now() } : e
      )
    );
  }

  async function findHistory(key) {
    return (await getHistory()).find((e) => e.key === key) ?? null;
  }

  function onChange(fn) {
    const listener = (e) => {
      if (e.key === HISTORY_KEY || e.key === SETTINGS_KEY) fn(e);
    };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }

  function makeBookmark({ title, text, index, wpm }) {
    return {
      type: "flashread-bookmark",
      version: 1,
      title: title ?? null,
      text,
      index,
      wpm,
      savedAt: new Date().toISOString(),
    };
  }

  function parseBookmark(jsonText) {
    let data;
    try {
      data = JSON.parse(jsonText);
    } catch {
      throw new Error("Not a Flashread bookmark file.");
    }
    if (data?.type !== "flashread-bookmark" || typeof data.text !== "string") {
      throw new Error("Not a Flashread bookmark file.");
    }
    return {
      text: data.text,
      title: typeof data.title === "string" ? data.title : null,
      index: typeof data.index === "number" ? data.index : undefined,
      wpm: typeof data.wpm === "number" ? data.wpm : undefined,
    };
  }

  globalThis.FRStore = {
    getSettings,
    patchSettings,
    getHistory,
    upsertHistory,
    removeHistory,
    clearHistory,
    renameHistory,
    findHistory,
    onChange,
    makeBookmark,
    parseBookmark,
  };
})();
