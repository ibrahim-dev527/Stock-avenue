/* ============================================================
   STOCK AVENUE GHANA — SERVICE WORKER
   Kept deliberately minimal: its only job is to satisfy the
   browser's installability requirement (a registered service
   worker with a fetch handler) and lightly cache the core shell
   pages so the site opens a little faster on repeat visits.
   It does NOT cache product data — that always comes fresh from
   Supabase so prices, stock and photos are never stale.
   ============================================================ */
const CACHE_NAME = "stock-avenue-shell-v2";
const SHELL_FILES = [
  "/index.html",
  "/shop.html",
  "/collections.html",
  "/about.html",
  "/contact.html",
  "/manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Only ever handle plain page/asset GET requests for THIS site.
  // Everything else (Supabase API calls, image uploads, saves, logins,
  // Google Fonts, etc.) goes straight to the network untouched, so the
  // service worker can never interfere with or mask a real error.
  if(req.method !== "GET" || url.origin !== self.location.origin){
    return;
  }

  // Network-first for our own pages: always try live first, fall back
  // to the cached copy only if the visitor is offline.
  event.respondWith(
    fetch(req).catch(() =>
      caches.match(req).then((cached) =>
        cached || new Response("You appear to be offline.", { status: 503, headers: { "Content-Type": "text/plain" } })
      )
    )
  );
});
