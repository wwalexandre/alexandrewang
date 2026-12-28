// Site de Dados (/dados): uma viagem só, do registro à decisão. Privado, com o mesmo login e o mesmo banco da Central,
// então o que é feito aqui aparece lá. As missões são as de central-lab*.js e central-sql.js.
// Arquivo público: exemplos inventados, nenhum dado pessoal.
(function () {
  'use strict';
  const sb = window.supabase.createClient('https://apezjjrpvlglaawvhqoo.supabase.co', 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', { auth: { persistSession: true, autoRefreshToken: true }, global: { fetch: window.SemRede.busca } });
  const $ = i => document.getElementById(i), AR = window.DadosArte, CL = window.CentralLab, CS = window.CentralSQL;
  const h = (t, p, ...c) => { const [tag, ...cl] = t.split('.'), n = document.createElement(tag); if (cl.length) n.className = cl.join(' '); for (const [k, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (k === 'click' || k === 'change' || k === 'submit') n.addEventListener(k, v); else if (k === 'value' || k === 'checked') n[k] = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...c.flat(9).filter(x => x != null && x !== false)); return n; };
  const bt = (t, f, cl, p) => h('button' + (cl ? '.' + cl.trim().split(/\s+/).join('.') : ''), { type: 'button', click: f, ...p }, t), p2 = n => String(n).padStart(2, '0'), hj = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches, CH = 'dados_v1';
  let M = {}, pend = {}, uid = '', i = 0, dentro = '', veio = '', enviando = false, aviso = '', gesto = 0;
  const aberto = new Set();

  // ---------- Banco: o mesmo da Central ----------
  const SR = window.SemRede, F = SR.fila({ sb, le: () => ({ uid, M, pend }) }); let em = 0;
  const guarda = () => { try { localStorage.setItem(CH, JSON.stringify({ uid, M, pend, base: F.base(), em })); } catch (e) { /* sem espaço */ } }, st = t => { $('st').textContent = t; aviso = t; const a = $('avD'); if (a) a.textContent = t; };
  async function envia() {
    if (!Object.keys(pend).length) return; if (navigator.onLine === false) { RV.caiu(); return; }
    try { const r = await F.envia(); if (!r) return; guarda(); if (r.mudou) desenha(); st('Salvo aqui e na Central.'); RV.ok(); }
    catch (e) { guarda(); st('Sem conexão. Ficou salvo neste aparelho e sobe depois.'); RV.caiu(); }
  }
  const varios = l => { l.forEach(([k, v]) => { M[k] = v; pend[k] = Date.now() + Math.random(); }); guarda(); desenha(); envia(); }, salva = (k, v) => varios([[k, v]]);
  async function baixa() {
    const t0 = Date.now(), { data, error } = await sb.from('central_docs').select('id,dados').or('id.like.lab_*,id.like.sql_*,id.eq.caso_dados,id.eq.bingo,id.eq.dados_trilha'); if (error) throw error;
    const n = {}; for (const x of data) n[x.id] = x.dados; M = F.recebe(n, t0); em = Date.now(); guarda();
  }

  // ---------- As paradas ----------
  const CASO = [['Baixe do TabNet as internações por estado, em CSV.', '27 linhas, uma por estado.'], ['Na conta de treino do Salesforce, exporte as contas por estado.', 'Estado e número de clientes.'], ['Suba os dois arquivos no Databricks como tabelas.', 'As duas aparecem no Catalog.'], ['Junte pelo estado e calcule internações por cliente.', '27 linhas, nenhuma repetida.'], ['Monte uma página com um ranking e um cartão.', 'Alguém entende em dez segundos.'], ['Escreva a decisão em uma frase, com dono e prazo.', 'Dá para cobrar na sexta.']];
  const P = [
    { t: 'Do dado à decisão', x: 'Alguém faz uma pergunta. Siga até ela virar uma decisão. Cada missão que você faz acende uma luz no caminho.' },
    { k: 'neg', c: 'Pedido', t: 'Tudo começa com um pedido', x: 'Alguém pede um painel. Antes de abrir qualquer ferramenta, descubra a decisão por trás e entenda como a caixa sai da indústria e chega ao hospital.', pg: 'O que eu respondo com isso: que decisão muda com este número?' },
    { k: 'tab', c: 'Nasce', t: 'O dado nasce aqui', x: 'Uma cirurgia é feita e o hospital registra. O DataSUS soma os registros do SUS de todo o Brasil e deixa qualquer pessoa consultar.', pg: 'O que eu respondo com isso: onde estão as cirurgias?' },
    { k: 'sf', c: 'Venda', t: 'Alguém visita o hospital', x: 'O vendedor anota quem visitou, o que ofereceu e quanto pode vender. Isso é o Salesforce. Se ele não anota, ninguém sabe.', pg: 'O que eu respondo com isso: quem é cliente e o que está em negociação?' },
    { k: 'dbx', c: 'Guarda', t: 'Tudo entra no mesmo armazém', x: 'As duas histórias chegam em formatos diferentes. No Databricks elas viram tabelas limpas, lado a lado.', pg: 'O que eu respondo com isso: este dado é confiável e de onde veio?' },
    { k: 'sql', c: 'Pergunta', t: 'Agora dá para perguntar', x: 'SQL é o jeito de pedir: destas tabelas, quero só isto, somado assim. É a base de todas as outras paradas.', pg: 'O que eu respondo com isso: em quais estados há muita cirurgia e pouco cliente?' },
    { k: 'pbi', c: 'Mostra', t: 'A resposta aparece na tela', x: 'O Power BI transforma a tabela em uma página que se entende em dez segundos. Um painel, uma pergunta.', pg: 'O que eu respondo com isso: melhorou ou piorou?' },
    { k: 'pac', c: 'Pessoa', t: 'Atrás do número há gente', x: 'De quem tem a doença até quem usa o produto, muita gente fica pelo caminho. É o funil do paciente. O lugar da perda diz o que fazer.', pg: 'O que eu respondo com isso: onde perdemos as pessoas, e quanto dá para prever?' },
    { k: 'dec', c: 'Decide', t: 'Alguém faz alguma coisa', x: 'Dado que não muda uma decisão é só armazenamento. Aqui você junta as ferramentas em um caso só, com dados públicos e clientes inventados.', pg: 'Em quais estados há muita internação e pouco cliente?' }
  ];
  const N = P.length - 1;
  const caso = () => (M.caso_dados || {}).f || {}, lab = k => window.LabDados.find(x => x.k === k);
  function conta(k) {
    if (k === 'sql') { const x = CS.EX.find(y => !(M['sql_' + y.n] || {}).ok); return { f: CS.feitos(M), t: CS.EX.length, un: 'exercícios', px: x && x.t, n: 'SQL' }; }
    if (k === 'dec') { const j = CASO.findIndex((_, y) => !caso()[y]); return { f: CASO.filter((_, y) => caso()[y]).length, t: CASO.length, un: 'passos', px: j < 0 ? '' : CASO[j][0], n: 'Caso' }; }
    const l = lab(k), f = (M['lab_' + k] || {}).f || {}, x = l.M.find(m => !f[m.id]); return { f: CL.feitas(M, k), t: l.M.length, un: 'missões', px: x && x.t, min: x && x.min, id: x && x.id, n: l.n, real: l.real };
  }
  const total = () => P.slice(1).map(p => conta(p.k)).reduce((a, c) => [a[0] + c.f, a[1] + c.t], [0, 0]), vez = () => { const j = P.findIndex((p, n) => n && conta(p.k).f < conta(p.k).t); return j < 0 ? N : j; };

  // ---------- O mundo ----------
  let mundo = null, luzes = '';
  function monta() {
    mundo = h('div.d-mundo', null, P.map((p, n) => h('div.d-quadro', { 'data-q': n }, AR.cena(n, n ? conta(p.k).f : 0))));
    $('palco').replaceChildren(h('div.ceu'), h('div.astro.lua'), h('div.astro.sol'), AR.morros(), mundo, AR.dado(), h('div', { id: 'pn' }), h('nav.trilho', { id: 'tr', 'aria-label': 'Paradas' })); luzes = estadoL();
  }
  const estadoL = () => P.slice(1).map(p => conta(p.k).f).join();
  function painel() {
    const p = P[i], c = i && conta(p.k), [f, t] = total();
    return h('section.d-pn' + (i ? '' : '.capa'), { key: i }, h('h1', { id: 'tit', tabindex: '-1' }, p.t), h('p', null, p.x), p.pg && h('p.pg', null, p.pg),
      i ? [h('p.pc', null, h('b', null, c.f + ' de ' + c.t + ' ' + c.un + ' no ' + c.n), h('span.ls', { 'aria-hidden': 'true' }, Array.from({ length: c.t }, (_, n) => h('i' + (n < c.f ? '.on' : ''))))), h('div.row', null, bt(c.f === c.t ? 'Refazer' : c.f ? 'Continuar' + (c.min ? ', ' + c.min + ' min' : '') : 'Fazer a missão' + (c.min ? ', ' + c.min + ' min' : ''), () => entra(p.k), 'p', { id: 'bE', 'data-u': 'Dados: entrar' }), i < N && bt(c.f === c.t ? 'Próxima parada' : 'Pular esta parada', () => anda(i + 1), 'o', { id: 'bS' })), c.px && c.f < c.t && h('p.g', null, 'Próximo: ' + c.px.replace(/\.$/, '') + '')]
        : [h('div.row', null, bt(f ? 'Continuar em ' + conta(P[vez()].k).n : 'Seguir o dado', () => anda(f ? vez() : 1), 'p', { id: 'bE' }), f > 0 && bt('Ver do começo', () => anda(1), 'o', { id: 'bS' }), M.dados_trilha && bt('O que esperam de mim', () => entra('quem'), 'o', { id: 'bQ' })), h('p.g', null, f + ' de ' + t + ' luzes acesas.')]);
  }
  function trilho() {
    $('tr').replaceChildren(h('a.sai', { href: '/central/#treinar' }, 'Central'), h('div.tl2', { style: '--p:' + i / N }, P.map((p, n) => { const c = n && conta(p.k); return h('button' + (n && c.f === c.t ? '.cheia' : ''), { type: 'button', id: 'pa' + n, 'aria-current': n === i ? 'step' : null, 'aria-label': n ? p.t + ', ' + c.f + ' de ' + c.t : 'Começo', click: () => anda(n) }, h('i', { style: '--f:' + (n ? c.f / c.t : i ? 1 : 0) }), h('span', null, n ? p.c : 'Começo')); })), h('div.set', null, bt('\u2039', () => anda(i - 1), 'o', { id: 'pA', 'aria-label': 'Parada anterior', disabled: i === 0 }), bt('\u203A', () => anda(i + 1), 'o', { id: 'pP', 'aria-label': 'Próxima parada', disabled: i === N })));
  }
  function pinta() { $('palco').style.setProperty('--i', i); $('palco').style.setProperty('--q', P.length); $('palco').dataset.i = i; document.querySelectorAll('.dado [data-f]').forEach(g => g.classList.toggle('on', +g.dataset.f === i)); document.querySelectorAll('.d-quadro').forEach((q, n) => q.classList.toggle('aqui', n === i)); $('pn').replaceChildren(painel()); trilho(); }
  let voltando = false;
  function anda(n) { n = Math.max(0, Math.min(N, n)); if (n === i || dentro) return; const id = (document.activeElement || {}).id; $('palco').dataset.v = n > i ? '1' : '0'; const pl = $('palco'); pl.classList.remove('indo'); void pl.offsetWidth; pl.classList.add('indo'); clearTimeout(anda.t); anda.t = setTimeout(() => pl.classList.remove('indo'), 1300); i = n; try { if (voltando) history.replaceState(null, '', '#' + n); else history.pushState(null, '', '#' + n); } catch (e) { /* nada */ } pinta(); if (id && $(id) && !$(id).disabled) $(id).focus({ preventScroll: true }); else $('tit').focus({ preventScroll: true }); }

  // ---------- Dentro de uma parada ----------
  const LIVRE = ['sql', 'dec', 'quem'];
  function entra(k, m) {
    if (!LIVRE.includes(k)) CL.abre(k, m || conta(k).id || lab(k).M[0].id);
    if (!dentro) try { history.pushState({ d: 1 }, '', '#' + i); } catch (e) { /* nada */ }
    dentro = k; $('fora').hidden = false; desenha(); scrollTo(0, 0); $('app').classList.remove('abre'); void $('app').offsetWidth; $('app').classList.add('abre'); setTimeout(() => { if (dentro) $('palco').hidden = true; const t = $('app').querySelector('h1,h2,#lbAgora'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }, calmo() ? 0 : 620);
  }
  // Quem abriu a missão pela lista volta para a lista
  function sai() { CL.abre(); if (veio && dentro !== veio) { dentro = veio; veio = ''; desenha(); const v = $(volta); if (v) { v.focus({ preventScroll: true }); v.scrollIntoView({ block: 'center' }); } return; } veio = ''; dentro = ''; if (history.state && history.state.d) history.replaceState(null, '', '#' + i); $('palco').hidden = false; $('app').hidden = true; $('fora').hidden = true; if (estadoL() !== luzes) { monta(); document.querySelectorAll('.d-quadro.aqui,.d-quadro[data-q="' + i + '"]').forEach(q => q.classList.add('acende')); } pinta(); $('tit').focus({ preventScroll: true }); }
  let volta = '';
  const det = (id, t, ...c) => { const d = h('details', { id, open: aberto.has(id) }, h('summary', null, t), ...c); d.addEventListener('toggle', () => (d.open ? aberto.add(id) : aberto.delete(id))); return d; };
  async function copia(b, t, ok) { try { await navigator.clipboard.writeText(t); b.textContent = ok || 'Copiado'; } catch (e) { b.textContent = 'Não copiou'; } }
  const barra = v => h('div.bar', null, h('i', { style: 'width:' + Math.max(0, Math.min(100, v)) + '%' }));
  function telaCaso() { const c = caso(), n = CASO.findIndex((_, y) => !c[y]); return [h('h1', null, P[N].pg), h('p', null, 'Seis passos. Quem termina sabe explicar as ferramentas em uma conversa.'), h('ol.caso', null, CASO.map((x, y) => h('li' + (c[y] ? '.fez' : y === n ? '.vez' : ''), null, h('label', null, h('input', { type: 'checkbox', id: 'dc' + y, checked: !!c[y], change: () => { const f = { ...c }; if (f[y]) delete f[y]; else f[y] = hj(); salva('caso_dados', { f, at: hj() }); } }), h('span', null, h('b', null, x[0]), h('small', null, 'Pronto quando: ' + x[1])))))), n < 0 && h('p.okk', { role: 'status' }, h('b', null, 'Caso completo. '), 'Escreva em cinco linhas o que descobriu e guarde como projeto.')]; }
  // O que cada pessoa espera. O texto vem do banco privado (documento dados_trilha), nunca deste arquivo.
  const feitoX = l => !!l && (l[0] === 'sql' ? CS.feitos(M) >= CS.EX.length : !!((M['lab_' + l[0]] || {}).f || {})[l[1]]);
  function telaQuem() {
    const T = M.dados_trilha, li = (x, id) => { const l = x.l, f = feitoX(l), m = l && l[0] !== 'sql' && lab(l[0]).M.find(y => y.id === l[1]); return h('li' + (f ? '.fez' : ''), null, h('div', null, h('b', null, x.t), x.o && h('p', null, x.o)), l ? bt(f ? 'Refazer' : l[0] === 'sql' ? 'Treinar SQL' : 'Treinar, ' + m.min + ' min', () => { volta = id; veio = 'quem'; entra(l[0], l[1]); }, f ? 'o' : '', { id, 'aria-label': (f ? 'Refazer: ' : 'Treinar: ') + (m ? m.t : 'exercícios de SQL') }) : h('span.fora', null, x.a || 'Fora deste site')); };
    const pessoa = (g, a) => { const c = g.x.filter(x => x.l), f = c.filter(x => feitoX(x.l)).length; return h('section.qm', null, h('h2', null, g.q), h('p.g', null, g.p + '. ' + g.f), h('div.hb.sm', null, h('span', null, 'Já treinei'), barra(f / c.length * 100), h('span', null, f + ' de ' + c.length)), h('ul', null, g.x.map((x, b) => li(x, 'q' + a + '_' + b)))); };
    return [h('h1', null, 'O que esperam de mim'), h('p', null, T.x), T.g.map((g, a) => (g.fechado ? det('dq' + a, g.q + ', ' + g.fechado, pessoa(g, a)) : pessoa(g, a))), h('section.qm', null, h('h2', null, 'O que ninguém disse ainda'), h('p', null, 'Pergunte na primeira semana.'), h('ul.perg', null, T.falta.map(x => h('li', null, x))), bt('Copiar as perguntas', e => copia(e.currentTarget, T.falta.join('\n')), 'o', { id: 'qC' })), h('p.g', null, T.nota)];
  }
  function desenha() {
    if (!dentro) { if ($('palco').hidden === false && mundo) { if (estadoL() !== luzes) monta(); pinta(); } return; }
    const f = document.activeElement, id = f && f.id, y = scrollY, val = {}; document.querySelectorAll('#app textarea').forEach(e => { if (e.id && e.value !== e.defaultValue) val[e.id] = e.value; });
    // "Sair" da missão volta para o caminho
    if (!LIVRE.includes(dentro) && !CL.na()) { sai(); return; }
    const o = { h, bt, det, M, salva, varios, desenha, barra, copia, hoje: hj() }, c = dentro === 'quem' ? null : conta(dentro);
    const corpo = dentro === 'quem' ? telaQuem() : dentro === 'dec' ? telaCaso() : dentro === 'sql' ? CS.tela({ ...o, quais: null, casca: q => CL.acha('dbx').casca({ h, ic: CL.ic, k: (i2, x, cl, nm) => h('button' + (cl ? '.' + cl.trim().split(/\s+/).join('.') : ''), { type: 'button', 'data-lb': i2, 'aria-label': nm || null, click: () => st(CL.acha('dbx').G[i2] || 'Este botão é só da tela de treino.') }, x) }, 'sb-sql', q, '.dbsql') }) : CL.tela({ ...o, sql: () => { CL.abre(); dentro = 'sql'; desenha(); }, sqlF: CS.feitos(M), sqlN: CS.EX.length, volta: null });
    $('app').hidden = false; $('app').replaceChildren(h('div.topoD', null, bt(veio ? 'Voltar à lista' : 'Voltar ao caminho', sai, 'q', { id: 'bV' }), c && h('span', null, c.f + ' de ' + c.t + ' ' + c.un), h('span', { id: 'avD', role: 'status' }, aviso)), ...[corpo].flat(9).filter(x => x != null && x !== false));
    for (const k in val) if ($(k)) $(k).value = val[k]; if (id && $(id)) $(id).focus({ preventScroll: true }); scrollTo(0, y);
  }
  // O voltar do celular sai da missão, depois volta uma parada, e só então sai do site
  addEventListener('popstate', () => { if (!mundo) return; if (dentro) { sai(); if (dentro) history.pushState({ d: 1 }, '', '#' + i); return; } const n = parseInt(location.hash.slice(1), 10) || 0; if (n === i) return void history.back(); voltando = true; anda(n); voltando = false; });
  addEventListener('keydown', e => { if (dentro) { if (e.key === 'Escape') sai(); return; } if ($('palco').hidden || e.target.matches('input,textarea')) return; if (e.key === 'ArrowRight') anda(i + 1); if (e.key === 'ArrowLeft') anda(i - 1); });
  $('palco').addEventListener('wheel', e => { const v = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, pn = e.target.closest && e.target.closest('.d-pn'); if (pn && pn.scrollHeight > pn.clientHeight + 4) return; if (Math.abs(v) < 12 || Date.now() - gesto < 1150) return; gesto = Date.now(); anda(i + (v > 0 ? 1 : -1)); }, { passive: true });
  let x0 = null; $('palco').addEventListener('touchstart', e => { x0 = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true }); $('palco').addEventListener('touchend', e => { if (!x0) return; const a = e.changedTouches[0].clientX - x0[0], b = e.changedTouches[0].clientY - x0[1]; x0 = null; if (Math.abs(a) > 45 && Math.abs(a) > Math.abs(b) * 1.400) anda(i + (a < 0 ? 1 : -1)); }, { passive: true });

  // ---------- Entrada ----------
  const tela = k => { ['boot', 'login', 'mfa'].forEach(x => { $(x).hidden = x !== k; }); $('app').hidden = true; $('fora').hidden = k === 'ok'; $('palco').hidden = k !== 'ok'; };
  const mostra = () => { const n = parseInt(location.hash.slice(1), 10), k = location.hash.slice(1); tela('ok'); if (n >= 0 && n <= N) i = n; else { const j = P.findIndex(p => p.k === k); if (j > 0) i = j; } monta(); pinta(); };
  async function abre(sessao) {
    try { const { data: n } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (n && n.nextLevel === 'aal2' && n.currentLevel !== 'aal2') { tela('mfa'); $('cod').focus(); return true; } } catch (e) { /* sem internet: segue com a cópia */ }
    if (!(comCopia && uid === sessao.user.id)) daCopia(sessao.user.id);
    // Quem decide se a conta é a dona é o banco: sem o documento, não há acesso
    try { const { data: dono, error } = await sb.from('central_docs').select('id').eq('id', 'conteudo'); if (error) throw error; if (!dono.length) { comCopia = false; try { localStorage.removeItem(CH); } catch (e) { /* nada */ } tela('login'); $('loginErr').textContent = 'Esta conta não tem acesso a esta página.'; return true; } await baixa(); if (!comCopia) { comCopia = true; mostra(); } else desenha(); ligada = true; await envia(); return !Object.keys(pend).length; }
    catch (e) { semConexao(); return false; }
  }
  let comCopia = false, ligada = false;
  function daCopia(id) { let c = null; try { c = JSON.parse(localStorage.getItem(CH) || 'null'); } catch (e) { /* cópia ruim */ } uid = id; comCopia = !!(c && c.uid === id); if (comCopia) { M = c.M || {}; pend = c.pend || {}; em = c.em || 0; F.abre(c); mostra(); } else { M = {}; pend = {}; em = 0; } return comCopia; }
  function semConexao() { if (comCopia) st('Sem conexão. Mostrando a cópia deste aparelho.'); else { tela('boot'); $('boot').textContent = SR.SEM; } RV.caiu(); }
  const RV = SR.vigia({ n: () => F.n(), em: () => em, pronto: () => ligada, tenta: async () => { const s = await SR.sessao(sb); if (!s) { comCopia = false; tela('login'); return false; } if (!ligada) { if (!(await abre(s))) throw new Error('rede'); return; } const r = await F.envia(); if (r) guarda(); await baixa(); desenha(); st('Sincronizado.'); } });
  document.addEventListener('submit', async e => {
    e.preventDefault(); const b = e.target.querySelector('button');
    if (e.target.id === 'login') { const er = $('loginErr'); er.textContent = ''; b.disabled = true; const { data, error } = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('se').value }); b.disabled = false; if (error || !data.session) { er.textContent = window.SemRede.erroLogin(error); return; } $('se').value = ''; abre(data.session); }
    if (e.target.id === 'mfa') { const er = $('mfaErr'), code = $('cod').value.replace(/\D/g, ''); er.textContent = ''; if (code.length !== 6) { er.textContent = 'Digite os 6 números do app.'; return; } b.disabled = true; const { data } = await sb.auth.mfa.listFactors(), fa = data && data.totp && data.totp[0], { error } = fa ? await sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code }) : { error: true }; b.disabled = false; if (error) { er.textContent = 'Código inválido ou vencido. Tente o próximo.'; return; } $('cod').value = ''; const { data: q } = await sb.auth.getSession(); if (q.session) abre(q.session); }
  });
  let ult = Date.now(); document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !comCopia || Date.now() - ult < 15000) return; ult = Date.now(); RV.tenta(); });
  SR.liga('/dados/sw.js', '/dados/');
  // Abre na hora com a última cópia e atualiza por trás. Sem internet, fica na cópia.
  if (SR.dono()) { daCopia(SR.dono()); if (navigator.onLine === false) semConexao(); }
  SR.sessao(sb).then(s => { if (s) abre(s); else { comCopia = false; tela('login'); } }, semConexao);
})();
