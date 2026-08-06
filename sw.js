/* Flashread service worker — offline-first app shell. */
const CACHE = "flashread-202608061411";
const ASSETS = [
  "./",
  "./index.html",
  "./web.js",
  "./storage-local.js",
  "./app.css",
  "./manifest.webmanifest",
  "./shared/core.js",
  "./shared/reader-ui.js",
  "./shared/flashread.css",
  "./shared/fonts.css",
  "./fonts/inter-latin.woff2",
  "./fonts/lora-latin.woff2",
  "./fonts/jetbrains-mono-latin.woff2",
  "./vendor/file-import.mjs",
  "./vendor/pdf-extract.mjs",
  "./vendor/pdf.min.mjs",
  "./vendor/pdf.worker.min.mjs",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  // cache: "reload" bypasses the HTTP cache — otherwise a new SW version can
  // precache STALE copies and serve a version-skewed app forever
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // navigations (incl. share-target GETs with query params) → app shell
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(
      (hit) =>
        hit ??
        fetch(e.request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
    )
  );
});
