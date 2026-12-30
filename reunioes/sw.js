// Guarda a página de Reuniões no aparelho para abrir e gravar sem internet. Só arquivos públicos: nada de reunião passa por aqui.
// O conjunto entra inteiro ou não entra, para nunca misturar arquivo novo com velho. A versão vem de tests/reunioes_versao.mjs.
const C = 'reunioes-60dfad8c4274', B = ['/reunioes/', '/reunioes/manifest.webmanifest', '/reunioes/icone-180.png', '/reunioes/icone-192.png', '/assets/css/reunioes.css', '/assets/js/vendor/supabase-js.umd.js', '/assets/js/reunioes-texto.js', '/assets/js/reunioes-local.js', '/reunioes/motor/ouvinte.js', '/assets/js/reunioes-audio.js', '/assets/js/reunioes-som.js', '/assets/js/reunioes-fotos.js', '/assets/js/reunioes-video.js', '/assets/js/reunioes-entrevista.js', '/assets/js/reunioes-pastas.js', '/assets/js/reunioes-conceitos.js', '/assets/js/reunioes-ideias.js', '/assets/js/reunioes-arquivos.js', '/assets/js/reunioes-trilha.js', '/assets/js/reunioes-entrevista-tela.js', '/assets/js/reunioes.js', '/assets/js/reunioes-pcm.js', '/assets/fonts/barlow-400.woff2', '/assets/fonts/barlow-600.woff2', '/assets/fonts/barlow-condensed-600.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(B.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('reunioes-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname === '/reunioes' ? '/reunioes/' : u.pathname; if (!B.includes(p)) return;
  e.respondWith(caches.open(C).then(c => c.match(p)).then(r => r || fetch(e.request)));
});
