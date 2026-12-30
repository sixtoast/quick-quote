const CACHE_NAME = "quick-quote-shell-v5";
const APP_SHELL = [
  "./",
  "./index.html",\n  "./app.html",\n  "./src/styles/marketing.css",
  "./manifest.webmanifest",
  "./icons/quick-quote.svg",
  "./src/main.js",
  "./src/data/business-templates.js",
  "./src/core/state.js",
  "./src/core/storage.js",
  "./src/pricing/calculations.js",
  "./src/quotes/quote-format.js",
  "./src/quotes/quote-manager.js",
  "./src/customers/customer-manager.js",
  "./src/payments/payment-manager.js",
  "./src/finance/finance-manager.js",
  "./src/services/data-export.js",
  "./src/services/whatsapp.js",
  "./src/services/clipboard.js",
  "./src/services/pdf.js",
  "./src/services/pdf-download.js",
  "./src/ui/business-setup.js",
  "./src/ui/quote-items.js",
  "./src/ui/quote-preview.js",
  "./src/ui/quote-list.js",
  "./src/ui/customer-list.js",
  "./src/ui/dashboard.js",
  "./src/ui/dom.js",
  "./src/ui/navigation.js",
  "./src/styles/reset.css",
  "./src/styles/base.css",
  "./src/styles/theme.css"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("quick-quote-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const fallback = url.pathname.endsWith("/app.html") ? "./app.html" : "./index.html";\n        return (await cache.match(fallback)) || Response.error();
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request))
  );
});
