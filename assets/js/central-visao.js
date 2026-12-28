// Metas e Dinheiro em versão limpa. Uma régua do ano que a pessoa arrasta e o caminho do dinheiro no mês.
// Só faz conta com o que o dono digita. Não é recomendação de investimento. Arquivo público e sem nenhum dado.
(function (raiz) {
  'use strict';
  const rs = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR'), MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  // Quanto da meta deveria estar pronto no dia i do ano (0 a 364), em passos inteiros.
  // Prova com data marcada conta a partir da data dela, mesmo que a divisão igual do ano peça menos.
  const diaDo = t => { const [a, b, c] = t.split('-').map(Number); return Math.round((Date.UTC(a, b - 1, c) - Date.UTC(2027, 0, 1)) / 864e5); };
  const devia = (g, i) => { const de = g.de || 0, reta = Math.floor((g.ate - de) * (i + 1) / 365 + 1e-9), provas = (g.prazo || []).filter(p => /^prova\b/i.test(p[1]) && diaDo(p[0]) >= 0 && diaDo(p[0]) <= i).length; return Math.min(g.ate, de + Math.max(reta, provas)); };
  const parte = (g, v) => Math.max(0, Math.min(1, (v - (g.de || 0)) / ((g.ate - (g.de || 0)) || 1)));
  // Entra, sai, guarda e o que sobra. "guarda" é o que os cofres pedem por mês.
  const fluxo = (l, cofres) => { const so = t => l.filter(x => x.t === t && x.v > 0), s = a => a.reduce((n, x) => n + x.v, 0), entra = so('e'), sai = so('s').sort((a, b) => b.v - a.v), g = cofres.filter(x => x.v > 0), te = s(entra), ts = s(sai), tg = s(g); return { entra, sai, guarda: g, te, ts, tg, livre: te - ts - tg }; };
  // Juros por mês, com o rendimento acima da inflação que a pessoa digitou
  const cresce = (p, a, t, m) => { const i = Math.pow(1 + t / 100, 1 / 12) - 1; return i ? p * Math.pow(1 + i, m) + a * (Math.pow(1 + i, m) - 1) / i : p + a * m; };
  const API = { devia, parte, fluxo, cresce };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  const s = (...a) => raiz.CentralCenas.s(...a), S = { dia: null, sel: '', ano: 60 };
  let NT = 121; // riscos da régua: um a cada três dias, ou a cada seis no celular
  const riscos = (a, b) => { let d = ''; for (let i = a; i < b; i++) d += 'M' + ((i + .5) / NT * 1000).toFixed(1) + ' 0V10'; return d; };

  function metas(o) {
    const { h, bt, D, M, hoje, val, salva, chegadas, abre } = o, ANO = 2027, d0 = Date.UTC(ANO, 0, 1), dia = diaDo;
    const agora = dia(hoje), base = Math.max(0, Math.min(364, agora)), antes = agora < 0, iso = i => new Date(d0 + i * 864e5).toISOString().slice(0, 10), nome = i => { const t = iso(i); return +t.slice(8) + ' de ' + MES[+t.slice(5, 7) - 1]; };
    // Antes do ano começar, a régua abre no fim do primeiro trimestre: o primeiro ponto em que o plano cobra algo
    const casa = antes ? 89 : base; if (S.dia == null) S.dia = casa; NT = innerWidth < 720 ? 61 : 121;
    const noDia = () => !antes && S.dia === base;
    const data = h('p.vzD', { 'aria-hidden': 'true' }), diz = h('p.vzS', { role: 'status' }), prox = h('ul.vzP', null);
    const trilhos = D.metas.map(g => {
      const v = val(g), feito = Math.round(parte(g, v) * NT), pf = s('path', { d: riscos(0, feito), class: 'f' }), pd = s('path', { class: 'd' }), pr = s('path', { class: 'r' }), pede = h('span'), passo = h('p.vzQ');
      const muda = n => salva('g_' + g.id, { ...M['g_' + g.id], v: Math.max(g.de || 0, Math.min(g.ate, v + n)), at: hoje });
      const no = h('article.vzT', null,
        h('div.vzN', null, h('h2', null, g.c || g.n), h('p', null, g.m)),
        h('div.vzR', null, s('svg', { viewBox: '0 0 1000 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, pr, pd, pf), (g.prazo || []).filter(p => dia(p[0]) >= 0 && dia(p[0]) < 365).map(p => h('i', { style: 'left:' + (dia(p[0]) / 365 * 100).toFixed(2) + '%', title: p[1] + ', ' + nome(dia(p[0])) }))),
        h('div.vzV', null, h('p', null, h('b', null, String(v)), ' de ' + g.ate + (g.u || '')), pede, h('div', null, bt('−', () => muda(-1), 'vzB', { id: 'vm' + g.id, 'aria-label': 'Tirar 1 de ' + (g.c || g.n) }), bt('+', () => muda(1), 'vzB', { id: 'vp' + g.id, 'aria-label': 'Somar 1 em ' + (g.c || g.n) }))),
        passo);
      return { no, pinta: () => { const q = devia(g, S.dia), a = Math.round(parte(g, q) * NT); pd.setAttribute('d', riscos(feito, Math.max(feito, a))); pr.setAttribute('d', riscos(Math.max(feito, a), NT)); pede.textContent = v >= g.ate ? 'Meta cumprida' : q <= v ? 'No ritmo' : (q - v === 1 ? 'Falta ' : 'Faltam ') + (q - v) + (g.u || ''); pede.className = q > v ? 'falta' : ''; passo.textContent = (g.q || [])[Math.floor(+iso(S.dia).slice(5, 7) / 3.01)] || ''; } };
    });
    const pinta = () => {
      const t = iso(S.dia), r = trilhos.length; data.replaceChildren(h('b', null, String(+t.slice(8))), h('span', null, MES[+t.slice(5, 7) - 1]));
      faixa.style.setProperty('--x', S.dia / 364); trilhos.forEach(x => x.pinta());
      const f = D.metas.filter(g => devia(g, S.dia) > val(g)).length;
      diz.textContent = noDia() ? (f ? f + ' de ' + r + ' metas pedem atenção hoje.' : 'Tudo no ritmo hoje.') : antes && S.dia === casa ? 'O que o plano pede até o fim de março. Arraste a régua para ver outra data.' : 'Em ' + nome(S.dia) + (f ? ', ' + f + ' de ' + r + ' metas já pedem mais do que você tem hoje.' : ', nada além do que você já tem.');
      const l = chegadas.filter(x => !x.tri && x.d >= (S.dia === casa ? hoje : t)).slice(0, 4), tri = chegadas.filter(x => x.tri && x.d >= t).slice(0, 4);
      prox.replaceChildren(...(l.length || tri.length ? (l.length ? l : tri).map(x => h('li', null, h('b', null, x.d.slice(8) + ' ' + MES[+x.d.slice(5, 7) - 1]), h('span', null, x.t))) : [h('li', null, h('span', null, 'Nada marcado depois desta data.'))]));
      ra.setAttribute('aria-valuetext', nome(S.dia)); volta.hidden = S.dia === casa;
    };
    const ra = h('input', { type: 'range', id: 'vzr', min: 0, max: 364, step: 1, value: S.dia, 'aria-label': 'Dia do ano' });
    ra.addEventListener('input', () => { S.dia = +ra.value; pinta(); });
    const volta = bt(antes ? 'Voltar para março' : 'Voltar para hoje', () => { S.dia = casa; ra.value = casa; pinta(); ra.focus({ preventScroll: true }); }, 'lk', { id: 'vzh' });
    const faixa = h('div.vzF', null, h('div.vzM', { 'aria-hidden': 'true' }, MES.map(m => h('span', null, m))), trilhos.map(x => x.no), h('div.vzL', { 'aria-hidden': 'true' }), ra);
    pinta();
    return h('div.vz', null, h('header.vzH', null, h('div', null, h('h1', null, 'Metas de ' + ANO), diz, volta), data), faixa,
      h('div.vzG', { 'aria-hidden': 'true' }, h('span.f', null, 'Feito'), h('span.d', null, 'Pedido até a data'), h('span.p', null, 'Prazo')),
      h('section.vzC', null, h('h2', null, 'O que vem depois'), prox), h('div.row', null, bt('Ver meu dinheiro', () => abre('dinheiro'), '', { id: 'vzd' })));
  }

  function dinheiro(o) {
    const { h, bt, det, D, M, hoje, salva, redesenha, CF, patrimonio } = o, m = M.mes_dinheiro || {}, L = m.l || [], cof = CF.lista(D, M), F = fluxo(L, cof.map(c => ({ id: c.k, n: c.n, v: CF.conta(c, hoje).mes, c: 1 })));
    const grava = l => salva('mes_dinheiro', { l, at: hoje }), estreito = innerWidth < 720;
    const linha = (id, x) => h('form.vzI', { id: 'fvz_' + id }, h('p', null, h('label', { for: 'vn' + id }, 'Nome'), h('input', { type: 'text', id: 'vn' + id, maxlength: 40, autocomplete: 'off', value: x.n || '' })), h('p', null, h('label', { for: 'vv' + id }, 'Por mês (R$)'), h('input', { type: 'text', id: 'vv' + id, inputmode: 'decimal', autocomplete: 'off', value: x.v ? String(x.v).replace('.', ',') : '' })), !x.id && h('p', null, h('label', { for: 'vt' + id }, 'Tipo'), h('select', { id: 'vt' + id }, h('option', { value: 's' }, 'Sai'), h('option', { value: 'e' }, 'Entra'))), h('div.row', null, h('button', null, x.id ? 'Salvar' : 'Somar'), x.id && bt('Tirar', () => { S.sel = ''; grava(L.filter(y => y.id !== x.id)); }, 'lk', { id: 'vx' + id })));

    // Caminho do dinheiro: entradas, o mês e para onde vai
    const desenho = () => {
      const W = estreito ? 360 : 1040, dir = [...F.sai.map(x => ({ ...x, k: 's' })), ...F.guarda.map(x => ({ ...x, k: 'g' })), ...(F.livre > 0 ? [{ id: 'livre', n: 'Livre', v: F.livre, k: 'l' }] : [])], tot = Math.max(F.te, F.ts + F.tg), V = 12, MIN = 34, esc = (estreito ? 210 : 230) / tot;
      const alt = dir.map(x => x.v * esc), pos = []; let c = 10; alt.forEach((a, i) => { const caixa = Math.max(a, MIN - V); pos[i] = c + (caixa - a) / 2; c += caixa + V; });
      const hm = tot * esc, H = Math.max(c - V + 10, hm + 20), sobra = (H - (c - V + 10)) / 2, x0 = estreito ? 0 : 190, xm = estreito ? 70 : 430, x1 = estreito ? 172 : 760, ym = (H - hm) / 2, no = [];
      const fita = (xa, ya, ha, xb, yb, hb) => { const c = (xa + xb) / 2; return 'M' + [xa, ya].join(' ') + 'C' + [c, ya, c, yb, xb, yb].join(' ') + 'V' + (yb + hb) + 'C' + [c, yb + hb, c, ya + ha, xa, ya + ha].join(' ') + 'Z'; };
      let y = ym + (hm - F.te * esc) / 2, e = F.entra.length > 1 ? 8 : 0, yy = y - e * (F.entra.length - 1) / 2, z = y;
      F.entra.forEach(x => { const a = x.v * esc; no.push(s('path', { d: fita(x0 + 8, yy, a, xm, z, a), class: 'e' }), s('rect', { x: x0, y: yy, width: 8, height: a, rx: 4, class: 'ne' })); if (!estreito) no.push(s('text', { x: x0 - 14, y: yy + a / 2 - 3, 'text-anchor': 'end' }, x.n), s('text', { x: x0 - 14, y: yy + a / 2 + 17, 'text-anchor': 'end', class: 'v' }, rs(x.v))); yy += a + e; z += a; });
      let q = ym;
      dir.forEach((x, i) => { const a = alt[i], b = pos[i] + sobra, on = S.sel === x.id, g = s('g', { class: 'para ' + x.k + (S.sel && !on ? ' apaga' : '') }, s('path', { d: fita(xm + 8, q, a, x1, b, a) }), s('rect', { x: x1, y: b, width: 8, height: Math.max(2, a), rx: Math.min(4, a / 2) }), s('text', { x: x1 + 20, y: b + a / 2 + (estreito ? -2 : 6) }, x.n), s('text', { x: estreito ? x1 + 20 : W, y: b + a / 2 + (estreito ? 14 : 6), 'text-anchor': estreito ? 'start' : 'end', class: 'v' }, rs(x.v))); g.addEventListener('click', () => { S.sel = on ? '' : x.id; redesenha(); }); no.push(g); q += a; });
      no.push(s('rect', { x: xm, y: ym, width: 8, height: hm, rx: 4, class: 'nm' }));
      return s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'vzK' + (estreito ? ' es' : ''), role: 'img', 'aria-label': 'Entram ' + rs(F.te) + ', saem ' + rs(F.ts) + ', vão para os cofres ' + rs(F.tg) + (F.livre >= 0 ? ', sobram ' : ', faltam ') + rs(Math.abs(F.livre)) }, no);
    };
    const sel = [...F.entra, ...F.sai].find(x => x.id === S.sel), selC = F.guarda.find(x => x.id === S.sel);
    const vazio = () => h('form.vzE', { id: 'fvz_ini' }, h('h2', null, 'Comece com o que você já sabe'), h('p', null, 'Preencha só o que lembrar. O desenho aparece na hora e você corrige depois.'), h('div.vzEg', null, [['Salário líquido', 'e'], ['Moradia', 's'], ['Mercado', 's'], ['Transporte', 's'], ['Saúde e treino', 's'], ['Lazer', 's'], ['Assinaturas', 's']].map(([n, t], i) => h('p', null, h('label', { for: 'vi' + i }, n + (t === 'e' ? ' (entra)' : '')), h('input', { type: 'text', id: 'vi' + i, inputmode: 'decimal', autocomplete: 'off', placeholder: 'R$ por mês', 'data-n': n, 'data-t': t })))), h('button', null, 'Ver para onde vai'));

    // Um anel de riscos por cofre
    const anel = p => { let a = '', b = ''; for (let i = 0; i < 60; i++) { const t = (i * 6 - 90) * Math.PI / 180, l = 'M' + (50 + 37 * Math.cos(t)).toFixed(2) + ' ' + (50 + 37 * Math.sin(t)).toFixed(2) + 'L' + (50 + 47 * Math.cos(t)).toFixed(2) + ' ' + (50 + 47 * Math.sin(t)).toFixed(2); if (i < Math.round(p * 60)) a += l; else b += l; } return s('svg', { viewBox: '0 0 100 100', class: 'vzA', role: 'img', 'aria-label': Math.round(p * 100) + '% guardado' }, s('path', { d: b || 'M0 0', class: 'r' }), s('path', { d: a || 'M0 0', class: 'f' }), s('text', { x: 50, y: 58, 'text-anchor': 'middle' }, Math.round(p * 100) + '%')); };
    const campos = (id, c) => h('div.vzEg', null, h('p', null, h('label', { for: 'cn' + id }, 'Para quê'), h('input', { type: 'text', id: 'cn' + id, maxlength: 60, autocomplete: 'off', value: c.n || '' })), h('p', null, h('label', { for: 'ca' + id }, 'Quanto custa (R$)'), h('input', { type: 'text', id: 'ca' + id, inputmode: 'decimal', autocomplete: 'off', value: c.alvo ? String(c.alvo).replace('.', ',') : '' })), h('p', null, h('label', { for: 'cd' + id }, 'Até quando'), h('input', { type: 'month', id: 'cd' + id, value: (c.ate || '').slice(0, 7), min: hoje.slice(0, 7), placeholder: 'AAAA-MM' })));
    const cofre = c => { const x = CF.conta(c, hoje), { k, i, ...cru } = c;
      return h('article.vzO' + (S.sel === c.k ? '.on' : ''), { id: 'co' + c.k }, anel(x.p), h('div', null, h('h3', null, c.n), c.alvo ? h('p', null, rs(c.tem || 0) + ' de ' + rs(c.alvo)) : h('p', null, 'Falta dizer quanto custa.'), c.alvo > 0 && h('p.vzOm', null, !x.falta ? 'Cofre cheio.' : x.m ? [h('b', null, rs(x.mes)), ' por mês até ' + MES[+c.ate.slice(5, 7) - 1] + ' de ' + c.ate.slice(0, 4)] : 'Ponha uma data para saber quanto guardar.'), c.obs && h('p.g', null, c.obs),
        c.alvo > 0 && x.falta > 0 && h('form.l', { id: 'fcfg_' + c.k }, h('input', { type: 'text', id: 'cg' + c.k, inputmode: 'decimal', autocomplete: 'off', placeholder: 'R$', 'aria-label': 'Quanto guardou para ' + c.n }), h('button', null, 'Guardei'))),
        det('cfe' + c.k, c.alvo ? 'Mudar este cofre' : 'Preencher este cofre', h('form', { id: 'fcfe_' + c.k }, campos(c.k, c), h('p', null, h('label', { for: 'ct' + c.k }, 'Já tenho guardado (R$)'), h('input', { type: 'text', id: 'ct' + c.k, inputmode: 'decimal', autocomplete: 'off', value: c.tem ? String(c.tem).replace('.', ',') : '' })), h('div.row', null, h('button', null, 'Salvar'), bt('Tirar este cofre', () => salva(c.k, { ...cru, at: hoje, del: true }), 'lk', { id: 'cx' + c.k }))))); };

    // Dez anos em uma linha
    const curva = () => { const q = M.conta || {}; if (q.p == null && !q.a) return h('p', null, 'Preencha quanto você tem e quanto guarda por mês para ver a curva.');
      const W = estreito ? 360 : 1040, H = estreito ? 220 : 260, f = i => cresce(q.p || 0, q.a || 0, q.t || 0, i), mx = Math.max(f(120), f(0), 1) * 1.08, X = i => i / 120 * (W - 12) + 6, Y = v => H - 26 - v / mx * (H - 46), pt = [...Array(41)].map((_, i) => X(i * 3).toFixed(1) + ' ' + Y(f(i * 3)).toFixed(1)).join('L'), ln = s('line', { y1: 8, y2: H - 26, class: 'l' }), bo = s('circle', { r: 7, class: 'b' }), vl = h('b'), qd = h('span');
      const r = h('input', { type: 'range', id: 'vza', min: 0, max: 120, step: 1, value: S.ano, 'aria-label': 'Meses a partir de hoje' }), p = () => { const i = S.ano, v = f(i), t = i < 12 ? i + (i === 1 ? ' mês' : ' meses') : Math.floor(i / 12) + (i < 24 ? ' ano' : ' anos') + (i % 12 ? ' e ' + i % 12 + (i % 12 === 1 ? ' mês' : ' meses') : ''); ln.setAttribute('x1', X(i)); ln.setAttribute('x2', X(i)); bo.setAttribute('cx', X(i)); bo.setAttribute('cy', Y(v)); vl.textContent = rs(v); qd.textContent = i ? 'em ' + t : 'hoje'; r.setAttribute('aria-valuetext', (i ? 'Em ' + t : 'Hoje') + ': ' + rs(v)); };
      r.addEventListener('input', () => { S.ano = +r.value; p(); }); p();
      return h('div.vzU', null, h('p.vzUv', null, vl, qd), h('div.vzUg', null, s('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }, s('path', { d: 'M' + X(0) + ' ' + (H - 26) + 'L' + pt + 'L' + X(120) + ' ' + (H - 26) + 'Z', class: 'a' }), s('path', { d: 'M' + pt, class: 'c' }), [0, 2, 4, 6, 8, 10].map(a => s('text', { x: X(a * 12), y: H - 6, 'text-anchor': a === 0 ? 'start' : a === 10 ? 'end' : 'middle' }, String(+hoje.slice(0, 4) + a))), ln, bo), r), h('p.g', null, 'Em dinheiro de hoje, com o rendimento que você digitou. É conta, não promessa.')); };

    const temF = F.te > 0 && F.ts + F.tg > 0;
    return h('div.vz.vzdin', null,
      h('header.vzH', null, h('div', null, h('h1', null, 'Meu dinheiro'), h('p.vzS', { role: 'status' }, !L.length ? 'Uma tela para responder: para onde vai e quanto sobra.' : F.livre >= 0 ? 'Livre por mês, depois das contas e dos cofres.' : 'Falta por mês para caber tudo. Mude um gasto ou a data de um cofre.'), m.ex && h('p.vzX', null, 'Números de exemplo.')), L.length > 0 && h('p.vzD.din' + (F.livre < 0 ? '.neg' : ''), null, h('b', null, rs(Math.abs(F.livre))))),
      L.length ? [h('section.vzC.cheio', null, h('div.vzTr', null, [['Entra', F.te], ['Sai', F.ts], ['Guarda', F.tg]].map(([n, v]) => h('p', null, h('span', null, n), h('b', null, rs(v))))), temF && desenho(), sel ? h('div.vzEd', null, h('h3', null, sel.n), linha(sel.id, sel)) : selC ? h('p', null, 'Este valor vem do cofre ' + selC.n + ', logo abaixo.') : h('p.g', null, 'Toque em um caminho para destacar e mudar.')),
        det('vzm', 'Somar ou mudar um valor', linha('novo', {}), h('div.vzLi', null, [...F.entra, ...F.sai].map(x => bt([h('span', null, x.n), h('b', null, (x.t === 'e' ? '+ ' : '− ') + rs(x.v))], () => { S.sel = x.id; redesenha(); const e = document.getElementById('vv' + x.id); if (e) { e.focus(); e.scrollIntoView({ block: 'center' }); } }, 'q', { id: 'vl' + x.id }))))] : vazio(),
      h('section', null, h('h2', null, 'Cofres'), h('div.vzOs', null, cof.map(cofre)), det('cfn', 'Criar um cofre', h('form', { id: 'fcfn' }, campos('novo', {}), h('button', null, 'Criar')))),
      h('section', null, h('h2', null, 'Daqui a dez anos'), curva(), det('vzp', 'Mudar os números da curva', patrimonio())),
      h('p.g', null, 'É só uma conta com o que você digita. Não movimenta dinheiro nem indica investimento. Os valores ficam no seu banco privado.'));
  }

  // Formulários do mês. Devolve true quando o formulário é daqui.
  function envia(id, o) {
    if (!id.startsWith('fvz_')) return false;
    const { $, M, hoje, salva, CF, abre } = o, m = M.mes_dinheiro || {}, L = (m.l || []).slice(), k = id.slice(4), n0 = Date.now().toString(36);
    if (k === 'ini') { const l = [...document.querySelectorAll('#fvz_ini input')].map((x, i) => ({ id: n0 + i, n: x.dataset.n, v: CF.num(x.value), t: x.dataset.t })).filter(x => x.v > 0); if (!l.length) { $('vi0').focus(); return true; } document.querySelectorAll('#fvz_ini input').forEach(x => { x.value = ''; }); salva('mes_dinheiro', { l, at: hoje }); return true; }
    const n = $('vn' + k).value.trim(), v = CF.num($('vv' + k).value); if (!n) { $('vn' + k).focus(); return true; } if (!v) { $('vv' + k).focus(); return true; }
    if (k === 'novo') { L.push({ id: n0, n, v, t: $('vtnovo').value }); $('vnnovo').value = ''; $('vvnovo').value = ''; abre('vzm', false); } else { const i = L.findIndex(x => x.id === k); if (i < 0) return true; L[i] = { ...L[i], n, v }; $('vn' + k).defaultValue = $('vn' + k).value; $('vv' + k).defaultValue = $('vv' + k).value; S.sel = ''; }
    salva('mes_dinheiro', { l: L, at: hoje }); return true;
  }
  raiz.CentralVisao = { ...API, metas, dinheiro, envia };
})(typeof window === 'undefined' ? globalThis : window);
