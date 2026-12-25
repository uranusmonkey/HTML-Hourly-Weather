/* Keeps the forecast app openable with no connection.
   Network first, so new versions of the app still arrive right away; if the network is down, the last saved copy is used. */
const CACHE = "forecast-app-v1";
const BASE = new URL("./", self.location).href;
const BASE_PATH = new URL(BASE).pathname;

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.add(new Request(BASE, { cache: "reload" })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  const isApp = u.pathname === BASE_PATH || u.pathname + "/" === BASE_PATH || u.pathname === BASE_PATH + "index.html";
  if (!isApp) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(r);
      if (res && res.ok) cache.put(BASE, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(BASE);
      if (hit) return hit;
      throw err;
    }
  })());
});
