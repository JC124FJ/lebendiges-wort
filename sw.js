/* Lebendiges Wort – Offline-Helfer. App-Dateien: erst Netz, dann Speicher. Bibeldaten: erst Speicher, dann Netz. */
const SHELL = "lw-shell-4";
const DATA = "lw-data-1";
const SHELL_FILES = [
  "./", "index.html", "manifest.webmanifest",
  "data/meta.json", "data/themes.json", "data/study/index.json",
  "icons/icon-192.png", "icons/icon-512.png",
  "fonts/atkinson-hyperlegible-latin-400-normal.woff2", "fonts/atkinson-hyperlegible-latin-400-italic.woff2",
  "fonts/atkinson-hyperlegible-latin-700-normal.woff2", "fonts/literata-latin-400-normal.woff2",
  "fonts/literata-latin-400-italic.woff2", "fonts/literata-latin-600-normal.woff2"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== DATA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function fromNetThenCache(req, key) {
  return fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(key || req, copy)); }
    return res;
  }).catch(() => caches.match(key || req, { ignoreSearch: true }));
}
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (req.mode === "navigate" || path.endsWith("/index.html") || path.endsWith("/")) {
    e.respondWith(fromNetThenCache(req, new URL("index.html", self.registration.scope).href));
    return;
  }
  if (path.includes("/data/text/") || path.includes("/data/xref/")) {
    e.respondWith(caches.open(DATA).then(c => c.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok) c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  e.respondWith(fromNetThenCache(req));
});
