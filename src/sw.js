/* Mage Tower — offline app shell.
   The game is a single self-contained index.html (all art inlined), so caching the
   shell makes the whole experience work fully offline. The collector POST always goes
   to the network; runs made offline are queued in the app and synced when back online. */
// Installed devices pick up a new build only when this cache name changes. Keep the version in step with
// APP_VERSION; tools/build.py appends a fingerprint of the built files, so every build gets its own name.
const CACHE = "mtoc-luna-1.12";
const SHELL = [
  "./", "./index.html", "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-180.png"
];

self.addEventListener("install", e => {
  // {cache:"reload"} bypasses the HTTP cache. Without it addAll() can populate the NEW
  // cache with the OLD index.html straight from the browser cache, and because activate
  // then deletes the old cache the device is stuck on stale content permanently.
  // addAll() is all-or-nothing: one missing file and the install fails silently, leaving a device
  // with NO offline behaviour — on a build whose entire purpose is offline. Cache each entry on its
  // own so a missing icon costs an icon, not the shell. (2026-08-19)
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u =>
        c.add(new Request(u, { cache: "reload" }))
         .catch(err => { console.warn("[sw] shell entry not cached:", u, err); }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                               // never intercept the collector POST
  const url = new URL(req.url);
  if (url.pathname.indexOf("collect.php") > -1) return;           // collector always hits the network
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      // Cache ONLY successful same-origin responses. Cache-first plus a cached 404 or 500 means a
      // single server hiccup during an event burns itself onto the device permanently. The put() is
      // also a promise, so its rejection has to be caught there and not by the surrounding try.
      // (2026-08-19)
      if (res.ok && res.type === "basic") {
        const copy = res.clone();
        caches.open(CACHE)
          .then(c => c.put(req, copy))
          .catch(err => { console.warn("[sw] runtime cache put failed:", req.url, err); });
      }
      return res;
    }).catch(() => {
      // Offline fallback: only substitute the game shell for a navigation to the app itself.
      // Never serve index.html for sub-resources (images/scripts) or for the cross-device /r/ result page.
      if (req.mode === "navigate" && url.pathname.indexOf("/r/") === -1) return caches.match("./index.html");
      return Response.error();
    }))
  );
});
