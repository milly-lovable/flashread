# Flashread — Web / Phone (PWA)

The Flashread RSVP reader as an installable web app: share text into it from any app on your phone. Static files, no server, no build step. Shared reader code synced from `../flashread-chrome` (`node sync-shared.mjs`).

## Install on your phone

**iPhone / iPad**
1. Open the hosted URL in Safari → Share → **Add to Home Screen**.
2. For "highlight anywhere → read": create a one-time **Shortcut**:
   - Shortcuts app → + → name it "Read in Flashread"
   - Add action **URL**: `https://<host>/?text=` then tap the variable chip and insert **Shortcut Input** (as Text)
   - Add action **Open URLs**
   - In the shortcut's ⓘ settings enable **Show in Share Sheet**, accept **Text**
   - Now: select text in any app → Share → Read in Flashread.

**Android**
1. Open the URL in Chrome → menu → **Install app** (Add to Home Screen).
2. The installed app registers as a **share target**: select text anywhere → Share → **Flashread** — it opens already reading.

## Entry points

- `?text=…&title=…` or `#text=…` — opens the reader immediately (also handled live via `hashchange` if the app is already open)
- `?url=…` — links can't be fetched client-side (CORS); the link is placed in the paste box with an explanatory toast
- Paste, clipboard button, PDF/EPUB/DOCX/HTML/TXT/MD files, bookmark JSON import — same as everywhere else
- Offline: the service worker caches the full app shell; saved passages read fine with no connection

## Hosting

Any static host works. For GitHub Pages: push this folder as a repo and enable Pages (the deployed copy includes a `.nojekyll`). After changing `../flashread-chrome`, run `node sync-shared.mjs`, bump `CACHE` in `sw.js`, commit, push.

## Testing

`../flashread-tests/web-e2e.mjs` — 80 assertions, run twice: Chromium (Android proxy) and WebKit with an iPhone viewport (iOS proxy). Covers PWA plumbing (manifest/share_target/icons/SW), share entries incl. hash + already-open hashchange, XSS attempts via shared text, corrupt/textless documents, malformed bookmarks, 60k-word inputs, emoji/RTL/CJK, offline shell + offline reading, and persistence.
