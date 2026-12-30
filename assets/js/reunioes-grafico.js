// Letras e gráficos de /reunioes: o mesmo desenho sai na tela (SVG) e no PDF. Só contas: devolve formas simples, em pontos.
// Barras, curva, cascata, radial, blocos e fluxo. Todo valor aparece escrito: ninguém precisa adivinhar pela altura. Testado em tests/reunioes_documento.mjs.
(function (raiz, f) { const o = f(); if (typeof module === 'object' && module.exports) module.exports = o; else raiz.ReunioesGrafico = o; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // Largura de cada letra das fontes do PDF (reunioes/pdf), do código 32 ao 255 da tabela windows-1252, em milésimos do tamanho
  const FONTES = {"n":{"arq":"barlow-400","bb":[-298,-209,863,989],"asc":1000,"desc":-200,"cap":700,"w":[200,319,263,659,559,848,658,132,261,261,397,500,264,394,278,400,565,350,536,515,551,514,515,473,521,521,339,311,500,500,500,461,827,607,627,607,618,605,568,613,654,259,577,611,568,715,676,622,592,576,612,584,569,648,589,878,589,567,549,380,400,380,450,484,195,511,546,520,546,533,356,535,539,255,245,501,230,827,539,545,552,552,364,481,364,536,475,721,477,461,445,302,166,302,501,0,636,0,600,0,275,795,0,0,260,0,0,363,920,0,0,0,0,140,140,267,267,309,450,685,355,658,0,393,858,0,0,0,200,319,520,606,521,688,166,453,341,869,324,540,500,394,451,269,381,500,326,322,195,546,577,210,140,184,349,540,806,796,901,461,607,607,607,607,607,607,921,607,605,605,605,605,259,259,259,259,683,676,622,622,622,622,622,422,622,648,648,648,648,567,567,557,510,510,510,510,510,510,832,520,533,533,533,533,212,212,212,212,531,539,536,536,536,536,536,500,528,539,539,539,539,461,540,461]},"b":{"arq":"barlow-600","bb":[-331,-210,901,994],"asc":1000,"desc":-200,"cap":700,"w":[200,335,325,677,567,833,688,155,316,316,398,491,265,404,273,447,568,353,551,531,585,530,529,488,533,527,355,314,491,491,491,500,821,648,622,608,618,592,563,613,637,262,581,620,571,715,669,621,595,587,613,591,579,636,610,878,616,599,554,403,447,403,465,509,219,522,559,531,559,541,376,549,544,255,251,522,239,829,544,556,563,563,376,493,374,541,504,761,516,489,455,350,190,350,522,0,635,0,600,0,344,831,0,0,300,0,0,345,927,0,0,0,0,181,181,329,329,314,467,668,372,665,0,368,867,0,0,0,200,335,531,610,555,687,190,479,375,835,327,520,491,404,447,285,378,491,337,323,219,549,608,226,159,190,358,520,819,800,911,500,648,648,648,648,648,648,946,608,592,592,592,592,262,262,262,262,674,669,621,621,621,621,621,437,622,636,636,636,636,599,576,568,522,522,522,522,522,522,836,531,540,540,540,540,228,228,228,228,543,544,545,545,545,545,545,491,532,544,544,544,544,489,547,489]},"t":{"arq":"barlow-condensed-600","bb":[-313,-210,765,994],"asc":1000,"desc":-200,"cap":700,"w":[200,269,306,606,434,772,581,152,279,279,361,439,199,325,211,386,450,274,425,426,459,428,429,392,434,423,252,218,439,439,439,413,759,456,462,457,472,435,415,462,477,224,443,477,415,538,507,467,457,455,461,434,452,478,471,665,460,456,406,330,386,330,413,405,206,434,437,422,437,426,291,431,439,215,211,433,199,665,439,432,441,441,313,398,282,438,415,592,417,403,368,319,171,319,480,0,495,0,600,0,309,679,0,0,277,0,0,298,690,0,0,0,0,165,165,316,316,302,377,593,320,532,0,311,679,0,0,0,200,269,422,512,547,528,171,419,346,807,286,463,439,325,435,391,359,439,258,275,206,443,498,215,140,153,290,463,697,682,771,413,456,456,456,456,456,456,735,457,435,435,435,435,224,224,224,224,507,507,467,467,467,467,467,389,597,478,478,478,478,456,457,450,433,433,433,433,433,433,674,422,426,426,426,426,182,182,182,182,443,439,432,432,432,432,432,439,462,439,439,439,439,403,433,403]}};
  const ALTO = '\u20ac?\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152?\u017d??\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153?\u017e\u0178', TROCA = { '\u2192': '>', '\u2190': '<', '\u2264': '<=', '\u2265': '>=', '\u2260': 'diferente de', '\u2212': '-', '\u00a0': ' ', '\u202f': ' ', '\u2009': ' ', '\u2010': '-', '\u2011': '-', '\u25cf': '\u2022', '\u0192': 'f', '\u2020': '', '\u2021': '', '\u2030': ' por mil', '\u0160': 'S', '\u017d': 'Z', '\u0161': 's', '\u017e': 'z', '\u0178': 'Y' };
  // Texto que as fontes sabem escrever. Emoji e outros alfabetos saem; letra com acento raro perde o acento
  const memo = new Map();
  function bytes(t) {
    t = String(t == null ? '' : t); if (memo.has(t)) return memo.get(t); const o = [];
    const poe = (c, vez) => { const k = c.codePointAt(0); if (TROCA[c] !== undefined && !vez) { for (const x of TROCA[c]) poe(x, 1); return; } if (k >= 32 && k < 127 || k >= 160 && k < 256) { o.push(k); return; } const i = ALTO.indexOf(c); if (i >= 0 && c !== '?') { o.push(128 + i); return; } if (vez) return; for (const x of c.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')) if (x !== c) poe(x, 1); };
    for (const c of t.normalize('NFC').replace(/[\t\n\r]/g, ' ')) poe(c); if (memo.size > 4000) memo.clear(); memo.set(t, o); return o;
  }
  const larg = (t, f, tam) => { const w = FONTES[f].w; let s = 0; for (const b of bytes(t)) s += w[b - 32] || 500; return s * tam / 1000; };
  // Quebra em linhas que cabem. Palavra maior que a linha (um endereço) é cortada
  function quebra(t, f, tam, max) {
    const o = []; for (const par of String(t == null ? '' : t).split('\n')) {
      let l = ''; for (let p of par.split(/\s+/).filter(Boolean)) {
        const j = l ? l + ' ' + p : p; if (larg(j, f, tam) <= max) { l = j; continue; } if (l) { o.push(l); l = ''; }
        while (larg(p, f, tam) > max && p.length > 1) { let k = p.length; while (k > 1 && larg(p.slice(0, k), f, tam) > max) k--; o.push(p.slice(0, k)); p = p.slice(k); } l = p;
      } o.push(l);
    } return o;
  }
  const corta = (l, n) => (l.length <= n ? l : [...l.slice(0, n - 1), l[n - 1].replace(/[\s,.;:]*$/, '') + '...']);
  const num = (v, un) => { const a = Math.abs(v), s = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: a >= 100 ? 1 : 2 }).format(v); return un === '%' ? s + '%' : /^R\$|^US\$|^\$|^€/.test(un || '') ? un + ' ' + s : un ? s + ' ' + un : s; };
  // Topo redondo para o eixo
  function topo(v) { if (!(v > 0)) return 1; const e = 10 ** Math.floor(Math.log10(v)); return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(k => k * e).find(k => k >= v * 0.999); }

  // Formas: ['r', x, y, larg, alt, cor, canto], ['l', x1, y1, x2, y2, cor, esp, tracejado], ['t', x, y da base, texto, fonte, tamanho, cor, lado], ['g', pontos, preenche, contorno, esp, fecha]
  // Cores por função: tinta, cinza, linha, fundo, serie, sobe, desce, total, no (texto sobre a cor)
  function barras(g, W) {
    const p = g.p, T = 10.5, H = 25, me = Math.min(W * 0.38, Math.max(...p.map(x => larg(x.r, 'n', T))) + 12), mv = Math.max(...p.map(x => larg(num(x.v, g.un), 'b', T))) + 10, max = Math.max(...p.map(x => Math.abs(x.v))) || 1, o = []; let y = 0;
    for (const x of p) { const l = corta(quebra(x.r, 'n', T, me - 10), 2), h = Math.max(H, l.length * 12.5 + 8), w = Math.max(2, Math.abs(x.v) / max * (W - me - mv)); l.forEach((s, i) => o.push(['t', me - 10, y + h / 2 + 3.6 + (i - (l.length - 1) / 2) * 12.5, s, 'n', T, 'tinta', 'f'])); o.push(['r', me, y + h / 2 - 7.5, w, 15, x.v < 0 ? 'desce' : 'serie', 3], ['t', me + w + 6, y + h / 2 + 3.8, num(x.v, g.un), 'b', T, 'tinta', 'i']); y += h; }
    o.unshift(['l', me, 0, me, y, 'linha', 1]); return { h: y, o };
  }
  function eixoX(p, x, y, passo, o) { let alto = 0; p.forEach((k, i) => { const l = corta(quebra(k.r, 'n', 9.5, passo - 6), 3); alto = Math.max(alto, l.length); l.forEach((s, j) => o.push(['t', x(i), y + 13 + j * 11.5, s, 'n', 9.5, 'cinza', 'm'])); }); return y + 6 + alto * 11.5; }
  function curva(g, W) {
    const p = g.p, o = [], A = 130, max = Math.max(...p.map(x => x.v)), min = Math.min(...p.map(x => x.v)), folga = (max - min || Math.abs(max) || 1) * 0.25, lo = min >= 0 && min - folga < max * 0.3 ? 0 : min - folga, hi = max + folga * 0.4, passo = W / p.length, x = i => passo * (i + 0.5), y = v => 22 + (1 - (v - lo) / (hi - lo || 1)) * (A - 22);
    o.push(['l', 0, A, W, A, 'linha', 1], ['g', p.map((k, i) => [x(i), y(k.v)]), null, 'serie', 2, false]); p.forEach((k, i) => { const sobe = (i === 0 || p[i - 1].v <= k.v) || (i < p.length - 1 && p[i + 1].v <= k.v); o.push(['c', x(i), y(k.v), 4.5, 'serie', 'fundo', 2], ['t', x(i), sobe ? y(k.v) - 10 : y(k.v) + 18, num(k.v, g.un), 'b', 10.5, 'tinta', 'm']); });
    return { h: eixoX(p, x, A, passo, o), o, nota: lo > 0 ? 'O eixo não começa em zero.' : '' };
  }
  function cascata(g, W) {
    const p = g.p, o = [], A = 150; let s = 0; const b = p.map((k, i) => { if (!i || k.k === 'total') { s = k.v; return [0, k.v]; } const de = s; s += k.v; return [de, s]; }), hi = Math.max(...b.flat(), 0), lo = Math.min(...b.flat(), 0), passo = W / p.length, L = Math.min(54, passo * 0.62), y = v => 20 + (hi - v) / (hi - lo || 1) * (A - 24), x = i => passo * (i + 0.5);
    p.forEach((k, i) => { const [a, c] = b[i], t = !i || k.k === 'total', y1 = y(Math.max(a, c)), h = Math.max(1.5, Math.abs(y(a) - y(c))); if (i < p.length - 1) o.push(['l', x(i) + L / 2, y(c), x(i + 1) - L / 2, y(c), 'cinza', 0.8, 1]); o.push(['r', x(i) - L / 2, y1, L, h, t ? 'total' : k.v < 0 ? 'desce' : 'sobe', 3], ['t', x(i), y1 - 6, (t || k.v < 0 ? '' : '+') + num(k.v, g.un), 'b', 10.5, 'tinta', 'm']); });
    o.push(['l', 0, y(0), W, y(0), 'linha', 1]); return { h: eixoX(p, x, y(Math.min(0, lo)), passo, o), o };
  }
  function radial(g, W) {
    const p = g.p.slice(0, 9), o = [], n = p.length, R = Math.min(88, W * 0.24), cx = W / 2, max = g.max || (g.un === '%' ? 100 : topo(Math.max(...p.map(x => x.v)))), pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }, cy = R + 34;
    for (const k of [0.25, 0.5, 0.75, 1]) o.push(['g', p.map((_, i) => pt(i, R * k)), null, 'linha', k === 1 ? 1.2 : 0.7, true]); p.forEach((_, i) => o.push(['l', cx, cy, ...pt(i, R), 'linha', 0.7]));
    o.push(['g', p.map((x, i) => pt(i, R * Math.min(1, x.v / max))), 'veu', 'serie', 2, true]);
    p.forEach((x, i) => { const [a, b] = pt(i, R * Math.min(1, x.v / max)), [u, v] = pt(i, R + 12), lado = Math.abs(u - cx) < 6 ? 'm' : u > cx ? 'i' : 'f', esp = lado === 'm' ? W * 0.5 : Math.max(60, (lado === 'i' ? W - u : u)), l = corta(quebra(x.r, 'n', 10, esp), 2), sobe = v < cy - 6 && lado === 'm' ? -(l.length * 12) : lado === 'm' ? 10 : -4; o.push(['c', a, b, 3.6, 'serie', 'fundo', 1.5]); [...l.map(s => [s, 'n']), [num(x.v, g.un), 'b']].forEach(([s, f], j) => o.push(['t', u, v + sobe + j * 12, s, f, 10, 'tinta', lado])); });
    return { h: cy + R + (n % 2 ? 24 : 44), o };
  }
  function caixas(p, W, seta) {
    // Linhas de blocos do mesmo tamanho. No fluxo, a seta diz para onde seguir; na virada, ela desce
    const o = [], n = p.length, col = Math.min(n, W < 380 ? 2 : n === 4 ? 4 : 3), vao = seta ? 26 : 10, L = (W - vao * (col - 1)) / col, tx = p.map(x => corta(quebra(x.r, 'b', 11.5, L - 20), 3)), H = Math.max(...tx.map(l => l.length)) * 14 + (p.some(x => x.d) ? 16 : 0) + 18; let y = 0;
    for (let r = 0; r * col < n; r++) { for (let c = 0; c < col && r * col + c < n; c++) { const i = r * col + c, x = c * (L + vao), k = p[i]; o.push(['r', x, y, L, H, 'bloco', 6]); if (seta) o.push(['r', x, y, 4, H, 'forte', 0]); tx[i].forEach((s, j) => o.push(['t', x + 12, y + 18 + j * 14, (seta && !j ? '' : '') + s, 'b', 11.5, 'tinta', 'i'])); if (k.d) o.push(['t', x + 12, y + H - 9, k.d, 'n', 9.5, 'cinza', 'i']);
      if (seta && i < n - 1) { if (c < col - 1) { const a = x + L + 5, b = x + L + vao - 5, m = y + H / 2; o.push(['l', a, m, b - 3, m, 'cinza', 1.5], ['g', [[b - 5, m - 4], [b + 1, m], [b - 5, m + 4]], 'cinza', null, 0, true]); } else { const m = y + H + 13, a = x + L / 2, b = L / 2; o.push(['g', [[a, y + H + 3], [a, m], [b, m], [b, y + H + 21]], null, 'cinza', 1.5, false], ['g', [[b - 4, y + H + 19], [b, y + H + 25], [b + 4, y + H + 19]], 'cinza', null, 0, true]); } } } y += H + (seta ? 28 : 10); }
    return { h: y - (seta ? 28 : 10), o };
  }
  const desenha = (g, W) => (g.f === 'curva' ? curva(g, W) : g.f === 'cascata' ? cascata(g, W) : g.f === 'radial' ? radial(g, W) : g.f === 'blocos' ? caixas(g.p, W, false) : g.f === 'fluxo' ? caixas(g.p, W, true) : barras(g, W));
  // O desenho dito em palavras, para leitor de tela
  const emPalavras = g => (g.t ? g.t + '. ' : '') + g.p.map(x => x.r + (x.v == null ? '' : ' ' + num(x.v, g.un))).join(g.f === 'fluxo' ? ', depois ' : ', ') + '.';

  // Tela: monta o SVG por nós, nunca por texto. As cores vêm do CSS (--g-serie, --g-tinta...)
  function svg(g, W) {
    const d = desenha(g, W), N = 'http://www.w3.org/2000/svg', e = (t, a, x) => { const n = document.createElementNS(N, t); for (const k in a) if (a[k] != null) n.setAttribute(k, a[k]); if (x != null) n.textContent = x; return n; }, c = k => (k ? 'var(--g-' + k + ')' : 'none'), s = e('svg', { viewBox: '-2 -4 ' + (W + 4) + ' ' + Math.ceil(d.h + 8), role: 'img', 'aria-label': emPalavras(g), class: 'graf' });
    for (const f of d.o) s.append(f[0] === 'r' ? e('rect', { x: f[1], y: f[2], width: f[3], height: f[4], fill: c(f[5]), rx: f[6] || 0 }) : f[0] === 'l' ? e('line', { x1: f[1], y1: f[2], x2: f[3], y2: f[4], stroke: c(f[5]), 'stroke-width': f[6], 'stroke-dasharray': f[7] ? '3 3' : null }) : f[0] === 'c' ? e('circle', { cx: f[1], cy: f[2], r: f[3], fill: c(f[4]), stroke: c(f[5]), 'stroke-width': f[6] }) : f[0] === 'g' ? e(f[5] ? 'polygon' : 'polyline', { points: f[1].map(q => q.join(',')).join(' '), fill: c(f[2]), stroke: c(f[3]), 'stroke-width': f[4], 'stroke-linejoin': 'round' }) : e('text', { x: f[1], y: f[2], 'font-size': f[5], 'font-weight': f[4] === 'n' ? 400 : 600, fill: c(f[6]), 'text-anchor': { i: 'start', m: 'middle', f: 'end' }[f[7]] }, f[3]));
    return { no: s, nota: d.nota || '' };
  }
  return { FONTES, bytes, larg, quebra, corta, num, desenha, emPalavras, svg };
});
