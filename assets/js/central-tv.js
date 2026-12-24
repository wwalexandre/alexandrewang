// Gestão diária: o painel da Central para TV. Usa o mesmo login e os mesmos dados de /central.
// O conteúdo pessoal fica só no banco. Aqui só entra texto genérico.
(() => {
  const sb = window.supabase.createClient('https://apezjjrpvlglaawvhqoo.supabase.co', 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', { auth: { persistSession: true, autoRefreshToken: true } });
  const $ = i => document.getElementById(i), CH = 'central_v3';
  const h = (t, p, ...c) => {
    const [a, ...k] = t.split('.'), n = document.createElement(a); if (k.length) n.className = k.join(' ');
    for (const [x, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (['click', 'change', 'submit'].includes(x)) n.addEventListener(x, v); else if (x === 'checked') n.checked = v; else n.setAttribute(x, v === true ? '' : v); }
    n.append(...c.flat(9).filter(x => x != null && x !== false)); return n;
  };
  const s = (t, p, ...c) => { const n = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in p) n.setAttribute(k, p[k]); n.append(...c.flat(9).filter(x => x != null && x !== false)); return n; };
  const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const dt = x => { const [a, b, c] = x.split('-'); return new Date(+a, b - 1, +c); }, hj = () => iso(new Date()), br = x => x.slice(8) + '/' + x.slice(5, 7);
  const dif = (a, b) => Math.round((dt(b) - dt(a)) / 864e5), W = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  let D = null, M = {}, A = {}, uid = '', cena = 'hoje', volta = null, anima = true, ultimo = hj();

  // Cada letra tem 31 casas, uma por dia do mês, como no quadro de gestão diária da fábrica
  const FORMA = {
    S: ['#######', '#', '#', '#', '#', '#', '#######', '......#', '......#', '......#', '......#', '......#', '#######'],
    Q: ['.#####.', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#...#.#', '#....##', '.######'],
    E: ['#######', '#', '#', '#', '#', '#', '#######', '#', '#', '#', '#', '#', '#######'],
    P: ['#######', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#######', '#', '#', '#', '#', '#'],
    C: ['#######', '#.....#', '#.....#', '#.....#', '#', '#', '#', '#', '#', '#.....#', '#.....#', '#.....#', '#######']
  };
  const casas = k => { const o = []; FORMA[k].forEach((l, y) => [...l].forEach((c, x) => { if (c === '#') o.push([x, y]); })); return o; };
  const LETRAS = [
    ['S', 'Saúde', 'Mexi o corpo ou descansei de verdade?'],
    ['Q', 'Qualidade', 'Treinei 15 minutos com atenção?'],
    ['E', 'Entrega', 'Fiz a tarefa principal do dia?'],
    ['P', 'Pessoas', 'Dei atenção a quem importa?'],
    ['C', 'Custo', 'Gastei dentro do combinado?']
  ];

  // ---------- Dados ----------
  const guarda = () => { try { const c = JSON.parse(localStorage.getItem(CH) || 'null') || {}; localStorage.setItem(CH, JSON.stringify({ ...c, uid, D, M: { ...c.M, ...M }, A, pend: c.pend || {} })); } catch (e) { /* sem espaço */ } };
  const st = t => { $('st').replaceChildren(h('span', null, t), h('span', null, h('a', { href: '/central/', style: 'color:inherit' }, 'Abrir a Minha Central'), ' ', document.fullscreenEnabled && h('a', { href: '#', style: 'color:inherit;margin-left:1rem', click: e => { e.preventDefault(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } }, 'Tela cheia'), h('a', { href: '#', id: 'rodar', style: 'color:inherit;margin-left:1rem', click: e => { e.preventDefault(); roda(!volta); } }, volta ? 'Parar de alternar' : 'Alternar telas'))); };
  async function baixa() {
    const tudo = [];
    for (let i = 0; ; i += 1000) { const { data, error } = await sb.from('central_docs').select('id,dados').order('id').range(i, i + 999); if (error) throw error; tudo.push(...data); if (data.length < 1000) break; }
    const n = {}; let c = null; for (const x of tudo) if (x.id === 'conteudo') c = x.dados; else if (x.id !== 'projetos') n[x.id] = x.dados;
    // Marcações que ainda não subiram valem mais que a cópia do banco
    try { const l = JSON.parse(localStorage.getItem(CH) || 'null'); if (l && l.uid === uid) for (const k in l.pend || {}) if (l.M[k]) n[k] = l.M[k]; } catch (e) { /* nada */ }
    D = c; M = n; const { data: ap } = await sb.from('central_apps').select('app,resumo'); if (ap) A = Object.fromEntries(ap.map(x => [x.app, x.resumo || {}])); if (D) guarda();
  }
  async function salva(id, v) {
    M[id] = v;
    try { const c = JSON.parse(localStorage.getItem(CH) || 'null') || {}; c.pend = { ...c.pend, [id]: Date.now() + Math.random() }; c.M = { ...c.M, [id]: v }; localStorage.setItem(CH, JSON.stringify(c)); } catch (e) { /* sem espaço */ }
    anima = false; desenha(); await envia();
  }
  async function envia() {
    let c = null; try { c = JSON.parse(localStorage.getItem(CH) || 'null'); } catch (e) { /* nada */ }
    const l = c && c.uid === uid ? { ...c.pend } : {}, ids = Object.keys(l).filter(k => c.M[k]); if (!ids.length) return;
    let error = true; try { ({ error } = await sb.from('central_docs').upsert(ids.map(id => ({ user_id: uid, id, dados: c.M[id], atualizado_em: new Date().toISOString() })), { onConflict: 'user_id,id' })); } catch (e) { /* sem internet */ }
    if (error) { st('Sem conexão. Ficou salvo aqui e sobe depois.'); return; }
    try { const n = JSON.parse(localStorage.getItem(CH)); for (const k of ids) if (n.pend[k] === l[k]) delete n.pend[k]; localStorage.setItem(CH, JSON.stringify(n)); } catch (e) { /* nada */ }
    st('Salvo em todos os aparelhos.');
  }

  // ---------- Regras ----------
  const livre = d => { const l = [...(D.livres || []).map(([de, ate, n, tipo]) => ({ id: 'f_' + de, de, ate, n, tipo })).filter(x => !M[x.id]), ...Object.entries(M).filter(([k, v]) => k.startsWith('f_') && !v.del).map(x => x[1])].filter(x => x.de <= d && x.ate >= d); return l.some(x => x.tipo === 'normal') ? null : l.find(x => x.tipo === 'viagem' || x.tipo === 'ferias') || null; };
  const tarefas = d => ((D.dias.find(x => x.d === d) || {}).t || []).map((t, i) => ({ id: d + '_' + i, t: t[0] }));
  // O que já foi marcado na Central pinta a letra sozinho. O toque no painel vale mais.
  const sozinho = (k, d) => {
    const f = x => !!(M[d + '_' + x] && M[d + '_' + x].ok);
    if (k === 'S') return f('corpo');
    if (k === 'E') return f('0');
    if (k === 'Q') return f('t') || f('ler') || !!(M['q_' + d] && M['q_' + d].ok) || Object.values(A).some(a => a.dias && a.dias[d]) || Object.entries(M).some(([i, v]) => i.startsWith('r_') && v.ok && v.at === d && v.k !== 'cubo');
    return false;
  };
  const cor = (k, d) => { const g = M['gd_' + d], v = g && g[k]; return v === 1 ? 'v' : v === 0 ? 'r' : sozinho(k, d) ? 'v' : ''; };
  const cartoes = () => { const o = {}; D.cartoes.forEach(([i, col, a, t], n) => { o['c_' + i] = { id: 'c_' + i, col, a, t, n }; }); for (const [k, v] of Object.entries(M)) if (k.startsWith('c_')) o[k] = { id: k, n: 99, ...o[k], ...v }; return Object.values(o).filter(c => !c.del).sort((a, b) => a.n - b.n); };

  // ---------- Tela Hoje ----------
  function letra([k, nome, perg], li) {
    const d = hj(), [a, m] = [d.slice(0, 4), d.slice(5, 7)], ult = new Date(+a, +m, 0).getDate(), cs = casas(k), alt = FORMA[k].length;
    let v = 0, r = 0;
    const cel = cs.map(([x, y], i) => {
      const n = i + 1, dia = a + '-' + m + '-' + p2(n), c = n > ult ? 'x' : cor(k, dia) || (livre(dia) ? 'f' : ''); if (c === 'v') v++; if (c === 'r') r++;
      return s('g', null, s('rect', { x: x + .05, y: y + .05, width: .9, height: .9, rx: .12, class: 'cel ' + c + (dia === d ? ' h' : ''), style: '--i:' + i + ';--l:' + li }),
        n <= ult && s('text', { x: x + .5, y: y + .68, class: 'num' + (c === 'v' || c === 'r' ? '' : ' a') }, c === 'r' ? '\u00d7' : String(n)));
    });
    const c = cor(k, d), hojeTxt = c === 'v' ? 'Hoje: feito' : c === 'r' ? 'Hoje: não deu' : livre(d) ? 'Dia de viagem' : 'Toque para marcar';
    return h('button.lt', { type: 'button', id: 'l' + k, 'aria-label': nome + '. ' + perg + ' ' + hojeTxt + '. No mês: ' + v + ' dias bons, ' + r + ' ruins.', click: () => pergunta(k, nome, perg) },
      s('svg', { viewBox: '-.1 ' + (-.1 - (13 - alt) / 2) + ' 7.2 13.2', 'aria-hidden': 'true' }, cel), h('div', null, h('h2', null, nome), h('p.cz', null, perg), h('span.rs' + (c ? '' : '.la'), null, hojeTxt)));
  }
  function pergunta(k, nome, perg) {
    const d = hj(), g = () => ({ ...(M['gd_' + d] || {}) }), dl = $('dlg'), poe = (v, extra) => { const n = { ...g(), at: d, ok: true }; if (v === null) delete n[k]; else n[k] = v; n.ok = LETRAS.some(l => n[l[0]] === 1); dl.close(); salva('gd_' + d, n); if (extra) salva('c_n' + Date.now(), { t: extra, a: 'Ação de ' + nome, col: 'semana', at: d }); };
    const nao = () => { dl.replaceChildren(h('h2', { id: 'dlgT' }, 'O que você muda amanhã?'), h('p', null, 'Uma ação pequena. Ela vai para "A seguir" no seu quadro.'), h('form', { submit: e => { e.preventDefault(); poe(0, $('acao').value.trim()); } }, h('input', { id: 'acao', maxlength: 120, 'aria-label': 'Ação para amanhã', autocomplete: 'off' }), h('button.nao', null, 'Guardar'), h('button', { type: 'button', click: () => poe(0) }, 'Só marcar'))); $('acao').focus(); };
    dl.replaceChildren(h('h2', { id: 'dlgT' }, nome), h('p', null, perg), h('div.ops', null, h('button.sim', { type: 'button', click: () => poe(1) }, 'Sim'), h('button.nao', { type: 'button', click: nao }, 'Não'), M['gd_' + d] && k in M['gd_' + d] && h('button', { type: 'button', click: () => poe(null) }, 'Limpar'), h('button', { type: 'button', click: () => dl.close() }, 'Fechar')));
    dl.showModal();
  }
  function hoje() {
    const d = hj(), v = livre(d), ts = v ? [] : tarefas(d).filter(t => !(M[t.id] && M[t.id].skip)).slice(0, 3), cs = cartoes();
    const feita = x => !!(M[x.id] && M[x.id].ok), ab = ts.find(x => !feita(x)), faz = cs.filter(c => c.col === 'fazendo').slice(0, 2), seg = cs.filter(c => c.col === 'semana'), mar = (D.marcos || []).filter(x => x[0] >= d).slice(0, 4);
    return h('div.hoje', { style: 'display:grid;gap:1.4rem' }, h('div.letras', null, LETRAS.map(letra)), h('div.baixo', null,
      h('section.foco', null, v ? [h('h2', null, v.n), h('p', null, 'O painel não cobra nada hoje.')] : ab ? [h('p', null, 'A tarefa de agora'), h('h2', null, ab.t), h('button', { type: 'button', id: 'feito', click: () => salva(ab.id, { ok: true, at: d }) }, 'Já fiz'), ts.length > 1 && h('p', null, ts.filter(feita).length + ' de ' + ts.length + ' feitas hoje')] : [h('h2', null, ts.length ? 'O principal de hoje está feito' : 'Dia livre'), h('p', null, ts.length ? 'Pode parar por aqui.' : 'Descanse ou puxe um cartão do quadro.')]),
      h('section', null, h('h2', null, 'Em andamento'), h('ul.li', null, faz.map(c => h('li', null, h('span', null, c.t)))), h('p.cz', null, seg.length + (seg.length === 1 ? ' cartão a seguir' : ' cartões a seguir') + (seg[0] ? '. Próximo: ' + seg[0].t : ''))),
      h('section', null, h('h2', null, 'O que vem aí'), h('ul.li', null, mar.map(x => { const n = dif(d, x[0]); return h('li', null, h('span.dias', null, n === 0 ? 'Hoje' : n + (n === 1 ? ' dia' : ' dias')), h('span', null, x[1] + ', ' + br(x[0]))); })))));
  }
  // ---------- Tela 2027 ----------
  function ano() {
    const d = hj(), F = D.fases, ini = F[0][0], fim = F[F.length - 1][1], pos = x => Math.max(0, Math.min(1, dif(ini, x) / dif(ini, fim)));
    // A rota sobe da esquerda para a direita. As fases curtas do começo ganham espaço igual, para dar para ler.
    const X = i => 110 + i * 1380 / (F.length - 1), Y = i => 300 - i * 32 + (i % 2 ? -34 : 34), at = Math.max(0, F.findIndex(f => d <= f[1])), f = F[at], fr = d > fim ? 1 : Math.max(0, Math.min(1, dif(f[0], d) / Math.max(1, dif(f[0], f[1])))), pr = Math.min(1, (at + fr) / (F.length - 1));
    const via = F.map((_, i) => i ? 'C ' + (X(i) - 138) + ' ' + Y(i - 1) + ' ' + (X(i - 1) + 138) + ' ' + Y(i) + ' ' + X(i) + ' ' + Y(i) : 'M ' + X(0) + ' ' + Y(0)).join(' ');
    const p = s('path', { d: via }), tot = p.getTotalLength(), eu = p.getPointAtLength(tot * pr);
    const quebra = (t, n) => t.split(' ').reduce((l, w) => { const u = l[l.length - 1]; if ((u + ' ' + w).trim().length > n) l.push(w); else l[l.length - 1] = (u + ' ' + w).trim(); return l; }, ['']);
    const y0 = '2027-01-01', nd = dif(y0, d) + 1, quando = nd < 1 ? ['Faltam ' + (1 - nd) + (nd === 0 ? ' dia' : ' dias'), 'para o ano começar'] : ['Dia ' + Math.min(nd, 365) + ' de 365', 'Fase de agora: ' + f[2]];
    const morro = (dy, k) => 'M -900 ' + (Y(0) + dy + 60) + ' C -500 ' + (Y(0) + dy + 40) + ' -160 ' + (Y(0) + dy) + ' ' + (X(0) - k) + ' ' + (Y(0) + dy) + F.map((_, i) => i ? ' C ' + (X(i) - 138 - k) + ' ' + (Y(i - 1) + dy) + ' ' + (X(i - 1) + 138 - k) + ' ' + (Y(i) + dy) + ' ' + (X(i) - k) + ' ' + (Y(i) + dy) : '').join('') + ' S 2200 ' + (Y(F.length - 1) + dy + 30) + ' 2700 ' + (Y(F.length - 1) + dy - 20) + ' V 1500 H -900 Z';
    const estrela = [...Array(46)].map((_, i) => s('circle', { cx: (i * 397) % 1800 - 80, cy: (i * 151) % 230 - 60, r: 1 + (i % 3) * .7, class: 'est', style: '--i:' + i }));
    const tri = d < '2027-01-01' ? 0 : Math.floor(dt(d).getMonth() / 3);
    return h('div.ano', { style: 'display:grid;gap:1.4rem' },
      h('div.rota', null, s('svg', { viewBox: '-20 10 1640 480', role: 'img', 'aria-label': 'Rota de 2027. Você está em ' + f[2] + ', ' + f[3] }, s('defs', null, s('radialGradient', { id: 'alv' }, s('stop', { offset: 0, 'stop-color': '#f28c28', 'stop-opacity': .62 }), s('stop', { offset: 1, 'stop-color': '#f28c28', 'stop-opacity': 0 })), s('radialGradient', { id: 'halo' }, s('stop', { offset: .3, 'stop-color': '#f28c28', 'stop-opacity': .5 }), s('stop', { offset: 1, 'stop-color': '#f28c28', 'stop-opacity': 0 }))),
        estrela, s('ellipse', { cx: 1330, cy: 250, rx: 900, ry: 330, fill: 'url(#alv)' }), s('path', { d: morro(-64, 90), fill: '#3b4f78' }), s('path', { d: morro(-30, -70), fill: '#2a3d61' }), s('path', { d: morro(0, 0), fill: '#1a2a45' }), s('path', { d: morro(150, 60), fill: '#142138' }),
        s('circle', { cx: 122, cy: 96, r: 108, fill: 'url(#halo)', class: 'halo' }), s('text', { x: 0, y: 158, class: 'ano27' }, '2'), s('circle', { cx: 122, cy: 96, r: 52, class: 'sol' }), s('text', { x: 184, y: 158, class: 'ano27' }, '27'),
        s('text', { x: 372, y: 96, class: 'q1' }, quando[0]), s('text', { x: 372, y: 132, class: 'q2' }, quando[1]),
        s('path', { d: via, class: 'via' }), s('path', { d: via, class: 'andou', pathLength: 1, 'stroke-dasharray': pr + ' 1' }), s('path', { d: via, class: 'eixo' }),
        F.map((x, i) => [s('circle', { cx: X(i), cy: Y(i), r: 19, class: 'pino' + (i <= at ? ' ja' : '') }), s('text', { x: X(i), y: Y(i) - 42, class: 'n' }, x[2]), s('text', { x: X(i), y: Y(i) + 58, class: 'g' }, br(x[0]) + ' a ' + br(x[1])), quebra(x[3], 24).map((t, j) => s('text', { x: X(i), y: Y(i) + 88 + j * 27 }, t))]),
        s('circle', { cx: eu.x, cy: eu.y, r: 20, class: 'onda' }), s('circle', { cx: eu.x, cy: eu.y, r: 11, class: 'eu' }))),
      h('div.metas', null, D.metas.map(g => { const v = +((M['g_' + g.id] || {}).v ?? g.de), n = Math.min(g.ate - g.de, 12), on = Math.round((v - g.de) / (g.ate - g.de) * n); return h('article.mt', null, h('h2', null, g.n), h('p.nu', null, String(v), h('small', null, ' de ' + g.ate + g.u)), h('div.seg', { 'aria-hidden': 'true' }, [...Array(n)].map((_, i) => h('i' + (i < on ? '.on' : '')))), h('p.cz', null, g.m), h('p', null, h('b.la', null, 'Agora: '), g.q[tri])); })));
  }
  // ---------- Tela Futuro: um cartaz por área. A foto dele entra no lugar do desenho e fica só no banco ----------
  const R = (x, y, w, hh, f, o) => s('rect', { x, y, width: w, height: hh, fill: f, ...o }), P = (d, f, o) => s('path', { d, fill: f, ...o }), O = (cx, cy, r, f, o) => s('circle', { cx, cy, r, fill: f, ...o });
  const ceu = (id, ...c) => s('defs', null, s('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, c.map(([o, k]) => s('stop', { offset: o, 'stop-color': k }))));
  const predio = (x, y, w, f, luz) => [R(x, y, w, 400 - y, f), [...Array(Math.max(0, Math.floor((330 - y) / 17)))].map((_, j) => [...Array(Math.floor((w - 8) / 11))].map((_, c) => (x + j * 7 + c * 5) % 4 < luz && R(x + 6 + c * 11, y + 9 + j * 17, 5, 8, (j + c) % 5 ? '#ffd9a3' : '#f28c28')))];
  const DES = [
    // Avenida Paulista no fim da tarde
    () => [ceu('g0', [0, '#16243a'], [.5, '#4b4a6b'], [.8, '#d9762c'], [1, '#f6b066']), R(0, 0, 300, 400, 'url(#g0)'), O(212, 232, 34, '#ffd9a3'), predio(0, 150, 40, '#2a3d61', 1), predio(226, 120, 44, '#2a3d61', 1), predio(272, 176, 40, '#33476f', 1), s('path', { d: 'M150 30 L132 200 M150 30 L168 200 M147 60 H153 M144 90 H156 M141 120 H159 M138 150 H162 M144 90 L159 120 M156 90 L141 120 M141 120 L162 150 M159 120 L138 150', stroke: '#1a2a45', 'stroke-width': 3, fill: 'none' }), O(150, 28, 4, '#ff6b5e', { class: 'pisca' }), predio(44, 104, 52, '#1a2a45', 2), predio(116, 196, 68, '#1a2a45', 2), predio(188, 170, 46, '#142138', 2), R(18, 268, 264, 36, '#101b2e'), R(24, 276, 252, 18, '#ffd9a3'), [...Array(17)].map((_, i) => R(37 + i * 14.6, 276, 2, 18, '#101b2e')), R(30, 252, 13, 110, '#f28c28'), R(257, 252, 13, 110, '#f28c28'), R(30, 252, 240, 10, '#f28c28'), R(0, 350, 300, 50, '#0e1828'), [...Array(6)].map((_, i) => R(8 + i * 52, 374, 28, 4, '#f6b066'))],
    // Degraus que crescem até a árvore dar fruto
    () => [ceu('g1', [0, '#1a2a45'], [1, '#3b4f78']), R(0, 0, 300, 400, 'url(#g1)'), O(222, 116, 92, '#4c668f', { opacity: .6 }), [[14, 338], [70, 312], [126, 280], [182, 240]].map(([x, y], i) => [R(x, y, i === 3 ? 118 : 56, 400 - y, ['#2a3d61', '#33476f', '#4c668f', '#1a2a45'][i]), i < 3 && [...Array(i + 1)].map((_, j) => s('ellipse', { cx: x + 28, cy: y - 7 - j * 10, rx: 17, ry: 6.5, fill: '#f6b066', stroke: '#b8611a', 'stroke-width': 2 }))]), P('M216 240 C222 200 212 180 220 140 L230 140 C230 180 228 200 236 240 Z', '#0e1828'), [[186, 128, 34], [222, 92, 44], [258, 126, 34], [222, 134, 36]].map(([x, y, r], i) => O(x, y, r, i % 2 ? '#f28c28' : '#d97514')), [[176, 122], [200, 142], [214, 78], [240, 98], [264, 118], [226, 124], [248, 144]].map(([x, y]) => O(x, y, 7, '#ffe3b8')), R(0, 388, 300, 12, '#0e1828')],
    // Quimono com a faixa
    () => [ceu('g2', [0, '#2a3d61'], [1, '#142138']), R(0, 0, 300, 400, 'url(#g2)'), O(150, 150, 118, '#f28c28', { opacity: .9 }), P('M20 400 L42 128 Q52 92 104 74 L150 92 L196 74 Q248 92 258 128 L280 400 Z', '#eef3fa'), P('M42 128 L20 400 H62 L74 176 Z M258 128 L280 400 H238 L226 176 Z', '#cfdaea'), P('M104 74 L150 210 L196 74 L178 66 L150 128 L122 66 Z', '#c58a63'), P('M104 74 L92 84 L160 276 L186 276 Z', '#fff', { stroke: '#b9c7dc', 'stroke-width': 2 }), P('M196 74 L208 84 L140 276 L114 276 Z', '#fff', { stroke: '#b9c7dc', 'stroke-width': 2 }), R(56, 270, 188, 30, '#0e1828'), P('M146 292 L104 384 L130 392 L158 304 Z', '#0e1828'), P('M154 292 L196 384 L170 392 L142 304 Z', '#1a2a45'), R(132, 264, 36, 42, '#0e1828', { rx: 7 }), P('M112 366 L104 384 L130 392 L136 374 Z', '#f28c28')],
    // Barco pequeno em mar calmo
    () => [ceu('g3', [0, '#1a2a45'], [.45, '#5a5272'], [.62, '#f28c28'], [.63, '#d97514'], [1, '#142138']), R(0, 0, 300, 400, 'url(#g3)'), O(150, 206, 62, '#ffd9a3', { class: 'respira' }), R(0, 250, 300, 150, '#1d3050'), [...Array(9)].map((_, i) => R(150 - (62 - i * 5), 256 + i * 13, (62 - i * 5) * 2, 5, i < 5 ? '#f6b066' : '#d97514', { opacity: 1 - i * .09, rx: 2 })), P('M0 250 L0 222 Q40 206 74 226 T150 238 L110 250 Z', '#101b2e'), P('M300 250 V212 Q262 202 236 226 T190 250 Z', '#101b2e'), P('M172 306 H238 L226 322 H184 Z', '#0e1828'), P('M204 302 V242 L232 298 Z', '#eef3fa'), P('M200 302 V252 L180 298 Z', '#b9c7dc'), s('path', { d: 'M196 92 q8 -9 16 0 q8 -9 16 0 M224 118 q6 -7 12 0 q6 -7 12 0', stroke: '#eef3fa', 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round' })],
    // Janela do avião
    () => [ceu('g4', [0, '#27406b'], [.55, '#7d9ac4'], [.8, '#f6b066'], [1, '#f28c28']), s('defs', null, s('clipPath', { id: 'jan' }, R(58, 42, 184, 286, '#000', { rx: 88 }))), R(0, 0, 300, 400, '#dfe6f0'), R(0, 0, 300, 400, '#c6d1e0', { opacity: .5 }), R(34, 18, 232, 334, '#f5f8fc', { rx: 112 }), R(48, 32, 204, 306, '#b4c1d4', { rx: 98 }), s('g', { 'clip-path': 'url(#jan)' }, R(58, 42, 184, 286, 'url(#g4)'), O(116, 216, 30, '#fff1d6'), [[90, 288, 46], [150, 300, 54], [214, 286, 48], [120, 322, 50], [190, 326, 60]].map(([x, y, r]) => s('ellipse', { cx: x, cy: y, rx: r, ry: r * .42, fill: '#fff', opacity: .92 })), P('M250 270 L128 178 L140 176 L250 226 Z', '#eef3fa'), P('M128 178 L122 150 L134 152 L146 180 Z', '#f28c28'), P('M250 270 L128 178 L250 256 Z', '#8fa3c0')), P('M0 372 H300 V400 H0 Z', '#a9b8cf')]
  ];
  // A foto é reduzida no aparelho antes de subir
  async function foto(i, arq) {
    try { const b = await createImageBitmap(arq), k = Math.min(1, 900 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); let img = '', q = .8; do { img = c.toDataURL('image/jpeg', q); q -= .12; } while (img.length > 180000 && q > .15); if (img.length > 180000) throw new Error('grande'); await salva('ft_' + i, { img, at: hj() }); }
    catch (e) { st('Não consegui abrir essa foto. Tente uma em JPG ou PNG.'); }
  }
  const futuro = () => h('div.fut', { style: 'display:grid' }, D.futuro.map((x, i) => { const ft = M['ft_' + i], tem = ft && !ft.del && /^data:image\/jpeg;base64,/.test(ft.img || ''), ar = h('input', { type: 'file', accept: 'image/*', id: 'ar' + i, hidden: true, change: e => e.target.files[0] && foto(i, e.target.files[0]) });
    return h('article.vs', { style: '--i:' + i }, h('div.cena', null, tem ? h('img', { src: ft.img, alt: 'Minha foto de ' + x[0] }) : s('svg', { viewBox: '0 0 300 400', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' }, DES[i % 5]()), ar, h('button', { type: 'button', id: 'ft' + i, 'aria-label': (tem ? 'Voltar ao desenho em ' : 'Colocar minha foto em ') + x[0], click: () => (tem ? salva('ft_' + i, { del: true, at: hj() }) : ar.click()) }, tem ? 'Voltar ao desenho' : 'Pôr minha foto')),
      h('h2', null, x[0]), [['Agora', 4], ['Em 5 anos', 1], ['Em 10 anos', 2]].map(([n, k]) => h('section', null, h('h3', null, n), h('p', null, x[k])))); }));

  const CENAS = [['hoje', 'Hoje', hoje], ['ano', '2027', ano], ['futuro', 'Futuro', futuro]];
  const relogio = () => { const n = new Date(), d = iso(n); $('hora').textContent = p2(n.getHours()) + ':' + p2(n.getMinutes()); if (d !== ultimo && D) { ultimo = d; desenha(); } };
  function desenha() {
    if (!D || $('dlg').open) return; const n = new Date(), foco = document.activeElement && document.activeElement.id; $('topo').hidden = false;
    $('data').replaceChildren(h('b', null, W[n.getDay()]), ', ' + n.getDate() + ' de ' + MES[n.getMonth()]);
    $('cenas').replaceChildren(...CENAS.map(([k, t]) => h('button', { type: 'button', id: 'c-' + k, 'aria-current': String(k === cena), click: () => { roda(false); vai(k); } }, t)));
    document.body.className = 'c-' + cena; $('tela').className = anima ? 'anima' : ''; $('tela').replaceChildren(CENAS.find(x => x[0] === cena)[2]()); relogio(); if (foco && $(foco)) $(foco).focus({ preventScroll: true });
  }
  const vai = k => { if (k === cena) return; cena = k; anima = true; try { history.replaceState(null, '', '#' + k); } catch (e) { /* nada */ } document.startViewTransition ? document.startViewTransition(desenha) : desenha(); };
  function roda(v) { clearInterval(volta); volta = v ? setInterval(() => { if (!$('dlg').open) vai(CENAS[(CENAS.findIndex(x => x[0] === cena) + 1) % 3][0]); }, 30000) : null; const r = $('rodar'); if (r) r.textContent = volta ? 'Parar de alternar' : 'Alternar telas'; }
  // Controle da TV e teclado: setas trocam de tela quando o foco não está num botão do painel
  addEventListener('keydown', e => { if ($('dlg').open || !D || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const i = CENAS.findIndex(x => x[0] === cena) + (e.key === 'ArrowRight' ? 1 : -1); if (CENAS[i]) { roda(false); vai(CENAS[i][0]); } });
  $('dlg').addEventListener('close', () => { anima = false; desenha(); });

  const entrada = t => { $('topo').hidden = true; $('tela').replaceChildren(h('div', { id: 'boot' }, h('p', null, t), h('p', { style: 'margin-top:1rem' }, h('a.bt', { href: '/central/' }, 'Entrar na Minha Central')))); };
  async function abre() {
    const { data } = await sb.auth.getSession(); if (!data || !data.session) { entrada('Este painel é privado. Entre com a sua conta e volte aqui.'); return; }
    try { const { data: nv } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (nv && nv.nextLevel === 'aal2' && nv.currentLevel !== 'aal2') { entrada('Falta o código do celular. Confirme na Minha Central e volte aqui.'); return; } } catch (e) { /* sem internet */ }
    uid = data.session.user.id; const h0 = location.hash.slice(1); if (CENAS.some(x => x[0] === h0)) cena = h0;
    try { const c = JSON.parse(localStorage.getItem(CH) || 'null'); if (c && c.uid === uid && c.D) { D = c.D; M = c.M || {}; A = c.A || {}; desenha(); st('Atualizando...'); } } catch (e) { /* nada */ }
    const tinha = !!D;
    try { await envia(); await baixa(); if (!D) { entrada('Esta conta não tem acesso ao painel.'); return; } anima = !tinha; desenha(); st('Atualizado às ' + p2(new Date().getHours()) + ':' + p2(new Date().getMinutes())); }
    catch (e) { if (D) st('Sem conexão. Mostrando a cópia deste aparelho.'); else entrada('Não consegui carregar. Confira a internet e abra de novo.'); }
  }
  setInterval(relogio, 5000);
  setInterval(async () => { if (!D || $('dlg').open || document.visibilityState !== 'visible') return; try { await envia(); await baixa(); anima = false; desenha(); st('Atualizado às ' + p2(new Date().getHours()) + ':' + p2(new Date().getMinutes())); } catch (e) { st('Sem conexão. Mostrando a cópia deste aparelho.'); } }, 300000);
  // Na TV, a tela não apaga enquanto o painel estiver aberto
  const acesa = async () => { try { if (document.visibilityState === 'visible') await navigator.wakeLock.request('screen'); } catch (e) { /* navegador sem suporte */ } };
  document.addEventListener('visibilitychange', acesa); acesa(); abre();
})();
