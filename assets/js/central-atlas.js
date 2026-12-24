// Meu Atlas: as notas do dono desenhadas como um mapa do céu. Cada área é uma constelação, cada nota é uma estrela.
// Arquivo público e sem nenhum dado: títulos e ligações chegam de central_docs, só para o admin logado.
(function () {
  'use strict';
  const { s } = window.CentralCenas, reduz = () => matchMedia('(prefers-reduced-motion:reduce)').matches, G = (p, ...c) => s('g', p, ...c);
  const TAU = Math.PI * 2, semAcento = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const LARGO = { w: 1200, h: 600, k: 15.4, c: [[215, 175], [600, 145], [985, 175], [215, 445], [600, 430], [985, 445]], nome: 27, nota: 8.2 };
  const ALTO = { w: 400, h: 640, k: 9.6, c: [[106, 122], [294, 112], [106, 328], [294, 318], [106, 532], [294, 528]], nome: 20, nota: 7.2 };
  // Figuras em traço, como nos atlas celestes antigos. Caixa de 100 por 100, centro no 50,50.
  const FIGURA = [
    ['M10 88 H30 V70 H50 V52 H70 V34 H92', 'M70 34 V10 L90 17 L70 24', 'M30 88 V70 M50 88 V52 M70 88 V34 M10 88 H92'],
    ['M50 26 Q30 12 8 20 V78 Q30 70 50 84 Q70 70 92 78 V20 Q70 12 50 26 V84', 'M18 34 Q30 30 41 37 M18 48 Q30 44 41 51 M18 62 Q30 58 41 65 M59 37 Q70 30 82 34 M59 51 Q70 44 82 48 M59 65 Q70 58 82 62'],
    ['M4 90 L38 28 L56 60 L68 42 L96 90 Z', 'M38 28 V6 L56 12 L38 18', 'M28 46 L36 52 L43 44 L49 48'],
    ['M34 66 Q16 52 20 34 Q26 10 50 10 Q74 10 80 34 Q84 52 66 66 V76 H34 Z', 'M36 84 H64 M42 92 H58', 'M40 44 L50 54 L60 44 M50 54 V76'],
    ['M8 90 V50 L36 26 L64 50 V90 Z M28 90 V66 H44 V90', 'M78 48 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M64 90 V78 Q64 63 78 63 Q92 63 92 78 V90'],
    ['M6 66 H94 L80 88 H22 Z', 'M48 66 V8 Q86 26 82 58 H48 M42 58 V20 Q20 34 16 58 Z', 'M2 96 Q14 90 26 96 T50 96 T74 96 T98 96']];
  let area = -1, nota = -1, busca = '', cam = null, anima = 0, tudo = false, F = null, FD = null, FL = null;

  // Posições: a nota mais citada fica no meio da constelação, as outras abrem em espiral
  function forma(D, L) {
    if (F && FD === D && FL === L) return F;
    const n = D.n.length, viz = Array.from({ length: n }, () => []);
    D.l.forEach((l, a) => { if (l) l.forEach(b => { viz[a].push(b); viz[b].push(a); }); });
    const pos = [], ordem = D.areas.map((_, a) => D.n.map((x, i) => i).filter(i => D.n[i][2] === a).sort((p, q) => viz[q].length - viz[p].length || p - q));
    const raio = ordem.map(l => L.k * Math.sqrt(Math.max(l.length, 14)));
    ordem.forEach((l, a) => l.forEach((i, j) => {
      const t = j * 2.39996 + a * 1.1, r = j ? L.k * Math.sqrt(j + 0.4) * (0.93 + 0.13 * Math.sin(i * 7.3)) : 0;
      pos[i] = [L.c[a][0] + Math.cos(t) * r * 1.06, L.c[a][1] + Math.sin(t) * r * 0.94];
    }));
    // O desenho da constelação: a menor linha que une as notas mais citadas da área
    const fig = ordem.map(l => { const top = l.slice(0, 9), dentro = [top[0]], o = []; while (dentro.length < top.length) { let m = null; for (const a of dentro) for (const b of top) if (!dentro.includes(b)) { const d = Math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]); if (!m || d < m[0]) m = [d, a, b]; } dentro.push(m[2]); o.push([m[1], m[2]]); } return o; });
    FD = D; FL = L; F = { viz, pos, ordem, raio, fig }; return F;
  }
  const tam = (f, i, L) => (L === ALTO ? 1.5 : 2.1) + Math.min(L === ALTO ? 2.6 : 4.4, Math.sqrt(f.viz[i].length) * (L === ALTO ? 0.62 : 1));

  function tela(o) {
    const { h, url } = o, D = o.dados, L = matchMedia('(max-width:760px)').matches ? ALTO : LARGO, f = forma(D, L);
    if (nota >= D.n.length) nota = -1;
    const caminho = i => D.pastas[D.n[i][1]] + '/' + D.n[i][0];
    const alvo = () => { if (area < 0) return [0, 0, L.w, L.h]; const z = L === ALTO ? 0.5 : 0.56, w = L.w * z, hh = L.h * z, [x, y] = L.c[area]; return [Math.max(-20, Math.min(L.w - w + 20, x - w / 2)), Math.max(-20, Math.min(L.h - hh + 20, y - hh / 2)), w, hh]; };
    if (!cam || cam.L !== L) cam = { L, v: alvo() };
    const linhas = G({ class: 'ligs' }), rotulos = G({ class: 'rots', 'aria-hidden': 'true' }), estrelas = [];
    const aneis = [0.24, 0.42, 0.6].map(p => s('circle', { cx: L.w / 2, cy: L.h / 2, r: L.w * p, class: 'anel' }));
    const riscos = [...Array(72)].map((_, i) => { const a = i / 72 * TAU, r = L.w * 0.6, q = i % 6 ? 7 : 16; return s('line', { x1: L.w / 2 + Math.cos(a) * r, y1: L.h / 2 + Math.sin(a) * r, x2: L.w / 2 + Math.cos(a) * (r - q), y2: L.h / 2 + Math.sin(a) * (r - q), class: 'anel' }); });
    const raios = [...Array(12)].map((_, i) => { const a = i / 12 * TAU; return s('line', { x1: L.w / 2 + Math.cos(a) * L.w * 0.1, y1: L.h / 2 + Math.sin(a) * L.w * 0.1, x2: L.w / 2 + Math.cos(a) * L.w * 0.6, y2: L.h / 2 + Math.sin(a) * L.w * 0.6, class: 'anel raio' }); });
    const poeira = [...Array(L === ALTO ? 60 : 110)].map((_, i) => s('circle', { cx: (i * 137.5) % L.w, cy: (i * 89.3 + i * i * 0.7) % L.h, r: 0.5 + (i % 3) * 0.35, class: 'poeira' }));
    const consts = D.areas.map((a, k) => {
      const [x, y] = L.c[k], g = G({ class: 'const', id: 'at' + k, role: 'button', tabindex: 0, 'aria-label': a[0] + ', ' + f.ordem[k].length + ' notas', style: '--i:' + k },
        s('circle', { cx: x, cy: y, r: f.raio[k] + 12, class: 'alvo' }),
        G({ class: 'figura', transform: 'translate(' + (x - f.raio[k] * 1.02) + ' ' + (y - f.raio[k] * 1.02) + ') scale(' + (f.raio[k] * 2.04 / 100) + ')' }, (FIGURA[k] || []).map(d => s('path', { d, pathLength: 1 }))),
        f.fig[k].map(([p, q]) => s('line', { x1: f.pos[p][0], y1: f.pos[p][1], x2: f.pos[q][0], y2: f.pos[q][1], class: 'fig', pathLength: 1 })),
        f.ordem[k].map((i, j) => (estrelas[i] = s('circle', { cx: f.pos[i][0].toFixed(1), cy: f.pos[i][1].toFixed(1), r: tam(f, i, L).toFixed(2), class: 'est' + (j < 9 ? ' forte' : '') + (j < 2 ? ' pisca' : '') }))));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolhe(k, -1, true); } });
      return g;
    });
    const nomes = G({ class: 'nomes', 'aria-hidden': 'true' }, D.areas.map((a, k) => { const t = a[0].split(' e '); return s('text', { x: L.c[k][0], y: L.c[k][1] - f.raio[k] - (L === ALTO ? 9 : 12), 'font-size': L.nome }, L === ALTO && t[1] ? t[0] : a[0]); }));
    const svg = s('svg', { viewBox: cam.v.join(' '), class: 'ceu', role: 'group', 'aria-label': 'Mapa das notas. Escolha uma área.' }, poeira, G({ class: 'roda' }, aneis, riscos, raios), linhas, consts, rotulos, nomes);
    const painel = h('div', { id: 'atP' }), volta = h('button.atv', { type: 'button', id: 'atv', click: () => escolhe(-1, -1, true) }, 'Ver tudo');
    const caixa = h('section.atlas', null, h('div.att', null, h('h1', null, 'Meu Atlas'), h('p', null, D.n.length + ' notas em ' + D.areas.length + ' áreas da sua vida')), svg, volta);

    function voa(suave) {
      cancelAnimationFrame(anima); const de = cam.v.slice(), ate = alvo();
      if (!suave || reduz()) { cam.v = ate; svg.setAttribute('viewBox', ate.join(' ')); return; }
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
        const op = [[x + r, y + fs * 0.35, 'start', x + r], [x - r, y + fs * 0.35, 'end', x - r - w], [x, y - r - 1, 'middle', x - w / 2], [x, y + r + fs, 'middle', x - w / 2]]
          .find(q => { const b = [q[3], q[1] - fs, q[3] + w, q[1] + fs * 0.3]; if (b[0] < vx + 5 || b[2] > vx + vw - 5 || b[1] < vy + vh * 0.13 || b[3] > vy + vh - 5) return false; if (cx.some(c => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1])) return false; cx.push(b); return true; });
        if (op) rotulos.append(s('text', { x: op[0], y: op[1], 'text-anchor': op[2], 'font-size': fs, class: i === nota ? 'eu' : '' }, t));
      }
    }
    function pinta() {
      caixa.classList.toggle('perto', area >= 0); caixa.classList.toggle('comnota', nota >= 0); volta.hidden = area < 0;
      consts.forEach((g, k) => { g.classList.toggle('sel', k === area); g.setAttribute('aria-pressed', String(k === area)); });
      estrelas.forEach((e, i) => { e.classList.toggle('eu', i === nota); e.classList.toggle('viz', nota >= 0 && f.viz[nota].includes(i)); });
      linhas.replaceChildren(...(nota < 0 ? [] : f.viz[nota].map(b => { const [x, y] = f.pos[nota], [p, q] = f.pos[b]; return s('path', { d: 'M' + x + ' ' + y + 'Q' + ((x + p) / 2 + (q - y) * 0.16) + ' ' + ((y + q) / 2 - (p - x) * 0.16) + ' ' + p + ' ' + q, pathLength: 1 }); })));
      escreve(); painel.replaceChildren(...conteudo());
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
        return [h('h2', null, D.areas[area][0]), h('p', null, D.areas[area][1]), o.atalho && o.atalho(area), h('h3', null, 'As notas que mais se ligam'), h('div.nts', null, q.map(i => linha(i))), l.length > 8 && !tudo && h('p', null, h('button.q', { type: 'button', click: () => { tudo = true; painel.replaceChildren(...conteudo()); } }, 'Ver as ' + l.length + ' notas'))].filter(Boolean);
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
