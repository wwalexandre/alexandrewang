// Painel de dinheiro de /londres: cada gasto vira uma linha com dia e tipo, e todos os gráficos saem das mesmas linhas.
// Tocar em um tipo ou em um dia filtra a tela inteira. Arquivo público: nenhum valor, data ou lugar mora aqui, tudo vem do banco.
(() => {
  'use strict';
  const CAT = [['voo', 'Voo'], ['hotel', 'Hotel'], ['comida', 'Comida'], ['transp', 'Transporte'], ['atr', 'Atrações'], ['doc', 'Documento, chip e seguro'], ['extra', 'Compras e outros']], NOME = Object.fromEntries(CAT);
  // Tudo por pessoa e em reais. O quarto é de casal: conta metade.
  function itens({ dias, nE, dE, c, o, atr }) {
    const L = c.cambio, l = [], add = (cat, n, v, d) => { if (v > 0) l.push({ cat, n, v, d: d || '' }); }, noites = dias.length > 1 ? dias.slice(0, -1) : dias, H = o.hotel[c.hotel], C = o.comida[c.comida];
    const i0 = dias.indexOf(dE), iE = nE ? Math.min(noites.length - nE, i0 >= 0 ? i0 : Math.floor((noites.length - nE) / 2)) : -1, la = i => nE && i >= iE && i < iE + nE, fora = i => nE && i >= iE && i <= iE + nE;
    add('voo', 'Passagem de ida e volta', c.voo); add('doc', 'Autorização de entrada (ETA)', o.eta * L);
    if (o.extras) o.extras.forEach(([n, v]) => add('doc', n, v)); else add('doc', 'eSIM e seguro', o.extra);
    noites.forEach((d, i) => add('hotel', la(i) ? 'Noite em Edimburgo' : 'Noite em Londres', (la(i) ? H[2] : H[1]) * L / 2, d));
    dias.forEach((d, i) => { const r = (o.refei || [])[c.comida]; if (r) r.forEach(([n, v]) => add('comida', n, v * L, d)); else add('comida', 'Comida do dia', C[1] * L, d); if (!fora(i)) add('transp', 'Metrô e ônibus, teto do dia', o.teto * L, d); });
    add('transp', 'Trem do aeroporto ao centro', o.aero / 2 * L, dias[0]); add('transp', 'Trem do centro ao aeroporto', o.aero / 2 * L, dias[dias.length - 1]);
    if (nE) { add('transp', 'Trem para Edimburgo', o.trem / 2 * L, dias[iE]); add('transp', 'Trem de volta a Londres', o.trem / 2 * L, dias[iE + nE]); }
    atr.forEach(x => { add('atr', x.n || 'Atração', x.p * L, x.d); if (x.p > 0) l[l.length - 1].id = x.id; });
    add('extra', 'Eventos e compras', c.extra); add('extra', 'Dias sem salário', c.sal);
    return l;
  }
  const soma = l => l.reduce((a, x) => a + x.v, 0);
  const passo = m => { const p = 10 ** Math.floor(Math.log10(m || 1)), k = m / p; return (k <= 1.5 ? .5 : k <= 3 ? 1 : k <= 6 ? 2 : 2.5) * p; };

  function cria(A) {
    const { h, bt, fora, foto, rs, br, sem } = A, S = (t, p, ...f) => { const n = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in p || {}) n.setAttribute(k, p[k]); n.append(...f.flat().filter(Boolean)); return n; };
    let cat = '', dia = '', casal = false; const aberto = new Set();
    const limpo = v => Math.round(v).toLocaleString('pt-BR');
    function tela() {
      const { c, l: T, nE, nL, dias, o } = A.conta(), RO = A.ro(), k = casal ? 2 : 1, V = v => rs(v * k), D2 = A.det();
      if (dia && !dias.includes(dia)) dia = ''; if (cat && !T.some(x => x.cat === cat)) cat = '';
      const tot = soma(T), usa = CAT.filter(([q]) => T.some(x => x.cat === q)), doDia = d => T.filter(x => x.d === d), base = dia ? doDia(dia) : T, F = base.filter(x => !cat || x.cat === cat), f = soma(F), tem = A.tem();
      const vai = (a, b) => { cat = a; dia = b; A.redesenha(); }, pega = q => vai(cat === q ? '' : q, dia), pegaD = d => vai(cat, dia === d ? '' : d), sw = q => h('i.dn-s.c-' + q, { 'aria-hidden': 'true' });
      const nota = q => { const n = (D2.nota || {})[q]; return n && [h('p', null, h('span.dn-t.' + n[0], null, n[0] === 'visto' ? 'Preço visto' : 'Estimativa'), ' ' + n[1])]; };

      // Blocos: a viagem inteira em uma barra, e a legenda é o filtro
      const partes = usa.map(([q, n]) => ({ q, n, v: soma(base.filter(x => x.cat === q)) })), tb = soma(base) || 1;
      const blocos = h('section', null, h('div.dn-seg', { 'aria-hidden': 'true' }, partes.filter(x => x.v).map(x => h('i.c-' + x.q + (cat && cat !== x.q ? '.fraco' : ''), { style: '--v:' + x.v, 'data-tip': x.n + '|' + V(x.v) + '|' + Math.round(x.v / tb * 100) + '% do total', click: () => pega(x.q) }, x.v / tb > .09 ? Math.round(x.v / tb * 100) + '%' : ''))),
        h('div.dn-leg', { role: 'group', 'aria-label': 'Filtrar por tipo de gasto' }, partes.map(x => h('button', { type: 'button', id: 'dnk' + x.q, 'aria-pressed': String(cat === x.q), disabled: !x.v && cat !== x.q, click: () => pega(x.q) }, sw(x.q), x.n + ' ', h('b', null, V(x.v))))),
        h('div.dn-ctl', null, h('p.legm', { role: 'status' }, cat || dia ? [[cat && NOME[cat], dia && 'Dia ' + br(dia)].filter(Boolean).join(', ') + ': ', h('b', null, V(f)), '. ', bt('Limpar filtro', () => vai('', ''), 'lk', { id: 'dnL' })] : 'Toque em um tipo ou em um dia para filtrar tudo.'),
          h('div.fil', { role: 'group', 'aria-label': 'Conta para quantas pessoas' }, [['Uma pessoa', false], ['Casal', true]].map(([n, v]) => bt(n, () => { casal = v; A.redesenha(); }, 'q', { id: 'dnp' + +v, 'aria-pressed': String(casal === v) })))));

      // Números de cima
      const naV = T.filter(x => x.d && (!cat || x.cat === cat)), porDia = dias.map(d => ({ d, v: soma(doDia(d).filter(x => !cat || x.cat === cat)) })), caro = porDia.reduce((a, x) => x.v > a.v ? x : a, porDia[0]), antes = soma(T.filter(x => !x.d && (!cat || x.cat === cat)));
      const num = (n, v, x) => h('div', null, h('span', null, n), h('b', null, v), h('small', null, x));
      const nums = h('div.dn-num', null, num(cat || dia ? [cat && NOME[cat], dia && 'Dia ' + br(dia)].filter(Boolean).join(', ') : 'Total da viagem', V(f), Math.round(f / tot * 100) < 100 ? Math.round(f / tot * 100) + '% do total' : casal ? 'para o casal' : 'por pessoa'), num('Média por dia lá', V(soma(naV) / dias.length), 'sem voo nem documento'), num('Dia mais caro', caro.v ? V(caro.v) : 'Nenhum', caro.v ? br(caro.d) + ', ' + sem(caro.d) : ''), num('Antes de embarcar', V(antes), antes ? 'voo, documento, chip e seguro' : 'nada deste tipo'));

      // Cascata: cada tipo começa onde o anterior parou
      let ac = 0; const cas = partes.filter(x => x.v).map(x => { const y = { ...x, a: ac }; ac += x.v; return y; }), mostraCofre = !RO && !casal && !cat && !dia && tem > 0, fim = ac || 1;
      const linha = (n, a, v, cl, extra, p) => h(p ? 'button.dn-r' : 'div.dn-r', { type: p && 'button', ...p }, h('span', null, extra, n), h('span.dn-tr', { 'aria-hidden': 'true' }, h('i.' + cl, { style: '--a:' + a / fim * 100 + '%;--w:' + v / fim * 100 + '%' })), h('b', null, V(v)));
      const cascata = h('section', null, h('h2', null, dia ? 'Como chega ao gasto do dia ' + br(dia) : 'Como chega ao total'), h('div.dn-cas', null, cas.map(x => linha(x.n, x.a, x.v, 'c-' + x.q, sw(x.q), { id: 'dnc' + x.q, 'aria-pressed': String(cat === x.q), class: 'dn-r' + (cat && cat !== x.q ? ' fraco' : ''), 'data-tip': x.n + '|' + V(x.v) + '|Soma até aqui: ' + V(x.a + x.v), click: () => pega(x.q) })), linha(dia ? 'Total do dia' : 'Total', 0, fim, 'dn-tot', null),
        mostraCofre && [linha('Já guardou', Math.max(0, tot - tem), Math.min(tem, tot), 'dn-ok', null), tem < tot && linha('Falta', 0, tot - tem, 'dn-fal', null)]));

      // Colunas por dia, empilhadas por tipo
      const cd = usa.filter(([q]) => T.some(x => x.cat === q && x.d)), mx = Math.max(1, ...dias.map(d => soma(doDia(d)))), ps = passo(mx * k) / k, topo = Math.ceil(mx / ps) * ps, eixo = []; for (let y = 0; y <= topo + 1; y += ps) eixo.push(y);
      const colunas = h('section', null, h('h2', null, 'Quanto custa cada dia'), h('p.g', null, 'Hotel, comida, transporte e atrações. O voo e os documentos são pagos antes. Toque em um dia para abrir.'),
        h('div.dn-dias', null, h('div.dn-gr', { 'aria-hidden': 'true' }, eixo.map(y => h('i', { style: '--y:' + y / topo * 100 + '%' }, h('span', null, limpo(y * k))))),
          h('div.dn-cols', { role: 'group', 'aria-label': 'Gasto de cada dia' }, dias.map(d => { const i = doDia(d), s = soma(i); return h('button.dn-c' + (dia && dia !== d ? '.fraco' : ''), { type: 'button', id: 'dnd' + d, 'aria-pressed': String(dia === d), 'aria-label': br(d) + ', ' + sem(d) + ': ' + V(s), 'data-tip': br(d) + ', ' + sem(d) + '|' + V(s) + '|' + cd.map(([q, n]) => [n, soma(i.filter(x => x.cat === q))]).filter(x => x[1]).map(x => x[0] + ' ' + V(x[1])).join('|'), click: () => pegaD(d) },
            h('span.dn-st', { style: '--h:' + s / topo * 100 + '%' }, (dia ? dia === d : s === mx) && h('em', null, limpo(s * k)), cd.map(([q]) => { const v = soma(i.filter(x => x.cat === q)); return v > 0 && h('i.c-' + q + (cat && cat !== q ? '.fraco' : ''), { style: '--v:' + v }); })), h('small', null, d.slice(8))); }))),
        h('p.dn-lg', null, cd.map(([q, n]) => h('span', null, sw(q), n))));

      // Curva do acumulado
      const curva = () => {
        const W = Math.min(1040, Math.max(280, A.largura())), Hh = 260, m = { l: 52, r: 16, t: 26, b: 30 }, pts = [{ n: 'Antes', v: antes }], ff = dia ? dias.indexOf(dia) + 1 : -1; porDia.forEach(x => pts.push({ n: br(x.d), d: x.d, v: pts[pts.length - 1].v + x.v }));
        const top = pts[pts.length - 1].v || 1, guarda = mostraCofre && tem < tot * 1.15, p = passo(top * k) / k, my = Math.max(Math.ceil(Math.max(top, guarda ? tem : 0) / p) * p, p), X = i => m.l + (W - m.l - m.r) * i / (pts.length - 1), Y = v => Hh - m.b - (Hh - m.t - m.b) * v / my, cam = pts.map((q, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(q.v).toFixed(1)).join(''), g = []; for (let y = 0; y <= my + 1; y += p) g.push(y);
        const cada = Math.ceil(pts.length / (W / 58)), mira = S('g', { class: 'dn-mira', visibility: 'hidden' }, S('line', { y1: m.t, y2: Hh - m.b }), S('circle', { r: 5 })), t = (x, y, s, a, cl) => { const n = S('text', { x, y, 'text-anchor': a || 'middle', class: cl || '' }); n.textContent = s; return n; };
        const poe = i => { mira.setAttribute('visibility', 'visible'); mira.firstChild.setAttribute('x1', X(i)); mira.firstChild.setAttribute('x2', X(i)); mira.lastChild.setAttribute('cx', X(i)); mira.lastChild.setAttribute('cy', Y(pts[i].v)); };
        const sv = S('svg', { class: 'dn-cur c-' + (cat || 'tudo'), viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, role: 'img', 'aria-label': 'Gasto acumulado: ' + V(antes) + ' antes de embarcar e ' + V(top) + ' no último dia' }, g.map(y => [S('line', { x1: m.l, x2: W - m.r, y1: Y(y), y2: Y(y), class: 'dn-g' }), t(m.l - 8, Y(y) + 5, limpo(y * k), 'end')]).flat(),
          S('path', { d: cam + 'L' + X(pts.length - 1) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z', class: 'dn-ar' }), guarda ? [S('line', { x1: m.l, x2: W - m.r, y1: Y(tem), y2: Y(tem), class: 'dn-ref' }), t(m.l + 6, Y(tem) - 7, 'Já guardou ' + rs(tem), 'start', 'dn-f')] : null, S('path', { d: cam, class: 'dn-li' }), S('circle', { cx: X(pts.length - 1), cy: Y(top), r: 5, class: 'dn-pt' }), t(W - m.r, Y(top) - 12, V(top), 'end', 'dn-f'), pts.map((q, i) => (i % cada === 0 && (i === pts.length - 1 || pts.length - 1 - i >= cada) || i === pts.length - 1) ? t(X(i), Hh - 8, i ? q.n.slice(0, 2) : q.n, i ? (i === pts.length - 1 ? 'end' : 'middle') : 'start') : null), mira);
        if (ff > 0) poe(ff);
        const anda = e => { const r = sv.getBoundingClientRect(), i = Math.max(0, Math.min(pts.length - 1, Math.round(((e.clientX - r.left) * W / r.width - m.l) / (W - m.l - m.r) * (pts.length - 1)))); poe(i); sv.dataset.tip = (i ? 'Até ' + pts[i].n : 'Antes de embarcar') + '|' + V(pts[i].v) + (i ? '|No dia: ' + V(pts[i].v - pts[i - 1].v) : ''); };
        sv.addEventListener('pointermove', anda); sv.addEventListener('pointerdown', anda); sv.addEventListener('pointerleave', () => { if (ff > 0) poe(ff); else mira.setAttribute('visibility', 'hidden'); }); return sv;
      };
      const acum = h('section', null, h('h2', null, cat ? 'Curva do gasto com ' + NOME[cat].toLowerCase() : 'Curva do gasto, dia a dia'), h('p.g', null, 'Soma de tudo o que já saiu até cada dia.'), curva());

      // Atrações: o que pesa, o que ficou de fora e o que ainda não tem preço
      const lg = A.lugares(), pg = lg.filter(x => x.p > 0).sort((a, b) => b.p - a.p), den = pg.filter(x => x.d), sd = pg.filter(x => !x.d), semP = lg.filter(x => x.d && x.semPreco), gra = lg.filter(x => x.d && !x.p && !x.semPreco).length, mp = Math.max(1, ...pg.map(x => x.p));
      const at1 = x => h('li' + ((cat && cat !== 'atr') || (dia && x.d !== dia) ? '.fraco' : ''), null, h(x.id ? 'button.dn-a' : 'div.dn-a', { type: x.id && 'button', id: x.id && 'dna' + x.id, click: x.id && (e => A.abre(x.id, e.currentTarget)) }, x.id ? foto(x.id, '') || h('span.sf', { 'aria-hidden': 'true' }, x.n[0]) : null, h('span', null, h('span', null, x.n || 'Atração', x.d && h('small', null, br(x.d) + ', ' + sem(x.d))), h('span.dn-tr', { 'aria-hidden': 'true' }, h('i' + (x.d ? '.c-atr' : '.dn-fal'), { style: '--a:0%;--w:' + x.p / mp * 100 + '%' }))), h('b', null, V(x.p * c.cambio), h('small', null, A.lib(x.p * k)))));
      const atracoes = h('section', null, h('h2', null, 'Quanto custa cada atração'), den.length ? h('ul.dn-at', null, den.map(at1)) : h('p', null, 'Nenhuma atração paga com dia marcado.'), gra > 0 && h('p', null, h('b', null, gra + ' lugares do roteiro não cobram entrada.')),
        sd.length > 0 && [h('h3', null, 'Se você incluir'), h('p.g', null, 'Têm preço, mas estão sem dia. Não entram no total.'), h('ul.dn-at', null, sd.map(at1))],
        semP.length > 0 && h('p.aviso', null, 'Falta o preço de ' + semP.map(x => x.n).join(', ') + '. O total ainda sobe quando você descobrir.'));

      // Cada tipo aberto: como a conta foi feita, com a escolha virando gráfico
      const niv = (id, op, cfg, val) => { const vs = op.map((_, i) => soma(A.conta({ [cfg]: i }).l.filter(x => x.cat === (cfg === 'hotel' ? 'hotel' : 'comida')))), mv = Math.max(...vs); return h('div.dn-cas.dn-ni', { role: 'group', 'aria-label': 'Escolher nível' }, op.map((n, i) => h(RO ? 'div.dn-r' : 'button.dn-r', { type: !RO && 'button', id: id + i, 'aria-pressed': RO ? null : String(val === i), click: !RO && (() => A.poe({ [cfg]: i })) }, h('span', null, n), h('span.dn-tr', { 'aria-hidden': 'true' }, h('i.' + (val === i ? 'c-' + cfg : 'dn-fal'), { style: '--a:0%;--w:' + vs[i] / mv * 100 + '%' })), h('b', null, V(vs[i]))))); };
      const Lb = v => A.lib(v), H = o.hotel[c.hotel], C = o.comida[c.comida], grupos = q => { const g = new Map(); T.filter(x => x.cat === q).forEach(x => { const y = g.get(x.n) || { n: x.n, q: 0, v: 0 }; y.q++; y.v += x.v; g.set(x.n, y); }); return [...g.values()]; };
      const conta = q => h('ul.dn-ct', null, grupos(q).map(x => h('li', null, h('span', null, x.n, x.q > 1 && h('small', null, x.q + ' vezes ' + V(x.v / x.q))), h('b', null, V(x.v)))));
      const dentro = { voo: () => [conta('voo'), nota('voo')], hotel: () => [!RO && h('p', null, 'Toque em um nível para trocar.'), niv('ho', o.hotel.map(x => x[0]), 'hotel', c.hotel), h('p', null, 'Quarto de casal a ' + Lb(H[1]) + ' por noite em Londres' + (nE ? ' e ' + Lb(H[2]) + ' em Edimburgo' : '') + '. Aqui entra ' + (casal ? 'o quarto inteiro.' : 'a metade, a sua parte.')), conta('hotel'), (D2.hotEx || [])[c.hotel] && h('p', null, D2.hotEx[c.hotel]), nota('hotel')],
        comida: () => [!RO && h('p', null, 'Toque em um nível para trocar.'), niv('co', o.comida.map(x => x[0]), 'comida', c.comida), h('p', null, Lb(C[1]) + ' por pessoa por dia.'), conta('comida'), nota('comida')], transp: () => [conta('transp'), nota('transp')], atr: () => [conta('atr'), nota('atr')], doc: () => [conta('doc'), nota('doc')], extra: () => [conta('extra')] };
      const abertos = h('section', null, h('h2', null, 'O que tem dentro de cada gasto'), usa.filter(([q]) => !cat || q === cat).map(([q, n]) => { const id = 'dnx' + q; return h('details.dn-x', { id, open: cat === q || aberto.has(q) }, h('summary', null, sw(q), h('span', null, n), h('b', null, V(soma(T.filter(x => x.cat === q))))), h('div', null, dentro[q]())); }));
      abertos.addEventListener('click', e => { const s = e.target.closest('summary'); if (!s) return; const q = s.parentNode.id.slice(3); if (s.parentNode.open) aberto.delete(q); else aberto.add(q); });

      // Tabela: por dia, ou item por item quando há filtro
      const tabela = h('section', null, h('h2', null, cat || dia ? 'Item por item' : 'Tabela por dia'), h('div.dn-tb', { tabindex: '0', role: 'region', 'aria-label': 'Tabela de gastos' }, cat || dia
        ? h('table', null, h('thead', null, h('tr', null, ['Dia', 'O quê', 'Libras', 'Reais'].map((x, i) => h('th' + (i > 1 ? '.n' : ''), { scope: 'col' }, x)))), h('tbody', null, [...F].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0).map(x => h('tr', null, h('td', null, x.d ? br(x.d) : 'Sem dia'), h('td', null, x.n), h('td.n', null, Lb(Math.round(x.v * k / c.cambio * 100) / 100)), h('td.n', null, limpo(x.v * k))))), h('tfoot', null, h('tr', null, h('th', { colspan: 2, scope: 'row' }, 'Total'), h('td.n', null, Lb(Math.round(f * k / c.cambio))), h('td.n', null, limpo(f * k)))))
        : h('table', null, h('thead', null, h('tr', null, ['Dia', ...cd.map(x => x[1]), 'Total'].map((x, i) => h('th' + (i ? '.n' : ''), { scope: 'col' }, x)))), h('tbody', null, dias.map(d => { const i = doDia(d); return h('tr', null, h('th', { scope: 'row' }, br(d) + ', ' + sem(d)), cd.map(([q]) => { const v = soma(i.filter(x => x.cat === q)); return h('td.n', null, v ? limpo(v * k) : '0'); }), h('td.n', null, h('b', null, limpo(soma(i) * k)))); })), h('tfoot', null, h('tr', null, h('th', { scope: 'row' }, 'Na viagem'), cd.map(([q]) => h('td.n', null, limpo(soma(T.filter(x => x.cat === q && x.d)) * k))), h('td.n', null, limpo(soma(T.filter(x => x.d)) * k)))))), h('p.g', null, 'Valores em reais, ' + (casal ? 'para o casal.' : 'por pessoa.')));

      const raiz = h('div.dn', null, blocos, nums, h('div.dn-2', null, cascata, colunas), acum, atracoes, abertos, tabela), tip = h('div.dn-tip', { hidden: true, 'aria-hidden': 'true' }); raiz.append(tip);
      const some = () => { tip.hidden = true; }, segue = e => { const a = e.target.closest('[data-tip]'); if (!a || !raiz.contains(a)) { some(); return; } const [x, ...r] = a.dataset.tip.split('|'); tip.replaceChildren(h('b', null, r[0]), h('span', null, x), ...r.slice(1).map(y => h('small', null, y))); tip.hidden = false; const w = tip.offsetWidth, q = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX + 14)) + 'px'; tip.style.top = (e.clientY - q - 14 < 8 ? e.clientY + 18 : e.clientY - q - 14) + 'px'; };
      raiz.addEventListener('pointermove', segue); raiz.addEventListener('pointerleave', some); raiz.addEventListener('click', some);
      return raiz;
    }
    return { tela, solta() { cat = ''; dia = ''; } };
  }
  window.LondresDinheiro = { cria, itens, soma, CAT };
})();
