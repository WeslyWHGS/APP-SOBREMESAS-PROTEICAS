/* Guarda o app no aparelho. Com internet, sempre busca a versão nova primeiro. */
const CACHE = 'sobremesas-v3';
const BASE = ['./', 'index.html', 'app.css', 'app.js', 'dados.js', 'manifest.webmanifest', 'img/icone-192.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(resposta => {
    if (resposta.ok) { const copia = resposta.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
    return resposta;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(salva => salva || Response.error())));
});
