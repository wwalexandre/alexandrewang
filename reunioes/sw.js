// Guarda a página de Reuniões no aparelho para abrir e gravar sem internet. Só arquivos públicos: nada de reunião passa por aqui.
// O conjunto entra inteiro ou não entra, para nunca misturar arquivo novo com velho. A versão vem de tests/reunioes_versao.mjs.
const C = 'reunioes-5a0148ffcef7', B = ['/reunioes/', '/reunioes/manifest.webmanifest', '/reunioes/icone-180.png', '/reunioes/icone-192.png', '/assets/css/reunioes.css', '/assets/js/vendor/supabase-js.umd.js', '/assets/js/reunioes-texto.js', '/assets/js/reunioes-local.js', '/reunioes/motor/ouvinte.js', '/assets/js/reunioes-audio.js', '/assets/js/reunioes-varias.js', '/assets/js/reunioes-opus.js', '/assets/js/reunioes-fila.js', '/assets/js/reunioes-som.js', '/assets/js/reunioes-fotos.js', '/assets/js/reunioes-video.js', '/assets/js/reunioes-entrevista.js', '/assets/js/reunioes-pastas.js', '/assets/js/reunioes-conceitos.js', '/assets/js/reunioes-ideias.js', '/assets/js/reunioes-arquivos.js', '/assets/js/reunioes-trilha.js', '/assets/js/reunioes-melhoria.js', '/assets/js/reunioes-grafico.js', '/assets/js/reunioes-documento.js', '/assets/js/reunioes-pdf.js', '/assets/js/reunioes-documento-tela.js', '/reunioes/pdf/barlow-400.ttf', '/reunioes/pdf/barlow-600.ttf', '/reunioes/pdf/barlow-condensed-600.ttf', '/assets/js/reunioes-entrevista-tela.js', '/assets/js/reunioes.js', '/assets/js/reunioes-pcm.js', '/assets/fonts/barlow-400.woff2', '/assets/fonts/barlow-600.woff2', '/assets/fonts/barlow-condensed-600.woff2'];
// Instalação resistente (02/01/2027): um arquivo que falha não derruba o modo offline inteiro.
// Tenta o conjunto; se falhar, guarda um por um com nova tentativa. A página e os scripts da gravação são o mínimo.
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C);
  try { await c.addAll(B.map(u => new Request(u, { cache: 'reload' }))); }
  catch (x) { for (const u of B) { for (let i = 0; i < 2; i++) { try { const r = await fetch(u, { cache: 'reload' }); if (r.ok) { await c.put(u, r); break; } } catch (y) { /* tenta de novo; o que faltar entra no primeiro uso com internet */ } } } }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('reunioes-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname === '/reunioes' || u.pathname === '/reunioes/index.html' ? '/reunioes/' : u.pathname;
  if (!B.includes(p)) { if (e.request.mode === 'navigate' && p.startsWith('/reunioes/')) e.respondWith(caches.open(C).then(c => c.match('/reunioes/')).then(r => r || fetch(e.request))); return; }
  e.respondWith((async () => { const c = await caches.open(C), g = await c.match(p); if (g) return g; const r = await fetch(e.request); if (r.ok) c.put(p, r.clone()); return r; })());
});
