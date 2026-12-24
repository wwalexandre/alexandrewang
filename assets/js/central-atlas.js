// Meu Atlas: cada área da vida é uma pedra bruta dentro do portal (central-pedras.js). Cada nota é uma centelha em volta.
// A pedra cresce com o número de notas.
// Arquivo público e sem nenhum dado: títulos e ligações chegam de central_docs, só para o admin logado.
(function () {
  'use strict';
  const { s } = window.CentralCenas, reduz = () => matchMedia('(prefers-reduced-motion:reduce)').matches, G = (p, ...c) => s('g', p, ...c);
  const TAU = Math.PI * 2, semAcento = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // Na ordem das áreas: carreira, estudos, metas, projetos, pessoas e vida
  const PEDRAS = ['roxa', 'amarela', 'verde', 'vermelha', 'laranja', 'azul'], COR = [['#a92bff', '#eccbff'], ['#ffc21c', '#fff0b8'], ['#23e070', '#c2ffd9'], ['#ff2d33', '#ffc4c0'], ['#ff7a26', '#ffd6b8'], ['#2f86ff', '#c8e2ff']];
  const LARGO = { w: 1200, h: 704, k: 7.4, j: [32, 6.6], fu: 118, anel: [600, 352, 334], lado: [-52, 452, 226, 1262, 236, 214], c: [[600, 322], [424, 176], [664, 548], [842, 410], [420, 474], [776, 168]], nome: 27, nota: 8.2 };
  const ALTO = { w: 400, h: 704, k: 4.5, j: [27, 4.4], fu: 80, anel: [200, 352, 338], lado: null, c: [[178, 330], [90, 144], [236, 588], [318, 424], [88, 494], [310, 130]], nome: 22, nota: 7.2 };
  let area = -1, nota = -1, busca = '', cam = null, anima = 0, tudo = false, F = null, FD = null, FL = null;

  // Posições: a nota mais citada fica no meio da constelação, as outras abrem em espiral
  function forma(D, L) {
    if (F && FD === D && FL === L) return F;
    const n = D.n.length, viz = Array.from({ length: n }, () => []);
    D.l.forEach((l, a) => { if (l) l.forEach(b => { viz[a].push(b); viz[b].push(a); }); });
    const pos = [], ordem = D.areas.map((_, a) => D.n.map((x, i) => i).filter(i => D.n[i][2] === a).sort((p, q) => viz[q].length - viz[p].length || p - q));
    const gema = ordem.map(l => L.j[0] + L.j[1] * Math.sqrt(l.length)), dist = (a, j) => Math.sqrt(gema[a] * gema[a] * 1.02 + L.k * L.k * (j + 0.4)), raio = ordem.map((l, a) => dist(a, l.length));
    ordem.forEach((l, a) => l.forEach((i, j) => {
      const t = j * 2.39996 + a * 1.1, r = dist(a, j) * (0.97 + 0.09 * Math.sin(i * 7.3));
      pos[i] = [L.c[a][0] + Math.cos(t) * r * 1.06, L.c[a][1] + Math.sin(t) * r * 0.94];
    }));
    // O desenho da constelação: a menor linha que une as notas mais citadas da área
    const fig = ordem.map(l => { const top = l.slice(0, 9), dentro = [top[0]], o = []; while (dentro.length < top.length) { let m = null; for (const a of dentro) for (const b of top) if (!dentro.includes(b)) { const d = Math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]); if (!m || d < m[0]) m = [d, a, b]; } dentro.push(m[2]); o.push([m[1], m[2]]); } return o; });
    FD = D; FL = L; F = { viz, pos, ordem, raio, gema, fig }; return F;
  }
  const tam = (f, i, L) => (L === ALTO ? 0.9 : 1.2) + Math.min(L === ALTO ? 1.5 : 2.4, Math.sqrt(f.viz[i].length) * (L === ALTO ? 0.36 : 0.56));

  function tela(o) {
    const { h, url } = o, D = o.dados, L = matchMedia('(max-width:760px)').matches ? ALTO : LARGO, f = forma(D, L);
    if (nota >= D.n.length) nota = -1;
    const caminho = i => D.pastas[D.n[i][1]] + '/' + D.n[i][0];
    const alvo = () => { if (area < 0) return [0, 0, L.w, L.h]; const z = L === ALTO ? 0.5 : 0.56, w = L.w * z, hh = L.h * z, [x, y] = L.c[area]; return [Math.max(-20, Math.min(L.w - w + 20, x - w / 2)), Math.max(-20, Math.min(L.h - hh + 20, y - hh / 2)), w, hh]; };
    if (!cam || cam.L !== L) cam = { L, v: alvo() };
    const linhas = G({ class: 'ligs' }), rotulos = G({ class: 'rots', 'aria-hidden': 'true' }), estrelas = [];
    const consts = D.areas.map((a, k) => {
      const [x, y] = L.c[k], g = G({ class: 'const', id: 'at' + k, role: 'button', tabindex: 0, 'aria-label': a[0] + ', ' + f.ordem[k].length + ' notas', style: '--i:' + k },
        s('circle', { cx: x, cy: y, r: f.raio[k] + 12, class: 'alvo' }),
        s('circle', { cx: x, cy: y, r: f.gema[k], fill: 'url(#jh' + k + ')', class: 'halo' }),
        f.fig[k].map(([p, q]) => s('line', { x1: f.pos[p][0], y1: f.pos[p][1], x2: f.pos[q][0], y2: f.pos[q][1], class: 'fig', pathLength: 1 })),
        f.ordem[k].map((i, j) => (estrelas[i] = s('circle', { cx: f.pos[i][0].toFixed(1), cy: f.pos[i][1].toFixed(1), r: tam(f, i, L).toFixed(2), fill: COR[k][1], class: 'est' + (j < 9 ? ' forte' : '') + (j < 2 ? ' pisca' : '') }))));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolhe(k, -1, true); } });
      return g;
    });
    const nomes = G({ class: 'nomes', 'aria-hidden': 'true' }, D.areas.map((a, k) => { const t = a[0].split(' e '); return s('text', { x: L.c[k][0], y: L.c[k][1] + f.raio[k] + (L === ALTO ? 19 : 24), 'font-size': L.nome }, L === ALTO && t[1] ? t[0] : a[0]); }));
    const svg = s('svg', { viewBox: cam.v.join(' '), class: 'ceu', role: 'group', 'aria-label': 'Mapa das notas. Escolha uma área.' }, s('defs', {}, COR.map((c, k) => s('radialGradient', { id: 'jh' + k }, s('stop', { offset: 0, 'stop-color': c[1] }), s('stop', { offset: 0.5, 'stop-color': c[0], 'stop-opacity': 0.8 }), s('stop', { offset: 1, 'stop-color': c[0], 'stop-opacity': 0 })))), linhas, consts, rotulos, nomes);
    const painel = h('div', { id: 'atP' }), volta = h('button.atv', { type: 'button', id: 'atv', click: () => escolhe(-1, -1, true) }, 'Ver tudo');
    const caixa = h('section.atlas', null, h('div.att', null, h('h1', null, 'Meu Atlas'), h('p', null, 'Seis pedras, uma por área. Cada uma cresce com o que você registra: ' + D.n.length + ' notas até agora.')), svg, volta);

    let sobre = -1; consts.forEach((g, k) => { g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') sobre = k; }); g.addEventListener('pointerleave', () => { sobre = -1; }); });
    let liga = null;
    // Depois da primeira pintura, para a tela abrir na hora
    setTimeout(() => { if (!caixa.isConnected) return; liga = window.CentralPedras.liga(caixa, svg, { pedras: PEDRAS, c: L.c, gema: f.gema, raio: f.raio, anel: L.anel, lado: L.lado, fumo: L.fu, foco: () => L.c.map((_, k) => (area < 0 ? (sobre < 0 ? 0.9 : sobre === k ? 1.35 : 0.6) : area === k ? 1.05 : 0.3)) }); caixa.classList.toggle('semfumo', !liga); if (liga) liga(); }, 30);

    function voa(suave) {
      cancelAnimationFrame(anima); const de = cam.v.slice(), ate = alvo();
      if (!suave || reduz()) { cam.v = ate; svg.setAttribute('viewBox', ate.join(' ')); if (liga) liga(); return; }
      const t0 = performance.now(), dur = 820, passo = t => { const p = Math.min(1, (t - t0) / dur), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, arco = area >= 0 && de[2] < L.w * 0.9 ? Math.sin(p * Math.PI) * 0.16 : 0; const v = de.map((x, i) => x + (ate[i] - x) * e); cam.v = [v[0] - v[2] * arco / 2, v[1] - v[3] * arco / 2, v[2] * (1 + arco), v[3] * (1 + arco)]; svg.setAttribute('viewBox', cam.v.join(' ')); if (p < 1 && svg.isConnected) anima = requestAnimationFrame(passo); else cam.v = ate; };
      anima = requestAnimationFrame(passo);
    }
    // Nomes das notas sem um cobrir o outro: tenta quatro lados e desiste se não couber
    function escreve() {
      rotulos.replaceChildren(); if (area < 0) return;
      const [vx, vy, vw, vh] = alvo(), fs = L.nota, cx = [], lista = nota >= 0 ? [nota, ...f.viz[nota]] : f.ordem[area];
      for (const i of lista) {
        if (rotulos.childElementCount >= (nota >= 0 ? 12 : L === ALTO ? 9 : 14)) break;
        const t = D.n[i][0].length > 28 ? D.n[i][0].slice(0, 26).replace(/[\s(,-]+$/, '') + '\u2026' : D.n[i][0], w = t.length * fs * 0.52, [x, y] = f.pos[i], r = tam(f, i, L) + 2.5;
        const [px, py] = L.c[D.n[i][2]], pg = f.gema[D.n[i][2]] * 0.86, dd = [x + r, y + fs * 0.35, 'start', x + r], es = [x - r, y + fs * 0.35, 'end', x - r - w];
        const op = [...(x >= px ? [dd, es] : [es, dd]), [x, y - r - 1, 'middle', x - w / 2], [x, y + r + fs, 'middle', x - w / 2]]
          .find(q => { const b = [q[3], q[1] - fs, q[3] + w, q[1] + fs * 0.3]; if (b[0] < vx + 5 || b[2] > vx + vw - 5 || b[1] < vy + vh * 0.13 || b[3] > vy + vh - 5 || Math.hypot(Math.max(b[0], Math.min(px, b[2])) - px, Math.max(b[1], Math.min(py, b[3])) - py) < pg) return false; if (cx.some(c => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1])) return false; cx.push(b); return true; });
        if (op) rotulos.append(s('text', { x: op[0], y: op[1], 'text-anchor': op[2], 'font-size': fs, class: i === nota ? 'eu' : '' }, t));
      }
    }
    function pinta() {
      caixa.classList.toggle('perto', area >= 0); caixa.classList.toggle('comnota', nota >= 0); volta.hidden = area < 0;
      consts.forEach((g, k) => { g.classList.toggle('sel', k === area); g.setAttribute('aria-pressed', String(k === area)); });
      estrelas.forEach((e, i) => { e.classList.toggle('eu', i === nota); e.classList.toggle('viz', nota >= 0 && f.viz[nota].includes(i)); });
      linhas.replaceChildren(...(nota < 0 ? [] : f.viz[nota].map(b => { const [x, y] = f.pos[nota], [p, q] = f.pos[b]; return s('path', { d: 'M' + x + ' ' + y + 'Q' + ((x + p) / 2 + (q - y) * 0.16) + ' ' + ((y + q) / 2 - (p - x) * 0.16) + ' ' + p + ' ' + q, pathLength: 1 }); })));
      caixa.style.setProperty('--jo', area < 0 ? '#f28c28' : COR[area][0]); escreve(); painel.replaceChildren(...conteudo());
    }
    function escolhe(a, n, foco) {
      if (a !== area) tudo = false;
      area = a; nota = n; busca = ''; pinta(); voa(true); if (o.mudou) o.mudou();
      if (foco) { const t = painel.querySelector('h2'); if (t && a >= 0) { t.tabIndex = -1; t.focus({ preventScroll: true }); } else if (a < 0) consts[0].focus({ preventScroll: true }); }
    }
    // Toque: na vista geral escolhe a área; de perto, a estrela mais próxima do dedo
    svg.addEventListener('click', e => {
      const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse());
      const perto = L.c.map(([x, y], k) => [Math.hypot(x - q.x, y - q.y) - f.raio[k], k]).sort((a, b) => a[0] - b[0])[0];
      if (area < 0 || (perto[1] !== area && perto[0] < 6)) { if (perto[0] < 26) escolhe(perto[1], -1); return; }
      let m = [1e9, -1]; f.pos.forEach((x, i) => { const d = Math.hypot(x[0] - q.x, x[1] - q.y); if (d < m[0]) m = [d, i]; });
      if (m[0] < (L === ALTO ? 13 : 17)) escolhe(D.n[m[1]][2], m[1] === nota ? -1 : m[1]); else if (nota >= 0) escolhe(area, -1);
    });
    svg.addEventListener('keydown', e => { if (e.key === 'Escape' && area >= 0) { nota >= 0 ? escolhe(area, -1) : escolhe(-1, -1, true); } });

    const abre = i => h('div.row', null, h('a.b', { href: url('v:' + caminho(i)), target: '_blank', rel: 'noopener' }, 'Ler a nota'), L === LARGO && h('a.b.q', { href: 'obsidian://open?vault=' + encodeURIComponent('Segundo Cérebro') + '&file=' + encodeURIComponent(caminho(i)) }, 'Abrir no Obsidian'));
    const linha = (i, comArea) => h('button.nt', { type: 'button', click: () => { escolhe(D.n[i][2], i, true); caixa.scrollIntoView({ block: 'start', behavior: reduz() ? 'auto' : 'smooth' }); } }, h('b', null, D.n[i][0]), h('small', null, comArea ? D.areas[D.n[i][2]][0] : D.pastas[D.n[i][1]].split('/').slice(1).join(', ') || D.pastas[D.n[i][1]].slice(3)));
    // Crescimento: compara com a contagem mais antiga dos últimos 7 dias guardada junto do Atlas
    const cresceu = a => { const c = Object.entries(D.h || {}).sort((x, y) => (x[0] < y[0] ? -1 : 1)).slice(-8), v = c.length > 1 ? f.ordem[a].length - c[0][1][a] : 0; return v > 0 ? ', ' + v + (v === 1 ? ' nova' : ' novas') + ' desde ' + c[0][0].slice(8) + '/' + c[0][0].slice(5, 7) + '. A pedra cresceu.' : '.'; };
    const projeto = p => h('div.nt.pr', null, h('b', null, p[0]), h('small', null, p[3]), p[4].length > 0 && h('div.row', null, p[4].slice(0, 2).map(x => h('a.b.q', { href: url(x[1]), target: '_blank', rel: 'noopener', 'aria-label': x[0] + ': ' + p[0] }, x[0]))));
    function achados() {
      const b = semAcento(busca).split(/\s+/).filter(Boolean); if (!b.length) return null;
      const ns = D.n.map((x, i) => i).filter(i => b.every(q => semAcento(D.n[i][0] + ' ' + D.pastas[D.n[i][1]]).includes(q))).sort((p, q) => f.viz[q].length - f.viz[p].length), ps = o.projetos.filter(p => b.every(q => semAcento(p[0] + ' ' + p[3]).includes(q)));
      return [h('p.g', { role: 'status' }, ns.length + ps.length ? (ns.length === 1 ? '1 nota' : ns.length + ' notas') + ' e ' + (ps.length === 1 ? '1 projeto' : ps.length + ' projetos') : 'Nada com esse nome. Tente uma palavra só.'), h('div.nts', null, ps.slice(0, 6).map(projeto), ns.slice(0, 24).map(i => linha(i, true)))];
    }
    function conteudo() {
      if (nota >= 0) { const v = f.viz[nota].slice().sort((p, q) => f.viz[q].length - f.viz[p].length); return [h('h2', null, D.n[nota][0]), h('p.g', null, D.areas[area][0] + ', pasta ' + D.pastas[D.n[nota][1]].split('/').pop().replace(/^\d\d /, '')), abre(nota), v.length ? h('h3', null, 'Ligada a') : h('p', null, 'Esta nota ainda não se liga a outra.'), h('div.nts', null, v.map(i => linha(i, D.n[i][2] !== area))), h('p', null, h('button.lk', { type: 'button', click: () => escolhe(area, -1, true) }, 'Voltar para ' + D.areas[area][0]))].filter(Boolean); }
      if (area >= 0) {
        const l = f.ordem[area], q = tudo ? l : l.slice(0, 8);
        return [h('h2', null, D.areas[area][0]), h('p', null, D.areas[area][1]), h('p.g', null, l.length + ' notas' + cresceu(area)), o.atalho && o.atalho(area), h('h3', null, 'As notas que mais se ligam'), h('div.nts', null, q.map(i => linha(i))), l.length > 8 && !tudo && h('p', null, h('button.q', { type: 'button', click: () => { tudo = true; painel.replaceChildren(...conteudo()); } }, 'Ver as ' + l.length + ' notas'))].filter(Boolean);
      }
      const r = h('div', { id: 'atR' }), lista = h('div.ats', null, D.areas.map((a, k) => h('button.nt', { type: 'button', click: () => { escolhe(k, -1, true); caixa.scrollIntoView({ block: 'start', behavior: reduz() ? 'auto' : 'smooth' }); } }, h('b', null, a[0]), h('small', null, a[1]))));
      const i = h('input', { type: 'search', id: 'atB', placeholder: 'Buscar nota ou projeto', 'aria-label': 'Buscar nota ou projeto', value: busca });
      const mostra = () => r.replaceChildren(...(achados() || [lista]).flat()); i.addEventListener('input', () => { busca = i.value; mostra(); }); mostra();
      return [h('div.atb', null, i), r, h('p.g', null, 'Atualizado em ' + D.em.split('-').reverse().join('/') + '. Aqui só aparecem títulos e ligações. O texto abre no seu GitHub privado, com o seu login. Saúde e finanças ficam de fora.')];
    }
    pinta();
    return [caixa, painel];
  }
  window.CentralAtlas = { tela, onde: d => (area >= 0 && d ? d.areas[area][0] : '') };
})();
