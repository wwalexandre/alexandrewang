// Guarda as telas para abrir sem internet, na academia. Só arquivos públicos: os dados ficam na cópia do aparelho.
const C = 'treinos-1', B = ['/treinos/', '/assets/css/londres.css', '/assets/css/leaflet.css', '/assets/css/links.css', '/assets/css/treinos.css', '/assets/js/vendor/leaflet.js', '/assets/js/links.js', '/assets/js/treinos.js', '/assets/js/vendor/supabase-js.umd.js', '/assets/fonts/barlow-400.woff2', '/assets/fonts/barlow-600.woff2', '/assets/fonts/barlow-700.woff2', '/assets/fonts/barlow-condensed-700.woff2', '/treinos/icone-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(B)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('treinos-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname === '/treinos' ? '/treinos/' : u.pathname; if (!B.includes(p)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(p, k)); } return r; }).catch(() => caches.match(p)));
});
