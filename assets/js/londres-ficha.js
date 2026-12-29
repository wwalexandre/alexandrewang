// Ficha de cada lugar em /londres: a foto tocada cresce e vira uma janela com o detalhe, como em Projetos no site (vitrine.js).
// Arquivo público: aqui não há lugar, data nem valor. O conteúdo vem do banco pela página que chama (londres.js).
// Conta de distância e estação também serve para lugar que chega depois, sem ninguém escrever nada.
(() => {
  'use strict';
  const E = window.LondresEstacoes || { LINHAS: [], L: [] }, rad = Math.PI / 180;
  const km = (a, b) => { const x = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  // Linha reta vira caminho de rua com 30% a mais, a 4,8 km por hora
  const pe = k => Math.max(1, Math.round(k * 1.3 / 4.8 * 60));
  const EST = E.L.map(x => ({ n: x[0], lat: x[1], lon: x[2], l: x[3].map(i => E.LINHAS[i]) }));
  const estacao = x => { if (!x || !x.lat || !EST.length) return null; let m = null, d = 1e9; for (const s of EST) { const k = km(x, s); if (k < d) { d = k; m = s; } } return d < 4 ? { ...m, k: d, min: pe(d) } : null; };
  const longe = m => m <= 15 ? 'Perto' : m <= 30 ? 'Distância média' : 'Longe';
  // De um lugar a outro: o trajeto lido na TfL quando existe, a pé quando é perto, ou uma estimativa pela estação mais próxima
  function trajeto(a, b, via) {
    if (!a || !b || !a.lat || !b.lat) return null;
    const k = km(a, b), w = pe(k), v = (via || {})[a.id + '>' + b.id], fim = (min, passos, est) => ({ km: k, min, passos, est, ape: passos.length === 1 && /^A pé/.test(passos[0]), nome: longe(min) });
    if (k > 60) return { km: k, min: 0, passos: ['É em outra cidade. Vá de trem.'], nome: 'Outra cidade', fora: true };
    if (w <= 20) return fim(w, ['A pé, cerca de ' + w + ' min']);
    if (v) return fim(v[0], v[1]);
    const s = estacao(a), t = estacao(b);
    if (!s || !t || s.n === t.n || !s.l.length || !t.l.length) return fim(w, ['A pé, cerca de ' + w + ' min. Veja no mapa se há ônibus'], true);
    const igual = s.l.find(l => t.l.includes(l)), min = s.min + t.min + (igual ? 5 : 10) + Math.round(km(s, t) * 2.4);
    if (min >= w) return fim(w, ['A pé, cerca de ' + w + ' min']);
    return fim(min, ['A pé até ' + s.n + ', ' + s.min + ' min', igual ? 'Linha ' + igual + ' até ' + t.n : 'Metrô até ' + t.n + ', com troca de linha', 'A pé, ' + t.min + ' min'], true);
  }
  const rota = (a, b) => 'https://www.google.com/maps/dir/?api=1&travelmode=transit' + (a ? '&origin=' + a.lat + ',' + a.lon : '') + '&destination=' + b.lat + ',' + b.lon;
  const DIAS = ['no domingo', 'na segunda', 'na terça', 'na quarta', 'na quinta', 'na sexta', 'no sábado'];
  const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
  const virg = n => (n < 10 ? n.toFixed(1) : String(Math.round(n))).replace('.', ',');

  // A: o que a página empresta (h, foto, preco, diaDe, noDia, todos, det, via, muda...)
  function cria(A) {
    const { h, bt, fora, foto, diaDe, br, sem } = A;
    let dlg = null, at = '', orig = null, mapa = null, fechando = false;
    const acha = id => A.todos().find(x => x.id === id), semana = d => { const [a, b, c] = d.split('-'); return new Date(+a, b - 1, +c).getDay(); };
    const fechado = (x, d) => { const f = (A.det(x) || {}).f; return !!(d && f && f.includes(semana(d))); };
    const vizinhos = x => { const d = diaDe(x); if (!d) return {}; const l = A.noDia(d), i = l.findIndex(y => y.id === x.id); return { d, a: l[i - 1], b: l[i + 1], i, n: l.length }; };
    // Uma linha para o roteiro: quanto falta desde o lugar anterior
    const linha = x => { const v = vizinhos(x), t = v.a && trajeto(v.a, x, A.via()); return t ? (t.fora ? t.passos[0] : (t.ape ? t.min + ' min a pé' : (t.est ? 'cerca de ' : '') + t.min + ' min de transporte') + ' desde ' + v.a.n) : ''; };
    const trecho = (tit, a, b, outro) => { const t = trajeto(a, b, A.via()); return t && h('li', null, h('div.fi-tj', null, h('span', null, tit), bt(outro.n, () => troca(outro.id), 'lk', { id: 'fv' + tit[0] })),
      h('p', null, h('b.fi-n.n' + (t.fora || t.min > 30 ? 3 : t.min > 15 ? 2 : 1), null, t.nome), t.fora ? '' : ' ' + (t.est && !t.ape ? 'Cerca de ' : '') + t.min + ' min, ' + virg(t.km * 1.3) + ' km'),
      t.passos.length > 1 ? h('ol', null, t.passos.map(p => h('li', null, p))) : h('p', null, t.passos[0] + '.'), h('p', null, fora(rota(a, b), 'Ver esta rota no Google Maps'))); };
    function conteudo(x) {
      const d = A.det(x) || {}, v = vizinhos(x), s = estacao(x), pr = A.preco(x), RO = A.ro(), f = v.d && fechado(x, v.d), mapaM = A.noMaps(x);
      const linhaD = (k, ...c) => c.some(Boolean) && h('div', null, h('dt', null, k), h('dd', null, c));
      const perto = !v.d && x.lat ? A.todos().filter(y => y.id !== x.id && y.lat && diaDe(y) && !fechado(x, diaDe(y))).map(y => ({ y, k: km(x, y) })).sort((a, b) => a.k - b.k)[0] : null;
      const grana = d.q && (/^Grátis/.test(d.q) && pr === 'Grátis' || pr === 'Preço a confirmar') ? d.q : [h('b', null, pr), d.q ? '. ' + d.q : ''];
      const b = A.bal(x), fc = b.f || d.s || x.u;
      const junto = x.lat ? A.todos().filter(y => y.id !== x.id && y.lat && km(x, y) < 1.6).sort((a, c) => km(x, a) - km(x, c)).slice(0, 3) : [];
      return h('div.fi-c', null, h('p.fi-r', null, A.regiao(x)), h('h2', { id: 'fiT', tabindex: '-1' }, x.n), h('p.fi-x', null, x.x),
        h('section.fi-b', null, h('h3', null, 'Vale a pena?'),
          b.w && h('p', null, h('b', null, 'Por que ir. '), b.w),
          b.v || b.c ? h('div.fi-pc', null, b.v && h('div.pro', null, h('h4', null, 'A favor'), h('p', null, b.v)), b.c && h('div.con', null, h('h4', null, 'Contra'), h('p', null, b.c), fc && h('p', null, fora(fc, 'De onde veio')))) : h('p.g', null, 'Ainda sem vantagem e desvantagem pesquisadas.'),
          b.p && h('p', null, h('b', null, 'Combina com: '), b.p),
          junto.length > 0 && h('p', null, h('b', null, 'Fica perto de: '), junto.map((y, i) => [i ? ', ' : '', bt(y.n, () => troca(y.id), 'lk', { id: 'fj' + i }), ' (' + pe(km(x, y)) + ' min a pé)'])),
          mapaM && h('p', null, fora(mapaM, 'Ver nota e avaliações no Google Maps'))),
        f && h('p.aviso', null, 'Fecha ' + DIAS[semana(v.d)] + ', e está marcado para ' + br(v.d) + '. Escolha outro dia.'),
        h('dl.fi-d', null,
          v.d && linhaD('Seu dia', br(v.d) + ', ' + sem(v.d) + (v.n > 1 ? '. É o ' + (v.i + 1) + 'º de ' + v.n + ' lugares' : '')),
          linhaD('Preço', grana), x.t && !/preço a confirmar/i.test(x.t) && linhaD('Atenção', x.t),
          linhaD('Horário', d.h), linhaD('Tempo lá', d.t), linhaD('Endereço', d.e, d.e && mapaM ? [d.e ? ' ' : '', fora(mapaM, 'Abrir no mapa')] : mapaM && fora(mapaM, 'Abrir no mapa'))),
        h('section', null, h('h3', null, 'Como chegar'),
          s && h('p', null, h('b', null, s.l.length ? 'Metrô ' + s.n : s.n), ', ' + s.min + ' min a pé.', s.l.length ? (s.l.length > 1 ? ' Linhas ' : ' Linha ') + lista(s.l) + '.' : ''),
          d.c && h('p', null, d.c), x.lat && h('p', null, h('a.b', { href: rota(null, x), target: '_blank', rel: 'noopener' }, 'Rota de onde eu estou')),
          v.d && !v.a && v.n > 1 && h('p.g', null, 'É o primeiro do dia: a distância depende do hotel.'),
          (v.a || v.b) && h('ul.fi-t', null, v.a && trecho('Antes', v.a, x, v.a), v.b && trecho('Depois', x, v.b, v.b)),
          perto && h('p', null, 'Ainda sem dia. O mais perto no roteiro é ', bt(perto.y.n, () => troca(perto.y.id), 'lk', { id: 'fvP' }), ', dia ' + br(diaDe(perto.y)) + ', a ' + (() => { const t = trajeto(perto.y, x, A.via()); return t.min + ' min' + (t.ape ? ' a pé' : ' de transporte'); })() + '.', !RO && km(perto.y, x) < 3 && [' ', bt('Pôr neste dia', () => A.muda(x, { d: diaDe(perto.y) }), 'q', { id: 'fpD' })])),
        x.lat && [h('div.fi-m', { id: 'fiM', role: 'region', 'aria-label': 'Mapa de ' + x.n }), h('p.fi-s.g', null, 'O mapa precisa de internet.')],
        d.k && d.k.length > 0 && h('section', null, h('h3', null, 'Dicas'), h('ul.fi-k', null, d.k.map(t => h('li', null, t)))),
        (d.s || x.u) && h('p.lkz', null, d.s && fora(d.s, /instagram/.test(d.s) ? 'Instagram do lugar' : 'Site do lugar'), x.u && x.u !== d.s && fora(x.u, /instagram/.test(x.u) ? 'Ver o post' : /tiktok/.test(x.u) ? 'Ver no TikTok' : /youtube/.test(x.u) ? 'Ver o vídeo' : 'Mais informações')),
        !RO && h('div.fi-a', null, h('p', null, h('label', { for: 'fiD' }, 'Dia da visita'), h('select', { id: 'fiD', change: e => A.muda(x, { d: e.target.value }) }, h('option', { value: '', selected: !v.d }, 'Sem dia'), A.dias().map(q => h('option', { value: q, selected: v.d === q }, br(q) + ', ' + sem(q) + (fechado(x, q) ? ' (fecha)' : ''))))),
          h('label.fi-f', null, h('input', { type: 'checkbox', id: 'fiF', checked: A.foi(x), change: () => A.muda(x, { ok: !A.foi(x) }) }), 'Já fomos'), x.novo && bt('Tirar da lista', () => { fecha(); A.muda(x, { fora: true }); }, 'lk', { id: 'fiX' })),
        h('p.g.fi-o', null, (d.h || d.q ? 'Horário e preço lidos em ' + br(d.m || A.em()) + '. Confira no site antes de ir. ' : '') + 'Tempo lá e distâncias são estimativas.' + (A.temFoto(x) ? ' Autor da foto no fim da página Lugares.' : '')));
    }
    function pinta(x, foco) {
      const y = dlg.scrollTop, ft = foto(x.id, 'Foto: ' + x.n, 'fi-i') || h('span.sf', { 'aria-hidden': 'true' }, x.n[0]);
      if (mapa) { mapa.remove(); mapa = null; }
      dlg.replaceChildren(h('button.fi-z', { type: 'button', id: 'fiZ', 'aria-label': 'Fechar', click: fecha }, '×'), h('div.fi-g', null, ft), conteudo(x));
      dlg.setAttribute('aria-labelledby', 'fiT'); dlg.scrollTop = foco ? 0 : y; ponto(x);
    }
    function ponto(x) {
      const cx = document.getElementById('fiM'); if (!cx) return;
      A.leaflet().then(() => {
        if (!cx.isConnected || mapa) return; const G = window.L, v = vizinhos(x), l = [v.a, x, v.b].filter(y => y && y.lat && km(x, y) < 30);
        mapa = G.map(cx, { scrollWheelZoom: false, zoomControl: true }); A.fundo(mapa, cx);
        l.forEach(y => { const eu = y.id === x.id, m = G.marker([y.lat, y.lon], { icon: G.divIcon({ html: h('span.pin' + (eu ? '.eu' : ''), null, foto(y.id, '') || h('b', null, y.n[0])), className: 'pino', iconSize: [40, 40], iconAnchor: [20, 20] }), title: y.n, alt: y.n, zIndexOffset: eu ? 900 : 0 }); if (!eu) m.on('click', () => troca(y.id)); m.addTo(mapa); });
        if (l.length > 1) mapa.fitBounds(G.latLngBounds(l.map(y => [y.lat, y.lon])).pad(.25), { maxZoom: 16, animate: false }); else mapa.setView([x.lat, x.lon], 15);
      }).catch(() => cx.classList.add('semrede'));
    }
    const troca = id => { const x = acha(id); if (!x) return; at = id; orig = null; const f = () => { pinta(x, true); document.getElementById('fiT').focus({ preventScroll: true }); }; f(); if (!A.calmo()) dlg.querySelector('.fi-c').animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); };
    const de = (r, p) => ({ transformOrigin: '0 0', transform: 'translate(' + (r.left - p.left) + 'px,' + (r.top - p.top) + 'px) scale(' + r.width / p.width + ',' + r.height / p.height + ')' });
    function abre(id, origem) {
      const x = acha(id); if (!x) return;
      if (!dlg) { dlg = h('dialog.fi'); dlg.addEventListener('click', e => { if (e.target === dlg) fecha(); }); dlg.addEventListener('cancel', e => { e.preventDefault(); fecha(); }); dlg.addEventListener('close', () => { if (dlg.open) return; if (mapa) { mapa.remove(); mapa = null; } dlg.replaceChildren(); document.documentElement.classList.remove('fi-on'); at = ''; const b = orig && document.getElementById(orig); if (b) b.focus({ preventScroll: true }); }); document.body.append(dlg); }
      at = id; fechando = false; dlg.classList.remove('indo'); orig = origem && origem.id; const im = origem && (origem.querySelector('img,.sf') || origem), r = im && im.getBoundingClientRect();
      pinta(x, true); dlg.showModal(); document.documentElement.classList.add('fi-on'); dlg.scrollTop = 0; if (mapa) mapa.invalidateSize(); document.getElementById('fiZ').focus({ preventScroll: true });
      if (A.calmo() || !r || !r.width) return;
      const g = dlg.querySelector('.fi-g'), c = dlg.querySelector('.fi-c'), i = g.querySelector('img'), solta = () => dlg.classList.remove('vindo'), move = () => { dlg.classList.add('vindo'); g.animate([de(r, g.getBoundingClientRect()), { transformOrigin: '0 0', transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.then(solta, solta); c.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: 60, fill: 'backwards', easing: 'ease-out' }); };
      if (i && !i.complete) i.decode().then(move, move); else move();
    }
    // Ao fechar, a foto volta para o cartão de onde saiu
    function fecha() {
      if (!dlg || !dlg.open || fechando) return; const o = orig && document.getElementById(orig), im = o && (o.querySelector('img,.sf') || o), r = im && im.getBoundingClientRect(), g = dlg.querySelector('.fi-g'), p = g.getBoundingClientRect();
      if (A.calmo() || !r || !r.width || r.bottom < 0 || r.top > innerHeight || p.bottom < 0) { dlg.close(); return; }
      fechando = true; dlg.classList.add('indo'); dlg.querySelector('.fi-c').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      const fim = () => { dlg.classList.remove('indo'); fechando = false; if (dlg.open) dlg.close(); }; g.animate([{ transformOrigin: '0 0', transform: 'none' }, de(r, p)], { duration: 280, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.then(fim, fim);
    }
    // No cartão, ao passar o mouse: a estação mais perto, por estimativa
    const metro = x => { const s = estacao(x); return s && s.min <= 30 ? 'Metrô ' + s.n + ', cerca de ' + s.min + ' min a pé' : ''; };
    return { abre, fecha, linha, metro, fechado, aberta: () => !!(dlg && dlg.open), refaz() { if (!dlg || !dlg.open || fechando) return; const x = acha(at); if (x) pinta(x); else dlg.close(); } };
  }
  window.LondresFicha = { cria, trajeto, estacao, km };
})();
