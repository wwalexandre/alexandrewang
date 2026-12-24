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
  const { DES, reduz } = window.CentralCenas;
  async function foto(i, arq) {
    try { await salva('ft_' + i, { img: await reduz(arq), at: hj() }); }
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
