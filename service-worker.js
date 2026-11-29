"use strict";

const CACHE_NAME = "gs-academy-v3";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./logo.png",
  "./icon-192.png"
];

// Install
self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      for (const file of APP_FILES) {
        try {
          await cache.add(file);
        } catch (error) {
          console.warn("Cache file skipped:", file, error);
        }
      }

      await self.skipWaiting();
    })()
  );
});

// Activate and clean old app caches
self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(
            key =>
              key.startsWith("gs-academy-") &&
              key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// Network first, cache fallback
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request);

        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);

          cache.put(request, response.clone()).catch(() => {});
        }

        return response;
      } catch (error) {
        const cached = await caches.match(request);

        if (cached) return cached;

        if (request.mode === "navigate") {
          const home = await caches.match("./index.html");

          if (home) return home;
        }

        return new Response(
          "Offline: यह पेज अभी उपलब्ध नहीं है। इंटरनेट चालू करके दोबारा कोशिश करें।",
          {
            status: 503,
            headers: {
              "Content-Type": "text/plain; charset=utf-8"
            }
          }
        );
      }
    })()
  );
});
