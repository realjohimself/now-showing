// Minimal service worker - its only job is to satisfy the browser's PWA
// installability requirement (add to home screen on mobile). It doesn't
// cache anything, since cast/watch data should always be fresh.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {
  // Intentionally a no-op passthrough; the browser handles the actual fetch.
});
