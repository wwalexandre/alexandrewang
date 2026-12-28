// Meu Atlas: a roda das áreas é a entrada. Cada área abre uma página só dela, com o próximo passo, a meta em uma pasta e as notas guardadas por assunto.
// Arquivo público e sem nenhum dado: metas, títulos e projetos chegam do banco, só para o dono logado.
(function () {
  'use strict';
  const { s } = window.CentralCenas, reduz = () => matchMedia('(prefers-reduced-motion:reduce)').matches, limpo = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // k, nome, cor, a meta que mora aqui, a pasta do Atlas e o desenho (traço de 24 por 24)
  const AR = [
    ['car', 'Carreira', '#2458b8', 'bd', 0, 'M3 8h18v12H3zM9 8V5h6v3M3 13h18'],
    ['est', 'Estudos', '#b04e00', 'tec', 1, 'M2 9l10-5 10 5-10 5zM6 11.500v5c3 3 9 3 12 0v-5M22 9v6'],
    ['idi', 'Idiomas', '#0b706b', 'idi', -1, 'M3 4h13v10H9l-4 4v-4H3zM19 9h2v9h-1v3l-3-3h-5v-1'],
    ['pro', 'Projetos', '#8f2440', '', 3, 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10'],
    ['din', 'Dinheiro', '#7d6100', '', -1, 'M5 8h14l1 12H4zM8 8c0-6 8-6 8 0M12 11v6M10 12.500h3a1.300 1.300 0 010 3h-3'],
    ['gen', 'Pessoas', '#6a3fa0', '', 4, 'M8 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2 20c0-8 12-8 12 0M16 11a3 3 0 100-6M17 14c3 0 5 2 5 6'],
    ['vid', 'Vida', '#26734a', 'vid', 5, 'M12 21C5 16 2 12 2 8.500 2 3 9 2 12 7c3-5 10-4 10 1.500 0 3.500-3 7.500-10 12.500z']
  ];
  const ANO = ['ano', 'Meu ano', '#0e1828', '', 2, 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4'], TODAS = [...AR, ANO], IDI = /ingl|espan|idioma|cambridge|linguaskill/;
  const S = { k: '', pasta: '', busca: '', de: null };
  const acha = k => TODAS.find(a => a[0] === k);
  // A nota mora em uma área; as de língua saem de onde estiverem e vão para Idiomas
  const mora = (D, x) => (IDI.test(limpo(x[0] + ' ' + D.pastas[x[1]])) ? 'idi' : (TODAS.find(a => a[4] === x[2]) || ANO)[0]);
  function agrupa(D) {
    const o = {}; TODAS.forEach(a => { o[a[0]] = {}; });
    D.n.forEach((x, i) => { const p = D.pastas[x[1]].split('/').filter(Boolean), nm = (p[1] || p[0] || '').replace(/^\d\d /, ''), g = o[mora(D, x)]; (g[nm] = g[nm] || []).push(i); });
    return o;
  }
  const ic = (d, p) => s('svg', { viewBox: '0 0 24 24', class: 'ai', 'aria-hidden': 'true', ...p }, s('path', { d }));

  // A roda: sete fatias, uma por área. O arco de fora mostra o que já foi feito do plano, só onde existe meta.
  function roda(o, abre, chega) {
    const n = AR.length, P = (r, a) => (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1), passo = Math.PI * 2 / n, ini = -Math.PI / 2 - passo / 2;
    const anel = (r0, r1, a, b) => 'M' + P(r1, a) + 'A' + r1 + ' ' + r1 + ' 0 0 1 ' + P(r1, b) + 'L' + P(r0, b) + 'A' + r0 + ' ' + r0 + ' 0 0 0 ' + P(r0, a) + 'Z';
    const bot = (k, nome, rot, ...c) => { const g = s('g', { class: 'fat', id: 'rd' + k, role: 'button', tabindex: 0, 'aria-label': rot, 'data-u': 'Roda: ' + nome }, ...c), vai = e => { const r = g.getBoundingClientRect(); abre(k, r.x + r.width / 2, r.y + r.height / 2, e); }; g.addEventListener('click', vai); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vai(e); } }); return g; };
    const fat = AR.map((a, i) => {
      const x = ini + i * passo + 0.016, y = x + passo - 0.032, m = (x + y) / 2, [px, py] = P(127, m).split(' ').map(Number), pl = o.plano(a[3]), pc = pl.tot ? pl.fez / pl.tot : 0, arco = 2 * Math.PI * 189 * (y - x) / (2 * Math.PI);
      const g = bot(a[0], a[1], a[1] + (pl.tot ? ', ' + pl.fez + ' de ' + pl.tot + ' atividades feitas' : ''),
        s('path', { d: anel(68, 178, x, y), fill: a[2], class: 'fp' }), s('path', { d: a[5], class: 'fi', transform: 'translate(' + (px - 15) + ' ' + (py - 27) + ') scale(1.25)' }), s('text', { x: px, y: py + 22 }, a[1]),
        pl.tot > 0 && s('path', { d: 'M' + P(189, x) + 'A189 189 0 0 1 ' + P(189, y), class: 'fa' }), pl.tot > 0 && pc > 0 && s('path', { d: 'M' + P(189, x) + 'A189 189 0 0 1 ' + P(189, y), class: 'fa sim', 'stroke-dasharray': (arco * pc).toFixed(1) + ' 999' }));
      g.style.setProperty('--dx', (Math.cos(m) * 7).toFixed(1) + 'px'); g.style.setProperty('--dy', (Math.sin(m) * 7).toFixed(1) + 'px'); g.style.setProperty('--i', i); return g;
    });
    return s('svg', { viewBox: '-202 -202 404 404', class: 'roda' + (chega ? ' gira' : ''), role: 'group', 'aria-label': 'Áreas da vida' }, s('circle', { r: 183, class: 'luz' }), s('g', { class: 'fats' }, fat), bot('ano', 'Meu ano', 'Meu ano de 2027', s('circle', { r: 60, class: 'mi' }), s('text', { y: 8, class: 'mt27' }, '2027'), s('text', { y: 29, class: 'mts' }, 'Meu ano')));
  }
  const fagulhas = h => h('div.fag', { 'aria-hidden': 'true' }, Array.from({ length: 14 }, (_, i) => h('i', { style: 'left:' + (i * 37 + 9) % 100 + '%;animation-delay:-' + (i * 1.7 % 11).toFixed(1) + 's;--t:' + (9 + i % 5 * 2) + 's;--z:' + (3 + i % 3 * 2) + 'px' })));
  // Porcentagem em anel
  const anelP = (p, t) => { const c = 2 * Math.PI * 34, v = Math.max(0, Math.min(1, p)); return s('svg', { viewBox: '0 0 80 80', class: 'anp', role: 'img', 'aria-label': t }, s('circle', { cx: 40, cy: 40, r: 34 }), v > 0 && s('circle', { cx: 40, cy: 40, r: 34, class: 'sim', 'stroke-dasharray': (c * v).toFixed(1) + ' 999', transform: 'rotate(-90 40 40)' }), s('text', { x: 40, y: 47 }, Math.round(v * 100) + '%')); };

  function tela(o) {
    const { h, bt, D, hoje, br, url, desenha } = o, A = o.dados, G = agrupa(A), dif = d => Math.round((o.dt(d) - o.dt(hoje)) / 864e5), em = d => (dif(d) === 0 ? 'hoje' : dif(d) === 1 ? 'amanhã' : br(d));
    const T = o.todas(), daMeta = id => (id ? T.filter(x => o.metaId(x) === id && !x.livre) : []);
    const quadro = { ...o, plano: id => { const l = daMeta(id); return { tot: l.length, fez: l.filter(x => o.ok(x.id)).length }; } };
    const abre = (k, x, y) => { S.k = k; S.pasta = ''; S.busca = ''; S.de = x == null ? null : [x, y]; desenha(); S.de = null; scrollTo(0, 0); const t = document.getElementById('atT'); if (t) t.focus({ preventScroll: true }); if (o.mudou) o.mudou(); };
    const nota = (i, onde) => { const c = A.pastas[A.n[i][1]] + '/' + A.n[i][0]; return h('li', null, h('a', { href: url('v:' + c), target: '_blank', rel: 'noopener' }, A.n[i][0]), onde && h('small', null, onde)); };
    const projeto = p => h('li', null, h('b', null, p[0]), h('small', null, p[3]), p[4].length > 0 && h('span.row', null, p[4].slice(0, 2).map(x => h('a', { href: url(x[1]), target: '_blank', rel: 'noopener', 'aria-label': x[0] + ': ' + p[0] }, x[0]))));
    const conta = k => Object.values(G[k]).reduce((t, l) => t + l.length, 0);

    // ---------- Entrada ----------
    if (!S.k) {
      const r = h('div', { id: 'atR', 'aria-live': 'polite' }), i = h('input', { type: 'search', id: 'atB', placeholder: 'Procurar nota ou projeto', 'aria-label': 'Procurar nota ou projeto', value: S.busca, autocomplete: 'off' });
      const mostra = () => {
        const b = limpo(S.busca).split(/\s+/).filter(Boolean); if (!b.length) { r.replaceChildren(); return; }
        const ns = A.n.map((x, j) => j).filter(j => b.every(q => limpo(A.n[j][0] + ' ' + A.pastas[A.n[j][1]]).includes(q))), ps = o.projetos.filter(p => b.every(q => limpo(p[0] + ' ' + p[3]).includes(q)));
        r.replaceChildren(h('p', null, ns.length + ps.length ? (ns.length === 1 ? '1 nota' : ns.length + ' notas') + ' e ' + (ps.length === 1 ? '1 projeto' : ps.length + ' projetos') : 'Nada com esse nome. Tente uma palavra só.'), h('ul.anl', null, ps.slice(0, 5).map(projeto), ns.slice(0, 20).map(j => nota(j, acha(mora(A, A.n[j]))[1]))));
      };
      i.addEventListener('input', () => { S.busca = i.value; mostra(); }); mostra();
      const px = T.filter(x => x.d >= hoje && !o.fora(x.id) && !x.livre)[0], hr = new Date().getHours();
      return [h('section.entra', { style: o.ceu }, fagulhas(h), h('div.enT', null, h('h1', { id: 'atT', tabindex: -1 }, (hr < 5 ? 'Boa noite' : hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite') + ', Alexandre'),
        px ? [h('p', null, px.d === hoje ? 'Hoje, comece por aqui:' : 'O próximo passo é ' + em(px.d) + ':'), h('p.enP', null, px.tt), h('div.row', null, bt('Começar', () => o.abreT(px.id), '', { id: 'enC' }), bt('Ver o dia', () => o.vai('hoje'), 'q', { id: 'enH' }))] : [h('p', null, 'Nada marcado para agora.'), h('div.row', null, bt('Ver o dia', () => o.vai('hoje'), '', { id: 'enH' }))],
        h('p.enD', null, 'Ou toque em uma área. A faixa clara em volta enche com o que você faz.')), roda(quadro, abre, o.chega)),
      h('section.enB', null, h('h2', null, 'Procurar em tudo'), i, r, h('p.g', null, A.n.length + ' notas e ' + o.projetos.length + ' projetos, atualizados em ' + br(A.em) + '. O texto das notas abre no seu GitHub privado.'), h('label.enL', null, (() => { const c = h('input', { type: 'checkbox', id: 'enS', checked: o.entrada() }); c.addEventListener('change', () => o.entrada(c.checked)); return c; })(), h('span', null, 'Abrir a Central por esta roda, uma vez por dia')))];
    }

    // ---------- Página de uma área ----------
    const a = acha(S.k), g = D.metas.find(x => x.id === a[3]), l = daMeta(a[3]), prox = l.filter(x => x.d >= hoje && !o.fora(x.id)), seg = o.soma(hoje, -((o.dt(hoje).getDay() + 6) % 7)), sem = l.filter(x => x.d >= seg && x.d <= o.soma(seg, 6)), pz = g ? o.chegadas.filter(x => x.g === g.id && !x.tri && x.d >= hoje) : [];
    const abas = h('div.idx', { role: 'group', 'aria-label': 'Áreas' }, TODAS.map(x => h('button', { type: 'button', id: 'ix' + x[0], style: '--ac:' + x[2], 'aria-pressed': String(x[0] === S.k), click: () => abre(x[0]) }, ic(x[5]), h('span', null, x[1]))));
    const num = (v, t) => h('p', null, h('b', null, String(v)), ' ', t);
    const FR = { car: 'O trabalho e o que faz ele crescer.', est: 'Uma certificação por vez.', idi: 'Falar sem ler.', pro: 'O que está no ar, o que anda e o que parou.', din: 'Quanto custa cada meta e quanto falta por mês.', gen: 'Quem está com você em cada fase.', vid: 'O que sustenta todo o resto.', ano: 'O ano inteiro em uma tela.' };
    const cab = h('header.atz' + (S.de ? '.cresce' : ''), { style: S.de ? '--x:' + Math.round(S.de[0]) + 'px;--y:' + Math.round(S.de[1]) + 'px' : null }, h('div', null, bt('Voltar para a roda', () => abre(''), 'lk', { id: 'atv' }), h('h1', { id: 'atT', tabindex: -1 }, ic(a[5]), a[1]), h('p', null, g ? g.n + '.' : FR[S.k])),
      h('div.atn', null, g && sem.length > 0 && num(sem.filter(x => o.ok(x.id)).length + ' de ' + sem.length, 'atividades feitas nesta semana'), pz[0] && num(dif(pz[0].d) || 'Hoje', (dif(pz[0].d) ? (dif(pz[0].d) === 1 ? 'dia para: ' : 'dias para: ') : '') + pz[0].t), S.k === 'pro' && num(o.projetos.filter(p => p[2] === 'uso').length, 'em uso agora'), S.k === 'pro' && num(o.projetos.filter(p => p[2] === 'ar').length, 'no ar'), !['din', 'ano'].includes(S.k) && num(conta(S.k), 'notas guardadas')));
    const agora = prox[0] && h('section.ag1', null, h('h2', null, 'Agora, só isto'), o.tkt(prox[0], em(prox[0].d) + (prox[0].min ? ', ' + o.dura(prox[0].min) : '')));
    const pasta = m => { const li = daMeta(m.id), fz = li.filter(x => o.ok(x.id)).length, px = li.filter(x => x.d >= hoje && !o.fora(x.id)), v = o.val(m), tri = hoje < '2027' ? 0 : Math.floor(o.dt(hoje).getMonth() / 3);
      return h('article.pst', { style: '--ac:' + (AR.find(x => x[3] === m.id) || a)[2] }, h('div.pab', null, m.c || m.n), h('div.pco', null, h('div.pto', null, anelP(v / m.ate, 'Meta: ' + v + ' de ' + m.ate), h('div', null, h('h3', null, m.mt || m.n), h('p', null, v + ' de ' + m.ate + (m.u || '') + '. ' + (fz === 1 ? '1 atividade feita' : fz + ' atividades feitas') + ' de ' + li.length + ' no plano.'))),
        px.length > 0 && [h('h4', null, 'Próximos passos'), px.slice(S.k === 'ano' ? 0 : prox[0] === px[0] ? 1 : 0, S.k === 'ano' ? 2 : 4).map(x => o.tkt(x, em(x.d) + (x.min ? ', ' + o.dura(x.min) : '')))],
        h('p.ptr', null, h('b', null, 'Neste trimestre: '), (m.q || [])[tri]), h('p.ppq', null, h('b', null, 'Por quê: '), m.por), h('div.row', null, bt('Atualizar no Mural', () => o.vai('mural'), 'q', { 'aria-label': 'Atualizar no Mural: ' + m.n })))); };
    const nots = () => { const ps = Object.entries(G[S.k]).sort((x, y) => y[1].length - x[1].length); if (!ps.length) return null; if (!G[S.k][S.pasta]) S.pasta = '';
      return h('section', null, h('h2', null, 'Notas por assunto'), h('div.fds', null, ps.map(([n, q], i) => h('button.fd', { type: 'button', id: 'fd' + i, 'aria-expanded': String(S.pasta === n), 'data-u': 'Pasta do Atlas', click: () => { S.pasta = S.pasta === n ? '' : n; desenha(); } }, h('b', null, n), h('small', null, q.length === 1 ? '1 nota' : q.length + ' notas')))),
        S.pasta && h('div.fda', null, h('h3', null, S.pasta), h('ul.anl', null, G[S.k][S.pasta].slice().sort((x, y) => A.n[x][0].localeCompare(A.n[y][0], 'pt')).map(i => nota(i))))); };
    const futuro = ns => { const f = (D.futuro || []).filter(x => ns.includes(x[0])); return f.length > 0 && h('section', null, h('h2', null, 'Aonde isto leva'), h('div.fut', null, f.map(x => h('div', null, h('h3', null, x[0]), h('p', null, h('b', null, 'Em 5 anos: '), x[1]), h('p', null, h('b', null, 'O passo de agora: '), x[4]))))); };
    const PROJ = () => [['uso', 'Em uso'], ['ar', 'No ar'], ['parado', 'Parados']].map(([k, n]) => { const q = o.projetos.filter(p => p[2] === k); return q.length > 0 && h('section', null, h('h2', null, n + ' (' + q.length + ')'), h('ul.anl', null, q.map(projeto))); });
    // Projeto que também pertence a uma área traz a área no sétimo campo
    const daArea = () => { const q = o.projetos.filter(p => p[6] === S.k); return q.length > 0 && h('section', null, h('h2', null, 'Seus aplicativos'), h('ul.anl', null, q.map(projeto))); };
    const cart = () => { const q = o.cartoes().filter(c => c.col === 'fazendo' || c.col === 'semana').slice(0, 5); return q.length > 0 && h('section', null, h('h2', null, 'O que está andando'), h('ul.anl', null, q.map(c => h('li', null, h('b', null, c.t), h('small', null, c.col === 'fazendo' ? 'Fazendo' : 'A seguir')))), h('p', null, bt('Abrir o quadro', () => o.vai('quadro'), 'lk'))); };
    const corpo = { pro: () => [cart(), PROJ()], din: () => [o.cofres(), futuro(['Dinheiro'])], vid: () => [g && pasta(g), futuro(['Corpo', 'Mente', 'Relação e viagens'])], ano: () => [h('section', null, h('h2', null, 'Cada quadradinho é um dia'), o.quadros()), h('section', null, h('h2', null, 'As quatro metas'), h('div.psts', null, D.metas.map(pasta)))] }[S.k] || (() => [g && pasta(g), S.k === 'car' && futuro(['Carreira'])]);
    setTimeout(() => { const i = document.getElementById('ix' + S.k); if (i && i.parentNode.scrollWidth > i.parentNode.clientWidth) i.parentNode.scrollLeft = i.offsetLeft - 60; }, 0);
    return [h('div.at2', { style: '--ac:' + a[2] }, cab, h('div.atc', null, h('div.atm', null, S.k !== 'ano' && agora, daArea(), corpo(), nots()), abas))];
  }
  window.CentralAtlas = { tela, roda, agrupa, onde: () => (S.k ? acha(S.k)[1] : 'Roda'), abre: k => { S.k = k; S.pasta = ''; } };
})();
