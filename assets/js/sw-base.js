// Guarda as telas de um site para abrir sem internet. Usado pelo sw.js de cada pasta.
// Só arquivos públicos: os dados pessoais ficam na cópia do aparelho, nunca aqui.
// Busca sempre a versão nova; sem internet, ou se ela demorar mais de 4 segundos, usa a guardada.
/* global self, caches, clients */
self.guardaTelas = (nome, lista, extra) => {
  const raiz = nome.split('-')[0] + '-', B = new Set(lista), casa = lista[0], daCopia = new Set();
  const chave = p => (p === casa.slice(0, -1) || p === casa + 'index.html' ? casa : !B.has(p) && B.has(p + '.html') ? p + '.html' : p);
  const vale = p => B.has(p) || (extra && p.startsWith(extra));
  self.addEventListener('install', e => e.waitUntil(caches.open(nome).then(c => c.addAll(lista.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
  self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith(raiz) && k !== nome).map(k => caches.delete(k)))).then(() => self.clients.claim())));
  self.addEventListener('fetch', e => {
    const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
    const p = chave(u.pathname); if (!vale(p)) return;
    e.respondWith((async () => {
      const c = await caches.open(nome), guardada = () => c.match(p);
      // Página que abriu da cópia usa os arquivos da cópia, para não misturar duas versões
      if (e.clientId && daCopia.has(e.clientId)) { const g = await guardada(); if (g) return g; }
      const rede = fetch(e.request).then(r => { if (r.ok && !r.redirected && r.status === 200) c.put(p, r.clone()); return r; });
      rede.catch(() => { /* tratado abaixo */ });
      let r = null;
      try { r = await Promise.race([rede, new Promise(ok => setTimeout(ok, 4000, null))]); } catch (x) { /* sem internet */ }
      if (r) return r;
      const g = await guardada();
      if (g) { if (e.request.mode === 'navigate' && e.resultingClientId) daCopia.add(e.resultingClientId); return g; }
      return rede;
    })());
  });
  // A página do dono pede para guardar as fotos, uma por vez
  self.addEventListener('message', e => {
    const l = extra && e.data && Array.isArray(e.data.fotos) ? e.data.fotos.filter(p => typeof p === 'string' && p.startsWith(extra)) : [];
    if (l.length) e.waitUntil((async () => { const c = await caches.open(nome); for (const p of l) if (!(await c.match(p))) try { await c.add(p); } catch (x) { return; } })());
  });
};
