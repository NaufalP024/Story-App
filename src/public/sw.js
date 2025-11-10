const APP_CACHE = "story-app-cache-v10";
const DATA_CACHE = "story-data-cache-v10";

const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/favicon.png",
  "/favicon-192x192.png",
  "/favicon-512x512.png",
  "/styles/styles.css",
  "/scripts/pages/app.js",
  "/scripts/index.js",
];

self.addEventListener("install", (event) => {
  console.log("✅ Service Worker: Installed");
  event.waitUntil(
    caches.open(APP_CACHE).then(async (cache) => {
      const results = await Promise.allSettled(
        STATIC_ASSETS.map(async (asset) => {
          try {
            const res = await fetch(asset, { cache: "no-store" });
            if (res.ok) await cache.put(asset, res.clone());
          } catch (err) {
            console.warn("⚠️ Gagal cache:", asset, err);
          }
        })
      );
      console.log("📦 Cache selesai:", results.length, "file");
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  console.log("✅ Service Worker: Activated");
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== APP_CACHE && key !== DATA_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(APP_CACHE);
        try {
          const networkResponse = await fetch(request);
          cache.put("/index.html", networkResponse.clone());
          return networkResponse;
        } catch (error) {
          console.warn("⚠️ Offline, ambil cache index.html:", error);
          const cachedPage = await caches.match("/index.html");
          return (
            cachedPage ||
            new Response("<h1>Offline Mode</h1><p>Halaman tidak tersedia.</p>", {
              headers: { "Content-Type": "text/html" },
            })
          );
        }
      })()
    );
    return;
  }

  if (url.pathname.includes("/stories")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(DATA_CACHE);
        try {
          const networkResponse = await fetch(request);
          cache.put(request, networkResponse.clone());
          return networkResponse;
        } catch (err) {
          console.warn("⚠️ Offline ambil data story dari cache");
          const cached = await cache.match(request);
          return (
            cached ||
            new Response(JSON.stringify({ message: "Offline data" }), {
              headers: { "Content-Type": "application/json" },
            })
          );
        }
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;

      try {
        const networkResponse = await fetch(request);
        if (networkResponse.ok && request.method === "GET") {
          const cache = await caches.open(APP_CACHE);
          cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      } catch (error) {
        console.warn("⚠️ Gagal fetch:", request.url);

        if (request.destination === "document") {
          const fallback = await caches.match("/index.html");
          return (
            fallback ||
            new Response("<h1>Offline</h1><p>Tidak dapat memuat halaman.</p>", {
              headers: { "Content-Type": "text/html" },
            })
          );
        }

        if (request.destination === "script") {
          return new Response(
            "console.warn('Offline mode: script tidak tersedia');",
            { headers: { "Content-Type": "application/javascript" } }
          );
        }

        return new Response("", { status: 408 });
      }
    })()
  );
});

self.addEventListener("push", (event) => {
  console.log("📢 Push event diterima:", event);

  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = { title: "Notifikasi Baru", body: event.data.text() };
    }
  } else {
    data = {
      title: "Story App 📢",
      body: "Kamu baru saja menambahkan cerita!",
    };
  }

  const options = {
    body: data.body || "Ada cerita baru di Story App!",
    icon: "/favicon-192x192.png",
    badge: "/favicon-192x192.png",
    vibrate: [100, 50, 100],
    tag: "push-notif",
  };

  event.waitUntil(
    self.registration.showNotification(data.title || "Story App", options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(`${self.location.origin}/#/home`));
});
