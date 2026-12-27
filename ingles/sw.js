// Guarda as telas para abrir sem internet. Só arquivos públicos: perguntas e respostas ficam na cópia do aparelho.
const C = 'ingles-1', B = ['/ingles/', '/assets/css/ingles.css', '/assets/css/ingles-nuvem.css', '/assets/js/ingles.js', '/assets/js/ingles-dia.js', '/assets/js/ingles-nuvem.js', '/assets/js/vendor/supabase-js.umd.js', '/ingles/icone-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(B)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('ingles-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname === '/ingles' ? '/ingles/' : u.pathname; if (!B.includes(p)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(p, k)); } return r; }).catch(() => caches.match(p)));
});
