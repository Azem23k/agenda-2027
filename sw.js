// Permite abrir la app sin internet. Los archivos propios se piden primero a la red.
// Al publicar cambios, sube este número y el ?v= de index.html: así nunca se mezclan archivos de dos versiones.
const V = 8, CAJA = "agenda-v" + V;
const PROPIOS = ["./", ...["estilo.css", "app.js", "fechas.js", "finanzas.js", "config.js"].map(f => `${f}?v=${V}`), "manifest.webmanifest", "icono-180.png", "icono-192.png", "icono-512.png"];
const FIJOS = /^https:\/\/(www\.gstatic\.com\/firebasejs|fonts\.gstatic\.com|fonts\.googleapis\.com)\//;
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(PROPIOS.map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith("agenda-") && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const pedir = async (r, o) => { const x = await fetch(r, o); if (x.ok) { const c = await caches.open(CAJA); await c.put(r, x.clone()); } return x; };
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  if (r.url.startsWith(self.registration.scope))
    e.respondWith(pedir(r, { cache: "no-cache" }).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === "navigate" ? caches.match("./") : Response.error())));
  else if (FIJOS.test(r.url))
    e.respondWith(caches.match(r).then(x => x || pedir(r)));
});
