const CACHE_NAME = "pwa-trader-v1";

const urlsToCache = [
  new URL("./index.html", self.location).href,
  new URL("./strategy.html", self.location).href,
  new URL("./checklist.html", self.location).href,
  new URL("./journal.html", self.location).href,
  new URL("./risk.html", self.location).href,
  new URL("./dashboard.html", self.location).href,
  new URL("./styles.css", self.location).href,
  new URL("./manifest.webmanifest", self.location).href,
  new URL("./sw.js", self.location).href,
  new URL("./js/main.js", self.location).href,
  new URL("./js/storage.js", self.location).href,
  new URL("./js/strategy.js", self.location).href,
  new URL("./js/checklist.js", self.location).href,
  new URL("./js/journal.js", self.location).href,
  new URL("./js/risk.js", self.location).href,
  new URL("./js/dashboard.js", self.location).href,
  new URL("./icons/icon-192.svg", self.location).href,
  new URL("./icons/icon-512.svg", self.location).href,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(urlsToCache);
      self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((k) => {
          if (k !== CACHE_NAME) return caches.delete(k);
          return Promise.resolve();
        })
      );
      self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  // Cache-first for same-origin GET requests.
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req);
      if (cached) return cached;
      const fresh = await fetch(req);
      // Best-effort cache.
      cache.put(req, fresh.clone()).catch(() => {});
      return fresh;
    })().catch(() => {
      // Offline fallback.
      return caches.match(new URL("./index.html", self.location).href);
    })
  );
});

