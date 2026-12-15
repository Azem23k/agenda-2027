// Permite abrir la app sin internet. Los archivos propios se piden primero a la red.
const CAJA = "agenda-v6";
const PROPIOS = ["./", "estilo.css", "app.js", "fechas.js", "config.js", "manifest.webmanifest", "icono-180.png", "icono-192.png", "icono-512.png"];
const FIJOS = /^https:\/\/(www\.gstatic\.com\/firebasejs|fonts\.gstatic\.com|fonts\.googleapis\.com)\//;
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(PROPIOS))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith("agenda-") && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const pedir = async r => { const x = await fetch(r); if (x.ok) { const c = await caches.open(CAJA); await c.put(r, x.clone()); } return x; };
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  if (r.url.startsWith(self.registration.scope))
    e.respondWith(pedir(r).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === "navigate" ? caches.match("./") : Response.error())));
  else if (FIJOS.test(r.url))
    e.respondWith(caches.match(r).then(x => x || pedir(r)));
});
