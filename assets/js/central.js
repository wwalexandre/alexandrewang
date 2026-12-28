// Minha Central (/central): rotina, projetos e metas do dono do site.
// Este arquivo é público e não tem nenhum dado pessoal. Tudo vem da tabela central_docs,
// que só abre para o admin logado (RLS com is_admin()). Todo texto entra como texto, nunca como HTML.
(function () {
  'use strict';
  const sb = window.supabase.createClient('https://apezjjrpvlglaawvhqoo.supabase.co', 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', { auth: { persistSession: true, autoRefreshToken: true }, global: { fetch: window.SemRede.busca } });
  const $ = i => document.getElementById(i);
  const h = (t, p, ...c) => {
    const [tag, ...cl] = t.split('.'), n = document.createElement(tag);
    if (cl.length) n.className = cl.join(' ');
    for (const [k, v] of Object.entries(p || {})) {
      if (v == null || v === false) continue;
      if (k === 'click') n.addEventListener('click', v);
      else if (k === 'value' || k === 'checked') n[k] = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...c.flat(9).filter(x => x != null && x !== false));
    return n;
  };
  const bt = (txt, fn, cls, p) => h('button' + (cls ? '.' + cls : ''), { type: 'button', click: fn, ...p }, txt);
  const W = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], p2 = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const dt = s => { const [a, b, c] = s.split('-'); return new Date(+a, b - 1, +c); };
  const soma = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
  const br = s => s.slice(8) + '/' + s.slice(5, 7), hj = () => iso(new Date());
  const COL = [['fazendo', 'Fazendo'], ['semana', 'A seguir'], ['espera', 'Esperando'], ['ideias', 'Ideias'], ['feito', 'Feito']];
  const AB = [['hoje', 'Hoje'], ['cal', 'Calendário'], ['mural', 'Mural'], ['atlas', 'Atlas'], ['treinar', 'Treinar'], ['projetos', 'Projetos'], ['painel', 'Progresso']];
  // Telas que moram dentro de uma aba. Os endereços antigos continuam valendo.
  const DENTRO = { tarefa: 'hoje', sql: 'treinar', bd: 'treinar', lab: 'treinar', dados: 'treinar', quadro: 'projetos', novo: 'projetos', mais: 'painel', uso: 'painel', links: 'painel', metas: 'painel', dinheiro: 'painel' }, TELAS = ['hoje', 'cal', 'tarefa', 'mural', 'atlas', 'treinar', 'dados', 'sql', 'bd', 'lab', 'projetos', 'quadro', 'novo', 'painel', 'uso', 'mais', 'links', 'metas', 'dinheiro'];
  const { DES, reduz, fotoDe } = window.CentralCenas, CM = window.CentralMundo, CA = window.CentralAtlas, CU = window.CentralUso, CT = window.CentralTarefas, CW = window.CentralCaminho, CIC = window.CentralCiclo, OUV = window.CentralOuvir, CP = window.CentralPlano, CS = window.CentralSQL, CC = window.CentralCal, CL = window.CentralLab, CR = window.CentralRola, CF = window.CentralCofres, CB = window.CentralBingo, CI = window.CentralIdeias, CD = window.CentralDados, CO = window.CentralComando, CV = window.CentralVisao, CN = window.CentralNovo;
  const sub = l => h('div.sub', { role: 'group', 'aria-label': 'Partes desta aba' }, l.map(([k, n]) => bt(n, () => vai(k), 'q', { id: 'sb' + k, 'aria-pressed': String(aba === k || (k === 'dados' && (aba === 'lab' || aba === 'sql'))) })));
  const SUBJ = [['projetos', 'Seus sites e projetos'], ['quadro', 'Quadro'], ['novo', 'Atualizações']];
  const SUBP = [['metas', 'Metas'], ['dinheiro', 'Dinheiro'], ['painel', 'Meu progresso'], ['uso', 'Tempo e cliques'], ['mais', 'Semana, agenda e ajustes'], ['links', 'Compartilhar']];
  const SIT = { uso: 'Uso agora', ar: 'No ar', parado: 'Parado', arquivo: 'Arquivo' };
  let deLab = false, ficha = '', deT = 'hoje', sqlQ = null, dm = 0, D = null, P = [], M = {}, A = {}, AG = null, usar = '', agMsg = '', uid = '', aba = 'hoje', edit = '', avisoQ = '', busca = '', filtro = 'uso', pend = {}, gat = false, mao = [], vira = false, feitas = 0, assunto = '', curva = '';
  const aberto = new Set(); let trilhaAberta = '';

  // ---------- Dados: cópia no aparelho e banco ----------
  const CH = 'central_v3';
  const SR = window.SemRede, F = SR.fila({ sb, le: () => ({ uid, M, pend }) });
  let em = 0, selo = ''; // hora da última leitura da nuvem e a mudança mais nova que ela trouxe
  const guarda = () => { try { localStorage.setItem(CH, JSON.stringify({ uid, D, P, M, A, AG, pend, base: F.base(), em })); } catch (e) { st('Este aparelho está sem espaço para guardar a cópia. Só vale o que subir para a nuvem.'); } };
  const st = t => { $('st').textContent = t; };
  async function envia() {
    if (!Object.keys(pend).length) return;
    if (navigator.onLine === false) { RV.caiu(); return; }
    try { const r = await F.envia(); if (!r) return; guarda(); if (r.mudou) desenha(); st('Salvo em todos os aparelhos.'); RV.ok(); }
    catch (e) { guarda(); st('Sem conexão. Ficou salvo neste aparelho e sobe depois.'); RV.caiu(); }
  }
  const salva = (id, v) => { M[id] = CT.comNome(D, M, id, v); pend[id] = Date.now() + Math.random(); guarda(); desenha(); envia(); };
  async function baixa() {
    const tudo = [], t0 = Date.now();
    for (let i = 0; ; i += 1000) {
      const { data, error } = await sb.from('central_docs').select('id,dados,atualizado_em').or('id.eq.en_resumo,id.not.like.en\\_*').order('id').range(i, i + 999);
      if (error) throw error;
      tudo.push(...data);
      if (data.length < 1000) break;
    }
    const novo = {}; selo = tudo.reduce((a, x) => ((x.atualizado_em || '') > a ? x.atualizado_em : a), '');
    if (D && !tudo.some(x => x.id === 'conteudo')) throw new Error('sessao'); // sem a conta, o banco responde vazio: nunca apagar a cópia por isso
    for (const x of tudo) if (x.id === 'conteudo') D = x.dados; else if (x.id === 'projetos') P = x.dados; else novo[x.id] = x.dados;
    M = F.recebe(novo, t0);
    // Progresso que os sites de treino gravam sozinhos. Se falhar, vale a última cópia.
    const { data: ap } = await sb.from('central_apps').select('app,resumo,atualizado_em');
    if (ap) A = Object.fromEntries(ap.map(x => [x.app, { ...x.resumo, em: x.atualizado_em }]));
    if (M.en_resumo) A.ingles = M.en_resumo;
    em = Date.now(); guarda();
  }

  // ---------- Regras ----------
  const ok = id => !!(M[id] && M[id].ok), fora = id => ok(id) || !!(M[id] && M[id].skip);
  const marca = (id, v) => salva(id, { ok: v, at: hj() });
  const tarefas = d => CT.doDia(D, M, d);
  // Datas com alguma atividade, do plano ou criada por ele
  const diaDe = d => D.dias.find(x => x.d === d) || { d, n: '', f: 0, t: [] }, diasT = () => [...new Set([...D.dias.map(x => x.d), ...CT.todas(D, M).filter(x => !x.del).map(x => x.d)])].sort();
  const cartoes = () => {
    const o = {};
    D.cartoes.forEach(([i, col, a, t], n) => { o['c_' + i] = { id: 'c_' + i, col, a, t, n }; });
    for (const [k, v] of Object.entries(M)) if (k.startsWith('c_')) o[k] = { id: k, n: 99, ...o[k], ...v };
    return Object.values(o).filter(c => !c.del).sort((a, b) => a.n - b.n || (a.id < b.id ? -1 : 1));
  };
  const muda = (c, col) => {
    if (col === 'fazendo' && c.col !== 'fazendo' && cartoes().filter(x => x.col === 'fazendo').length > 1) { avisoQ = 'Fazendo já tem 2. Termine ou devolva um antes.'; desenha(); return; }
    avisoQ = ''; salva(c.id, { t: c.t, a: c.a || '', col, at: hj() });
  };
  const url = r => {
    if (r.startsWith('v:')) return 'https://github.com/wwalexandre/segundo-cerebro/blob/main/' + r.slice(2).split('/').map(encodeURIComponent).join('/') + '.md';
    if (r.startsWith('s:')) return '/' + r.slice(2);
    if (r.startsWith('a:')) return 'https://claude.ai/artifact/' + r.slice(2);
    return /^https:\/\//.test(r) ? r : '#';
  };
  const tk = (id, t) => h('label.t', null, h('input', { type: 'checkbox', id: 'k' + id, checked: ok(id), 'data-k': id }), h('span', null, t));
  const det = (id, titulo, ...c) => { const d = h('details', { open: aberto.has(id) }, h('summary', { id: 'su' + id }, titulo), ...c); d.addEventListener('toggle', () => { d.open ? aberto.add(id) : aberto.delete(id); if (d.open && id.startsWith('tr')) trilhaAberta = ((D.trilha || []).find(x => 'tr' + x.k === id) || {}).n || trilhaAberta; }); return d; };
  const barra = p => h('div.bar', null, h('i', { style: 'width:' + Math.max(0, Math.min(100, p)) + '%' }));
  const val = g => +((M['g_' + g.id] || {}).v ?? g.de);
  const gatilho = () => (M.pref && M.pref.g) || 'terminar o jantar';

  // ---------- Agenda, férias e feriados ----------
  const TIPO = { viagem: 'Viagem, sem tarefas', ferias: 'Férias, sem tarefas', feriado: 'Feriado em casa', normal: 'Dia normal' };
  const livres = () => {
    const o = {};
    (D.livres || []).forEach(([de, ate, n, tipo]) => { o['f_' + de] = { id: 'f_' + de, de, ate, n, tipo }; });
    for (const [k, v] of Object.entries(M)) if (k.startsWith('f_')) o[k] = { id: k, ...v };
    return Object.values(o).filter(x => !x.del).sort((a, b) => (a.de < b.de ? -1 : 1));
  };
  // Ajustes que a melhoria semanal muda sem publicar o site: convite, tamanho da rodada, ordem dos treinos e destaque do dia
  const aj = () => M.ajuste || {}, rodada = () => Math.max(3, Math.min(10, +aj().n || 5));
  // Agendas ligadas (o formato antigo tinha um endereço só). O que é do outro e-mail vem da cópia até ele ser ligado.
  const agendas = () => { const a = M.agenda || {}; return (Array.isArray(a.l) ? a.l : a.u ? [{ u: a.u }] : []).filter(x => x && x.u); };
  const eventosAg = () => { const c = (M.agenda_copia || { ev: [] }).ev; if (!AG) return c; return agendas().length > 1 ? AG.ev : [...AG.ev, ...c.filter(e => e.o && !AG.ev.some(x => x.d === e.d && x.h === e.h && x.a === e.a))]; };
  const agendaDia = d => eventosAg().filter(e => e.d <= d && e.f >= d && !(e.f === d && e.d < d && e.a === '00:00'));
  // Viagem e férias param tudo. Feriado em casa é escolha. O que você marcou vale mais que a agenda.
  const tipoDia = d => {
    const l = livres().filter(x => x.de <= d && x.ate >= d), p = t => l.find(x => x.tipo === t);
    if (p('normal')) return null;
    const v = p('viagem') || p('ferias'); if (v) return v;
    const e = agendaDia(d).find(x => x.dia && /viage[mn]|f[ée]rias/i.test(x.t)); if (e) return { tipo: 'viagem', n: e.t };
    return p('feriado') || null;
  };
  const parado = d => !!tipoDia(d) || !!((D.dias.find(x => x.d === d) || {}).f);
  const mm = h => +h.slice(0, 2) * 60 + +h.slice(3), hm = m => Math.floor(m / 60) + 'h' + (m % 60 ? p2(m % 60) : '');
  // Minutos livres no dia, descontando os compromissos que ocupam
  const tempoLivre = d => {
    const t = D.trab, n = new Date(), s = dt(d).getDay(), util = t && d >= t.de && s > 0 && s < 6 && !parado(d), fimD = t ? t.fim : 1320;
    let ini = util ? t.ini : 480, livre = 0; if (d === hj()) ini = Math.max(ini, n.getHours() * 60 + n.getMinutes());
    const oc = agendaDia(d).filter(e => !e.dia && !e.livre).map(e => [e.d < d ? 0 : mm(e.h), e.f > d ? 1440 : mm(e.a)]).sort((a, b) => a[0] - b[0]);
    for (const [a, b] of oc) { if (a > ini) livre += Math.max(0, Math.min(a, fimD) - ini); ini = Math.max(ini, b); }
    return Math.max(0, livre + Math.max(0, fimD - ini));
  };
  const linhaAg = (e, d) => h('li', null, e.dia ? null : h('b', null, (e.d < d ? 'até ' : hm(mm(e.h)) + ' a ') + hm(mm(e.a)) + ' '), e.t);
  function blocoAgenda(d) {
    const l = agendaDia(d), t = tempoLivre(d); if (!AG && !M.agenda_copia) return null;
    return h('section.ag', null, h('h2', null, 'Hoje na agenda'), l.length ? h('ul', null, l.map(e => linhaAg(e, d))) : h('p', null, 'Nada marcado.'),
      !parado(d) && h('p.g', null, t < 45 ? 'Dia cheio. Dez minutos já contam, e tudo bem deixar o resto para amanhã.' : 'Tempo livre até ' + hm(D.trab ? D.trab.fim : 1320) + ': cerca de ' + hm(Math.floor(t / 15) * 15) + '.'),
      !AG && h('p.g', null, 'Cópia da agenda de ' + br(M.agenda_copia.em) + '. ', bt('Ligar a agenda', () => { vai('mais'); $('agenda').scrollIntoView(); }, 'lk')));
  }
  const ICAL = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[A-Za-z0-9._%@+-]+\/private-[A-Za-z0-9]+\/basic\.ics$/;
  const nomeAg = (x, i) => { let n = ''; try { n = decodeURIComponent(x.u.split('/ical/')[1].split('/')[0]); } catch (e) { /* sem nome */ } return /@(group|import)\./.test(n) || !n ? 'Agenda ' + (i + 1) : n; };
  const horaAg = () => new Date(AG.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const irAg = () => { vai('mais'); setTimeout(() => $('agenda') && $('agenda').scrollIntoView(), 60); };
  // De onde vem o calendário, em uma linha
  const fonteAg = () => { const n = agendas().length; return n && AG ? [n === 1 ? 'Uma agenda ao vivo, lida às ' : n + ' agendas ao vivo, lidas às ', horaAg(), '. ', agMsg, n < 2 && bt('Ligar o outro e-mail', irAg, 'lk', { id: 'agL' })] : M.agenda_copia ? ['Cópia de ' + (M.agenda_copia.em === hj() ? 'hoje' : br(M.agenda_copia.em)) + (M.agenda_copia.hr ? ', às ' + M.agenda_copia.hr : '') + '. O que você mudou no Google depois disso ainda não está aqui. Ligando, passa a ler sozinha. ', bt('Ligar ao vivo, 2 minutos', irAg, 'lk', { id: 'agL' })] : [bt('Ligar minhas agendas', irAg, 'lk', { id: 'agL' })]; };
  // Toda leitura ao vivo vira a cópia mais nova: serve ao Kai, à TV, ao áudio do dia e a qualquer IA, sem ninguém precisar copiar
  const copiaAg = () => {
    const a = M.agenda_copia || { ev: [] }, d = hj(), fim = soma(d, 190), ch = e => [e.d, e.f, e.h, e.a, e.t, e.dia].join('|'), vivos = eventosAg();
    const ev = [...vivos, ...a.ev.filter(e => e.d > fim && !vivos.some(x => ch(x) === ch(e)))].sort((x, y) => (x.d + (x.h || '') < y.d + (y.h || '') ? -1 : 1)), hr = new Date().toTimeString().slice(0, 5);
    if (a.em === d && JSON.stringify(a.ev.map(ch)) === JSON.stringify(ev.map(ch))) return;
    M.agenda_copia = { em: d, hr, ev, por: 'site' }; pend.agenda_copia = Date.now() + Math.random(); envia();
  };
  async function puxaAgenda() {
    if (!agendas().length) return;
    try {
      const { data } = await sb.auth.getSession(), r = await fetch('/api/agenda', { method: 'POST', headers: { Authorization: 'Bearer ' + data.session.access_token } }), j = await r.json();
      if (j.ev) { const ruim = (j.cal || []).map((x, i) => x.erro && nomeAg(agendas()[i], i)).filter(Boolean); AG = { em: Date.now(), ev: j.ev }; agMsg = ruim.length ? 'Não consegui ler: ' + ruim.join(', ') + '. As outras estão em dia.' : ''; if (!ruim.length) copiaAg(); guarda(); }
      else agMsg = j.erro === 'endereco' ? 'O Google recusou esse endereço. Copie de novo o endereço secreto.' : 'Não consegui ler a agenda agora. Tento de novo quando você abrir a página.';
    } catch (e) { agMsg = 'Sem conexão com a agenda. Mostrando a última cópia.'; }
    desenha();
  }
  function ajustes() {
    const l = agendas(), d = hj();
    return [h('h2', { id: 'agenda' }, 'Minhas agendas'), l.length > 0 && [h('p', { role: 'status' }, agMsg || (AG ? 'Lidas às ' + horaAg() + '. A Central lê de novo sozinha enquanto está aberta.' : 'Lendo...')),
        l.map((x, i) => h('div.fr', null, h('b', null, nomeAg(x, i)), bt('Desligar', () => { AG = null; salva('agenda', { l: l.filter((_, j) => j !== i) }); puxaAgenda(); }, 'lk', { id: 'agX' + i, 'aria-label': 'Desligar ' + nomeAg(x, i) }))), h('p', null, bt('Ler agora', puxaAgenda, 'q', { id: 'agR' }))],
      l.length < 4 && [h(l.length ? 'h3' : 'p', null, l.length ? 'Ligar outro e-mail' : 'Ligue cada e-mail uma vez. A Central junta tudo num calendário só, sem poder mudar nada no Google.'),
        h('ol', null, h('li', null, 'No computador, abra as ', h('a', { href: 'https://calendar.google.com/calendar/r/settings', target: '_blank', rel: 'noopener' }, 'Configurações do Google Agenda'), '. No celular essa opção não aparece.'), h('li', null, 'Na coluna da esquerda, embaixo de "Configurações das minhas agendas", clique no seu nome.'), h('li', null, 'Clique em "Integrar agenda" e desça até "Endereço secreto no formato iCal".'), h('li', null, 'Clique no botão de copiar ao lado dele, volte aqui e cole no campo abaixo.')), h('p.g', null, 'É uma vez só. Depois a Central lê direto do Google, sem o Claude e sem o computador ligado. Para o outro e-mail, troque de conta no Google e repita.'),
        h('form.l', { id: 'fag' }, h('input', { type: 'password', id: 'agu', autocomplete: 'off', 'aria-label': 'Endereço secreto da agenda' }), h('button', null, 'Ligar')), h('p.erro', { role: 'alert' }, !l.length && agMsg),
        h('p.g', null, 'Quem tem esse endereço lê a sua agenda. Cole só aqui, nunca em conversa ou nota.')],
      h('h2', null, 'Férias, viagens e feriados'), h('p', null, 'Em viagem e férias a Central não cobra nada e a sequência não quebra. Em feriado em casa, você escolhe na hora.'),
      livres().filter(x => x.ate >= d).slice(0, 14).map(x => h('div.fr', null, h('div', null, h('b', null, x.n), h('p.g', null, br(x.de) + (x.ate > x.de ? ' a ' + br(x.ate) : ', ' + W[dt(x.de).getDay()]))), h('select', { id: 's' + x.id, 'data-f': x.id, 'aria-label': 'Como será: ' + x.n }, Object.entries(TIPO).map(([k, n]) => h('option', { value: k, selected: k === x.tipo }, n))))),
      det('novaf', 'Acrescentar ou mudar dias', h('form', { id: 'ffe' }, h('div.duo', null, h('p', null, h('label', { for: 'fn' }, 'Nome'), h('input', { type: 'text', id: 'fn', maxlength: 80 })), h('p', null, h('label', { for: 'ft' }, 'Tipo'), h('select', { id: 'ft' }, ['viagem', 'ferias', 'feriado', 'normal'].map(k => h('option', { value: k }, TIPO[k])))), h('p', null, h('label', { for: 'fd' }, 'De'), h('input', { type: 'date', id: 'fd', min: d, value: d })), h('p', null, h('label', { for: 'fa' }, 'Até'), h('input', { type: 'date', id: 'fa', min: d, value: d }))), h('button', null, 'Acrescentar')))];
  }

  // ---------- Telas ----------
  // Sequência que perdoa um dia: só zera com dois dias seguidos sem nada
  const ativos = () => new Set([...Object.values(M).filter(v => v && v.ok && v.at).map(v => v.at), ...Object.values(A).flatMap(a => Object.keys(a.dias || {}))]);
  // Tudo que já foi feito, de qualquer origem: { d: dia, t: texto, k: atividade, m: minutos, id: se dá para desfazer }
  function eventos() {
    const o = [], tx = Object.fromEntries(CT.todas(D, M).map(x => [x.id, x.t])), fixo = { ler: 'Leitura, 10 minutos', corpo: 'Mexeu o corpo', pouco: 'Estudou um pouco' };
    for (const [id, v] of Object.entries(M)) {
      if (!v || !v.at) continue;
      const p = /^(\d{4}-\d\d-\d\d)_(.+)$/.exec(id);
      if (p && v.ok) {
        const t = fixo[p[2]] || (p[2] === 't' ? 'Treino: ' + fixoDe(p[1])[1] : v.t || tx[id]);
        if (t) o.push({ d: v.at, t, k: p[2] === 'ler' ? 'leitura' : p[2], id });
      } else if (id.startsWith('x_') && v.ok) { if (v.t || tx[id]) o.push({ d: v.at, t: v.t || tx[id], k: '', id });
      } else if (id.startsWith('r_') && v.ok) o.push({ d: v.at, t: v.t, k: v.k, m: v.m, id });
      else if (id.startsWith('q_') && v.ok) o.push({ d: v.at, t: v.n + (v.n === 1 ? ' pergunta' : ' perguntas') + ' no Treinar, ' + v.c + (v.c === 1 ? ' certa' : ' certas'), k: 'perguntas' });
      else if (id.startsWith('c_') && v.col === 'feito' && !v.del) o.push({ d: v.at, t: 'Cartão concluído: ' + v.t, k: '' });
      else if (id.startsWith('tr_') && v.ok) { const [, k, i] = id.split('_'), x = (D.trilha || []).find(y => y.k === k); if (x && x.ps[i]) o.push({ d: v.at, t: 'Já sei: ' + x.ps[i], k: 'bd' }); }
      else if (id.startsWith('dc_') && v.fim) o.push({ d: v.fim, t: 'Fechou a decisão: ' + v.dec, k: '' });
      else if (id.startsWith('gd_') && v.ok) { const n = CM.quantas(v); o.push({ d: v.at, t: 'Como foi o dia: ' + n + ' de 6 áreas cuidadas', k: '' }); }
      else if (id.startsWith('rev_')) o.push({ d: v.at, t: 'Fechou a semana', k: '' });
    }
    for (const [k, a] of Object.entries(A)) { const x = (D.acomp || []).find(y => y.k === k); if (x) for (const [d, t] of Object.entries(a.dias || {})) o.push({ d, t: x.n + ': ' + t, k }); }
    return o.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
  }
  const daAtiv = (ev, a) => ev.filter(e => e.k === a.k || (!['r_', 'c_'].some(x => (e.id || '').startsWith(x)) && a.re && new RegExp(a.re, 'i').test(e.t)));
  const quando = d => { const n = Math.round((dt(hj()) - dt(d)) / 864e5); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : 'há ' + n + ' dias'; };
  const novoReg = (k, t, m, d) => salva('r_' + Date.now(), { ok: true, at: d || hj(), k, t, m });
  async function copia(b, texto, feito) { try { await navigator.clipboard.writeText(texto); b.textContent = feito || 'Copiado'; } catch (e) { b.textContent = 'Não copiou'; } }
  function pegaCodigo(trocar) {
    if (!M.codigo || trocar) { M.codigo = { c: [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join('') }; pend.codigo = Date.now() + Math.random(); guarda(); }
    envia(); return M.codigo.c;
  }
  function progresso() {
    const ev = eventos(), d = hj(), seg = soma(d, -((dt(d).getDay() + 6) % 7)), ac = D.acomp || [], nf = [0, 1, 2, 3, 4, 5, 6].filter(i => parado(soma(seg, i))).length;
    const dias = [...new Set(ev.map(e => e.d))], grupo = x => h('div.dia', null, h('b', null, br(x), h('small', null, W[dt(x).getDay()])), h('ul', null, ev.filter(e => e.d === x).map(e => h('li', null, e.t + (e.m ? ' (' + e.m + ' min)' : ''), e.id && [' ', bt('Desfazer', () => salva(e.id, { ...M[e.id], ok: false }), 'lk', { 'aria-label': 'Desfazer: ' + e.t })]))));
    const texto = () => 'O que eu fiz, por dia\n' + dias.map(x => '\n' + br(x) + '/' + x.slice(0, 4) + '\n' + ev.filter(e => e.d === x).map(e => '- ' + e.t + (e.m ? ' (' + e.m + ' min)' : '')).join('\n')).join('\n');
    return [h('h2', { id: 'prog' }, 'O que eu já fiz'), nf > 0 && h('p.g', null, 'Esta semana tem ' + nf + (nf === 1 ? ' dia livre' : ' dias livres') + ', então as metas ficaram menores.'),
      ac.map(a => {
        const l = daAtiv(ev, a), ds = [...new Set(l.map(e => e.d))], sem = ds.filter(x => x >= seg).length, ult = ds[0], meta = Math.ceil(a.meta * (7 - nf) / 7), min = l.reduce((s, e) => s + (e.m || 0), 0), at = ds.includes(d);
        return h('article.pj', null, h('div.row.entre', null, h('h3', null, a.n), h('span.sit' + (at ? '.uso' : ''), null, ult ? 'Última vez: ' + quando(ult) : 'Ainda sem registro')),
          meta > 0 && h('div.hb.sm', null, h('span', null, 'Nesta semana'), barra(sem / meta * 100), h('span', null, sem + ' de ' + meta)),
          ds.length > 0 && h('p.g', null, ds.length + (ds.length === 1 ? ' dia' : ' dias') + ' no total' + (min ? ', ' + min + ' minutos anotados' : '')),
          a.app && (A[a.k] ? h('p', null, A[a.k].t) : h('p.g', null, 'Ainda não ligado. Veja "Ligar os treinos" abaixo.')),
          h('div.row', null, at ? h('b', null, 'Feito hoje') : bt('Fiz hoje', () => novoReg(a.k, a.n, a.min), 'q', { id: 'fz' + a.k, 'aria-label': 'Fiz hoje: ' + a.n }), a.url && h('a.b.q', { href: url(a.url), target: '_blank', rel: 'noopener' }, 'Abrir')));
      }),
      det('anota', 'Anotar com detalhes', h('form', { id: 'freg' }, h('div.duo', null,
        h('p', null, h('label', { for: 'rk' }, 'Atividade'), h('select', { id: 'rk' }, ac.map(a => h('option', { value: a.k }, a.n)), h('option', { value: '' }, 'Outra coisa'))),
        h('p', null, h('label', { for: 'rm' }, 'Minutos'), h('input', { type: 'text', id: 'rm', inputmode: 'numeric', maxlength: 3 })),
        h('p', null, h('label', { for: 'rt' }, 'O que você fez'), h('input', { type: 'text', id: 'rt', maxlength: 200 })),
        h('p', null, h('label', { for: 'rd' }, 'Dia'), h('input', { type: 'date', id: 'rd', max: d, value: d }))), h('button', null, 'Anotar'))),
      det('hist', 'Histórico dia a dia (' + dias.length + ')', dias.length ? [bt('Copiar tudo', e => copia(e.currentTarget, texto()), 'q'), dias.slice(0, 60).map(grupo)] : h('p', null, 'Marque uma tarefa ou toque em "Fiz hoje" para começar.')),
      det('ligar', 'Ligar os treinos', h('p', null, 'Joule, Raciocínio lógico (com os Desafios Talentos) e Cubo mágico salvam aqui sozinhos depois de ligados uma vez em cada aparelho. Ligou o Raciocínio, o Cubo liga junto no mesmo navegador.'),
        h('ol', null, h('li', null, 'Copie o código.'), h('li', null, 'Abra o treino pelo ícone que você usa.'), h('li', null, 'Em "Salvar na Minha Central", toque em Colar código e em Ligar.')),
        h('div.row', null, bt('Copiar código', e => copia(e.currentTarget, pegaCodigo(), 'Código copiado'), '', { id: 'bcod' }),
          M.codigo && bt('Trocar código', e => { const b = e.currentTarget; if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Trocar e desligar todos os aparelhos'; return; } copia(b, pegaCodigo(true), 'Código novo copiado'); }, 'lk')),
        h('p.g', null, 'O código só abre o progresso dos treinos. Não dá acesso às tarefas nem às metas.'))];
  }
  const sequencia = () => { const a = ativos(); let d = hj(), n = 0, falta = 0; if (!a.has(d)) d = soma(d, -1); for (let i = 0; i < 1500 && falta < 2; i++, d = soma(d, -1)) if (a.has(d)) { n++; falta = 0; } else if (!parado(d)) falta++; return n; };
  // Revisão espaçada: acertou, volta mais tarde; errou, volta amanhã
  const PASSO = [1, 3, 7, 21, 60], cx = c => M['s_' + c[0]];
  const novaMao = () => {
    const d = hj(), venc = D.cartas.filter(c => cx(c) && cx(c).due <= d).sort((a, b) => (cx(a).due < cx(b).due ? -1 : 1));
    const pr = D.prio && d <= D.prio.ate ? D.prio.t : [], foco = c => +!pr.includes(c[1]), temas = [...new Set(D.cartas.map(c => c[1]))], giro = Math.floor(dt(d).getTime() / 864e5) % temas.length;
    const novas = D.cartas.filter(c => !cx(c)).map((c, i) => [c, D.cartas.filter((x, j) => x[1] === c[1] && !cx(x) && D.cartas.indexOf(c) > j).length, (temas.indexOf(c[1]) - giro + temas.length) % temas.length]).sort((a, b) => foco(a[0]) - foco(b[0]) || a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
    mao = [...venc, ...novas].filter(c => !assunto || c[1] === assunto).slice(0, rodada()); vira = false; feitas = 0;
  };
  const responde = certo => { const c = mao.shift(), b = certo ? Math.min(4, (cx(c) ? cx(c).b : -1) + 1) : 0; vira = false; feitas++; const q = 'q_' + hj(), w = M[q] || { n: 0, c: 0 }, p = (w.t || {})[c[1]] || [0, 0]; M[q] = { ok: true, at: hj(), n: w.n + 1, c: w.c + (certo ? 1 : 0), t: { ...w.t, [c[1]]: [p[0] + 1, p[1] + (certo ? 1 : 0)] } }; pend[q] = Date.now() + Math.random(); salva('s_' + c[0], { ok: true, at: hj(), b, due: soma(hj(), PASSO[b]) }); };
  const SUBT = [['treinar', 'Treinos'], ['dados', 'Dados'], ['bd', 'Trilha da BD']], sqlF = () => CS.feitos(M), sqlN = CS.EX.length;
  const abreLab = (k, m) => { CL.abre(k, m); vai('lab'); };
  const lab = () => [!CL.na() && sub(SUBT), CL.tela({ h, bt, M, salva, desenha, barra, hoje: hj(), sql: () => { sqlQ = null; ficha = ''; vai('sql'); }, sqlF: sqlF(), sqlN, volta: ficha && deLab ? () => { deLab = false; vai('tarefa'); } : null })];
  // As ferramentas do trabalho, com a próxima missão de cada uma
  const dados = () => [sub(SUBT), CD.tela({ h, bt, M, CL, hoje: hj(), salva, abreLab: (k, m) => abreLab(k, m), sql: () => { sqlQ = null; ficha = ''; vai('sql'); }, sqlF: sqlF(), sqlN, sqlPx: (() => { const x = CS.EX.find(y => !(M['sql_' + y.n] || {}).ok); return x ? 'exercício ' + x.n : 'tudo feito'; })() })];
  function treinar() {
    const dom = D.cartas.filter(c => cx(c) && cx(c).b >= 2).length, c = mao[0], temas = [...new Set(D.cartas.map(x => x[1]))];
    const ev = eventos(), od = aj().ordem || [], ps = a => (od.includes(a.k) ? od.indexOf(a.k) : 99), tr = (D.acomp || []).filter(a => a.url && a.k !== 'bd').sort((x, y) => ps(x) - ps(y));
    const roda = h('section.agora', null, c ? [h('p', null, c[1] + '. Faltam ' + mao.length), h('h1', { id: 'tit' }, c[2]),
        vira ? [h('p.resp', { role: 'status' }, c[3]), h('div.row', null, bt('Lembrei', () => responde(true), 'p', { id: 'bsim' }), bt('Errei', () => responde(false), 'o', { id: 'bnao' }), c[1] === 'Espanhol' && bt('Ouvir', () => fala(c[3]), 'o'))]
          : [h('p', null, 'Responda em voz alta antes de ver.'), bt('Ver resposta', () => { vira = true; desenha(); $('bsim').focus(); }, 'p', { id: 'bver' })]]
        : feitas ? [h('h1', { id: 'tit' }, 'Pronto. Pode fechar o celular'), h('p', null, 'O que você errou volta amanhã.'), h('div.row', null, bt('Mais ' + rodada(), () => { novaMao(); desenha(); }, 'p'), bt('Ver a tarefa de hoje', () => vai('hoje'), 'o'))]
          : [h('h1', { id: 'tit' }, (aj().conv || {}).t || 'Vontade de abrir o Reels?'), h('p', null, (aj().conv || {}).x || 'Faça ' + rodada() + ' perguntas antes. Leva uns ' + Math.ceil(rodada() * 0.6) + ' minutos e tem fim.'), bt((aj().conv || {}).b || 'Começar', () => { novaMao(); desenha(); if (!mao.length) st('Nada para revisar neste assunto hoje. Volte amanhã ou escolha outro.'); }, 'p', { id: 'bini' })]);
    return [c || feitas ? roda : null,
      sub(SUBT), h('button.dporta', { type: 'button', id: 'irDados', 'data-u': 'Dados: porta', click: () => vai('dados') }, h('b', null, 'Do dado à decisão'), h('span', null, 'Salesforce, DataSUS, Databricks, SQL e Power BI em um caminho só')), h('h2', null, 'Outros treinos'),
      h('div.apps', null, tr.map(a => { const l = daAtiv(ev, a)[0]; return h('a', { href: url(a.url), target: '_blank', rel: 'noopener', 'data-app': a.k }, h('b', null, a.n), h('span', null, (A[a.k] && A[a.k].t) || a.min + ' min'), h('small', null, l ? 'Última vez: ' + quando(l.d) : 'Ainda não começou')); })),
      musicaB(), !(c || feitas) && roda,
      h('h2', null, 'Perguntas rápidas'), h('p', null, h('label', { for: 'ass' }, 'Assunto')), h('select', { id: 'ass', 'data-a': 'assunto' }, [['', 'Misturado (recomendado)'], ...temas.map(x => [x, x])].map(([v, n]) => h('option', { value: v, selected: v === assunto }, n))),
      h('h2', null, 'O que já ficou na memória'), h('p.num', null, dom + ' de ' + D.cartas.length), h('p.g', null, 'Conta quando você acerta em três dias diferentes, cada vez mais espaçados.'),
      temas.map(t => { const l = D.cartas.filter(x => x[1] === t), f = l.filter(x => cx(x) && cx(x).b >= 2).length; return h('div.hb', null, h('span', null, t), barra(f / l.length * 100), h('span', null, f + '/' + l.length)); })];
  }
  // ---------- Gráficos: SVG feito à mão, com legenda, dica e tabela ----------
  const sv = (t, p, ...c) => { const n = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in p) n.setAttribute(k, p[k]); n.append(...c.flat(9).filter(x => x != null && x !== false)); return n; };
  const nb = (v, c = 1) => v.toLocaleString('pt-BR', { maximumFractionDigits: c });
  const tabela = (id, cab, l) => det(id, 'Ver os números', h('table', null, h('thead', null, h('tr', null, cab.map(x => h('th', { scope: 'col' }, x)))), h('tbody', null, l.map(x => h('tr', null, x.map((y, i) => h(i ? 'td' : 'th', i ? null : { scope: 'row' }, y)))))));
  // Dica que acompanha o dedo ou o mouse; "zonas" são as faixas do gráfico, com o texto de cada uma
  function dica(svg, L, A0, zonas, marcaX) {
    const cx0 = h('div.dica', { hidden: true }), box = h('div.gf', null, svg, cx0);
    const mostra = i => { const z = zonas[i]; if (!z) return; cx0.replaceChildren(...z.t.map((x, j) => h(j ? 'span' : 'b', null, x))); cx0.hidden = false; const w = svg.getBoundingClientRect().width / L; cx0.style.left = Math.max(0, Math.min(z.x * w - cx0.offsetWidth / 2, L * w - cx0.offsetWidth)) + 'px'; if (marcaX) { marcaX.setAttribute('x1', z.x); marcaX.setAttribute('x2', z.x); marcaX.style.opacity = 1; } };
    const some = () => { cx0.hidden = true; if (marcaX) marcaX.style.opacity = 0; };
    const perto = e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * L; let m = 0; zonas.forEach((z, i) => { if (Math.abs(z.x - x) < Math.abs(zonas[m].x - x)) m = i; }); mostra(m); };
    svg.addEventListener('pointermove', perto); svg.addEventListener('pointerdown', perto); svg.addEventListener('pointerleave', some);
    let k = -1; svg.setAttribute('tabindex', '0'); svg.addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); k = Math.max(0, Math.min(zonas.length - 1, k + (e.key === 'ArrowRight' ? 1 : -1))); mostra(k); }); svg.addEventListener('blur', some);
    return box;
  }
  const larg = () => Math.min(720, Math.max(300, document.documentElement.clientWidth - 32));
  // Linhas: series = [{ n, cls, v: [números ou null] }], x = rótulos
  function linhas(nome, xs, series, max, suf) {
    const L = larg(), H = 230, e = 38, d = 14, c = 14, b = 30, X = i => e + (xs.length < 2 ? (L - e - d) / 2 : i * (L - e - d) / (xs.length - 1)), Y = v => c + (H - c - b) * (1 - v / max);
    const eixo = [0, 0.5, 1].map(p => [sv('line', { x1: e, x2: L - d, y1: Y(max * p), y2: Y(max * p), class: 'gr' }), sv('text', { x: e - 6, y: Y(max * p) + 5, 'text-anchor': 'end' }, nb(max * p, 0) + suf)]);
    const pul = Math.max(1, Math.ceil(xs.length / (L < 480 ? 4 : 7)));
    const rot = xs.map((x, i) => (i % pul === 0 && (i === xs.length - 1 || X(xs.length - 1) - X(i) > 70)) || i === xs.length - 1 ? sv('text', { x: X(i), y: H - 8, 'text-anchor': i === xs.length - 1 && xs.length > 1 ? 'end' : i ? 'middle' : xs.length > 1 ? 'start' : 'middle' }, x) : null);
    const risca = series.map(s => { const p = s.v.map((v, i) => (v == null ? null : [X(i), Y(v)])).filter(Boolean), u = p[p.length - 1]; return u ? [p.length > 1 && sv('polyline', { points: p.map(q => q.join()).join(' '), class: 'ln ' + s.cls }), !s.sem && sv('circle', { cx: u[0], cy: u[1], r: 5, class: 'pt ' + s.cls })] : null; });
    const guia = sv('line', { y1: c, y2: H - b, x1: 0, x2: 0, class: 'guia' });
    return dica(sv('svg', { viewBox: '0 0 ' + L + ' ' + H, role: 'img', 'aria-label': nome }, eixo, rot, guia, risca), L, H, xs.map((x, i) => ({ x: X(i), t: [x, ...series.filter(s => s.v[i] != null).map(s => s.n + ': ' + nb(s.v[i]) + suf)] })), guia);
  }
  // Colunas simples
  function colunas(nome, l, un) {
    const L = larg(), H = 200, c = 24, b = 28, m = Math.max(1, ...l.map(x => x[1])), w = L / l.length, bw = Math.min(56, w - 8), Y = v => c + (H - c - b) * (1 - v / m);
    return dica(sv('svg', { viewBox: '0 0 ' + L + ' ' + H, role: 'img', 'aria-label': nome }, sv('line', { x1: 0, x2: L, y1: H - b, y2: H - b, class: 'gr' }), l.map((x, i) => [x[1] > 0 && sv('path', { class: 'bx feito', d: topo(i * w + (w - bw) / 2, Y(x[1]), bw, H - b) }), sv('text', { x: i * w + w / 2, y: Y(x[1]) - 6, 'text-anchor': 'middle', class: 'vl' }, nb(x[1])), sv('text', { x: i * w + w / 2, y: H - 8, 'text-anchor': 'middle' }, x[0])])), L, H, l.map((x, i) => ({ x: i * w + w / 2, t: ['Semana de ' + x[0], nb(x[1]) + ' ' + un] })));
  }
  const topo = (x, y, w, base) => { const r = Math.min(4, base - y); return 'M' + x + ',' + base + 'V' + (y + r) + 'q0,-' + r + ' ' + r + ',-' + r + 'h' + (w - 2 * r) + 'q' + r + ',0 ' + r + ',' + r + 'V' + base + 'z'; };
  // Cascata deitada: cabe no celular sem cortar os nomes. p = [nome, valor, é total?, classe]
  function cascata(nome, p, un, casas) {
    const m = Math.max(...p.map(x => Math.abs(x[1])), 0.1); let ac = 0;
    const l = p.map(([n, v, tot, cls]) => { const de = tot ? 0 : ac, ate = tot ? v : ac + v; ac = ate; return { n, v, tot, cls, a: Math.min(de, ate), t: Math.abs(ate - de), fim: ate }; });
    return h('div.cas', { role: 'img', 'aria-label': nome + ': ' + p.map(x => x[0] + ' ' + nb(x[1], casas)).join(', ') }, l.map(x => h('div', { title: x.n + ': ' + nb(x.v, casas) + un }, h('span', null, x.n), h('div.tr', null, h('i.' + (x.cls || (x.tot ? 'tot' : 'sai')), { style: 'left:' + x.a / m * 100 + '%;width:' + x.t / m * 100 + '%' })), h('b', null, (x.v < 0 ? '\u2212' : '') + nb(Math.abs(x.v), casas) + un))));
  }
  const leg = l => h('p.leg', null, l.map(([c, n]) => h('span', null, h('i.' + c), n)));
  // Duração escrita no fim da tarefa: (45 min), (2 h), (1h30)
  const horas = t => { const m = /\((?:(\d+)\s?h\s?(\d+)?|(\d+) min)\)/.exec(t); return m ? (+(m[1] || 0)) + (+(m[2] || m[3] || 0)) / 60 : 0; };
  const trOk = x => x.ps.filter((p, i) => ok('tr_' + x.k + '_' + i)).length;
  function graficos() {
    const d = hj(), T = D.trilha || [], o = [h('h2', null, 'Meu aprendizado')];
    // 1. Curva de aprendizagem
    const qs = Object.entries(M).filter(([k, v]) => k.startsWith('q_') && v.n).sort((a, b) => (a[0] < b[0] ? -1 : 1)), tem = [...new Set(qs.flatMap(x => Object.keys(x[1].t || {})))].sort((a, b) => a.localeCompare(b, 'pt'));
    if (curva && !tem.includes(curva)) curva = '';
    const pts = qs.map(([k, v]) => { const x = curva ? (v.t || {})[curva] : [v.n, v.c]; return x ? [k.slice(2), x[0], x[1]] : null; }).filter(Boolean).slice(-30);
    o.push(h('h3', null, 'Curva de aprendizagem'), h('p.g', null, 'Quanto você acerta nas perguntas, dia a dia. O normal é cair quando entra assunto novo e subir depois.'));
    if (pts.length) {
      if (tem.length > 1) o.push(h('select', { id: 'scv', 'data-a': 'curva', 'aria-label': 'Assunto da curva' }, [['', 'Todos os assuntos'], ...tem.map(x => [x, x])].map(([v, n]) => h('option', { value: v, selected: v === curva }, n))));
      o.push(linhas('Percentual de acerto por dia de treino', pts.map(x => br(x[0])), [{ n: 'Acerto', cls: 'feito', v: pts.map(x => Math.round(x[2] / x[1] * 100)) }], 100, '%'), pts.length < 3 && h('p.g', null, 'Com 3 dias de perguntas a linha começa a dizer alguma coisa.'), tabela('tcv', ['Dia', 'Perguntas', 'Certas', 'Acerto'], pts.map(x => [br(x[0]), x[1], x[2], Math.round(x[2] / x[1] * 100) + '%'])));
    } else o.push(h('div.vazio', null, h('p', null, 'A curva começa na sua primeira rodada de 5 perguntas.'), bt('Fazer 5 perguntas', () => vai('treinar'))));
    // 2 e 3. Preparação: planejado contra feito, e cascata de horas
    const hab = D.habilidades.map(x => x[0]), pf = D.fases[0], tb = CT.todas(D, M).filter(x => !x.del && x.d >= pf[0] && x.d <= pf[1]).map(x => ({ d: x.d, id: x.id, t: x.t, k: x.k, h: horas(x.t) })).filter(x => hab.includes(x.k) && x.h);
    if (tb.length) {
      const dd = []; for (let x = pf[0]; x <= pf[1]; x = soma(x, 1)) dd.push(x);
      const at = x => (M[x.id] && M[x.id].at) || x.d, tot = tb.reduce((s, x) => s + x.h, 0), pl = dd.map(x => tb.filter(y => y.d <= x).reduce((s, y) => s + y.h, 0)), fe = dd.map(x => (x > d ? null : tb.filter(y => ok(y.id) && at(y) <= x).reduce((s, y) => s + y.h, 0)));
      const feito = tb.filter(x => ok(x.id)).reduce((s, x) => s + x.h, 0), pass = tb.filter(x => !ok(x.id) && (x.d < d || fora(x.id))).reduce((s, x) => s + x.h, 0);
      o.push(h('h3', null, 'Horas de preparação para a BD'), h('p.g', null, 'O plano soma ' + nb(tot) + ' horas até ' + br(pf[1]) + '. O vermelho é o que você já marcou como feito.'), leg([['feito', 'Feito'], ['plano', 'Plano']]),
        linhas('Horas de estudo acumuladas, plano e feito', dd.map(br), [{ n: 'Plano', cls: 'plano', v: pl, sem: 1 }, { n: 'Feito', cls: 'feito', v: fe }], Math.ceil(tot / 10) * 10, 'h'), tabela('thp', ['Dia', 'Plano', 'Feito'], dd.map((x, i) => [br(x), nb(pl[i]) + 'h', fe[i] == null ? '' : nb(fe[i]) + 'h'])),
        h('h3', null, 'O que falta, em cascata'), cascata('Horas do plano', [['Plano', tot, 1], ['Feito', -feito, 0, 'feito'], ['Passou sem fazer', -pass, 0, 'sai'], ['Pela frente', tot - feito - pass, 1]], 'h'), pass > 0 && h('p', null, 'O que passou não some: escolha a tarefa mais importante e leve para um dia livre.'));
    }
    // 4. Barras por ferramenta
    if (T.length) o.push(h('h3', null, 'Pronto por ferramenta'), h('p.g', null, 'Conta o que você já faz sem ajuda, na aba BD.'), T.map(x => h('div.hb', null, h('span', null, x.n), barra(trOk(x) / x.ps.length * 100), h('span', null, trOk(x) + '/' + x.ps.length))));
    // 5. Colunas por semana
    const ev = eventos(), s0 = soma(d, -((dt(d).getDay() + 6) % 7)), sm = [...Array(8)].map((_, i) => soma(s0, (i - 7) * 7)).map(s => [br(s), ev.filter(e => e.d >= s && e.d <= soma(s, 6)).length]);
    const pri = sm.findIndex(x => x[1]);
    if (pri >= 0) o.push(h('h3', null, 'O que concluí por semana'), colunas('Atividades concluídas por semana', sm.slice(Math.min(pri, 4)), 'concluídas'));
    return o;
  }
  // ---------- Trilha da BD ----------
  function bd() {
    const T = D.trilha || [], tot = T.reduce((s, x) => s + x.ps.length, 0), ft = T.reduce((s, x) => s + trOk(x), 0), c = D.cascata, ini = (D.fases[1] || [])[0], f = ini ? Math.round((dt(ini) - dt(hj())) / 864e5) : 0;
    const tem = new Set(D.cartas.map(x => x[1])), nomeT = { sap: 'SAP', copilot: 'IA', processo: 'Melhoria', negocio: 'Negócio' };
    const treina = t => bt('Treinar perguntas', () => { assunto = t; novaMao(); vai('treinar'); if (!mao.length) st('Nada para revisar neste assunto hoje.'); }, 'q', { 'aria-label': 'Treinar perguntas de ' + t });
    return [sub(SUBT), h('h1.tb', null, 'Trilha da BD'), h('p.num', null, ft + ' de ' + tot), h('p', null, 'coisas que você já faz sem ajuda.' + (f > 0 ? ' Faltam ' + f + (f === 1 ? ' dia' : ' dias') + ' para o primeiro dia.' : '')), h('p.g', null, 'Marque só quando conseguir fazer sem olhar. A tarefa de cada dia continua na aba Hoje.'),
      T.map(x => { const tn = nomeT[x.k] || x.n; return det('tr' + x.k, x.n + ', ' + trOk(x) + ' de ' + x.ps.length, h('p', null, x.por), h('p.g', null, x.ja), h('h3', null, 'Já sei fazer'), x.ps.map((p, i) => tk('tr_' + x.k + '_' + i, p)), h('p', null, h('b', null, 'Pergunte lá: '), x.pq), h('div.row.fimdet', null, tem.has(tn) && treina(tn), x.url && h('a.b.q', { href: url(x.url), target: '_blank', rel: 'noopener' }, 'Abrir ' + x.n))); }),
      c && [h('h2', null, 'Leia uma cascata'), h('p.g', null, c.s), cascata(c.n, c.p, ''), h('p', null, c.f)],
      D.gestao && [h('h2', null, 'O que perguntar para a gestão'), D.gestao.map((x, i) => det('ge' + i, x[0], h('p.g', null, x[1]), h('ol', null, x[2].map(y => h('li', null, y))), h('div.row.fimdet', null, bt('Copiar', e => copia(e.currentTarget, x[0] + '\n' + x[2].map(y => '- ' + y).join('\n')), 'q', { 'aria-label': 'Copiar perguntas: ' + x[0] }))))],
      D.observar && [h('h2', null, 'O que observar'), h('dl', null, D.observar.map(x => h('div', null, h('dt', null, x[0]), h('dd', null, x[1]))))],
      D.regras && [h('h2', null, 'Como agir'), h('dl', null, D.regras.map(x => h('div', null, h('dt', null, x[0]), h('dd', null, x[1]))))],
      D.melhorar && [h('h2', null, 'O que melhorar das entrevistas'), h('p.g', null, 'Um ponto por semana. Grave 2 minutos e ouça.'), D.melhorar.map((x, i) => det('me' + i, x[0], h('p.g', null, x[1]), h('p', null, h('b', null, 'Faça: '), x[2]), h('p', null, h('b', null, 'Treine em voz alta: '), x[3]), h('p', null, h('b', null, 'Na BD: '), x[4]), h('div.row.fimdet', null, bt('Treinei hoje', () => novoReg('video', 'Treino de entrevista: ' + x[0], 10), 'q', { id: 'mt' + i, 'aria-label': 'Treinei hoje: ' + x[0] })))), h('div.row', null, treina('Entrevista'))]];
  }
  function patrimonio() {
    const q = M.conta || {}, dois = h('p', { id: 'cr', role: 'status' }), n = id => parseFloat(String($(id).value).replace(/\./g, '').replace(',', '.')) || 0;
    const calc = (p, a, t, anos) => { const i = Math.pow(1 + t / 100, 1 / 12) - 1, m = anos * 12; return i ? p * Math.pow(1 + i, m) + a * (Math.pow(1 + i, m) - 1) / i : p + a * m; };
    const rs = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    const mostra = x => { dois.textContent = 'Em 5 anos: ' + rs(calc(x.p, x.a, x.t, 5)) + '. Em 10 anos: ' + rs(calc(x.p, x.a, x.t, 10)) + ', em dinheiro de hoje.'; };
    if (q.p != null) mostra({ p: q.p || 0, a: q.a || 0, t: q.t || 0 });
    const cp = (id, r, v) => h('p', null, h('label', { for: id }, r), h('input', { type: 'text', id, inputmode: 'decimal', value: v == null ? '' : String(v).replace('.', ',') }));
    return h('section', null, h('h2', null, 'E daqui a 5 e 10 anos?'), h('p', null, 'Se guardar todo mês, quanto vira.'), h('form', { id: 'fconta' }, h('div.duo', null, cp('cp', 'Quanto tenho hoje (R$)', q.p), cp('ca', 'Quanto guardo por mês (R$)', q.a), cp('ct', 'Rendimento por ano acima da inflação (%)', q.t)), h('button', null, 'Calcular')), dois,
      h('span', { hidden: true, id: 'cn', click: () => { const x = { p: n('cp'), a: n('ca'), t: n('ct'), at: hj() }; salva('conta', x); } }));
  }
  const futuro = () => [h('h2', null, 'Daqui a 5 e 10 anos'), h('p.g', null, 'Os 5 anos vêm da sua Visão de 5 Anos. Os 10 anos são uma proposta para você mudar.'),
      caderno(),
      bt('Abrir meus cofres e a parte de dinheiro', () => { CA.abre('din'); vai('atlas'); }, 'q', { id: 'muD' })];
  // O mapa das seis áreas. O toque dele vale mais que a marca automática
  const mapa = d => CM.mundo({ hoje: d, get: (k, x) => CM.estado(k, x, M, A) || (x < d && parado(x) ? 'f' : ''), manual: k => { const g = M['gd_' + d], a = CM.AREAS.find(y => y.k === k); return CM.valor(g, a) != null; }, marca: (k, v) => salva('gd_' + d, CM.novo(M['gd_' + d], k, v, d)), acao: (n, t) => salva('c_n' + Date.now(), { t, a: 'Ação de ' + n, col: 'semana', at: d }) });
  const FAIXA = { treinar: ['Treinar', ['saber', 'mente']], projetos: ['Projetos', ['grana', 'carreta']] };
  // Os próximos 5 e 10 anos em um caderno: uma área por folha
  let folha = 0;
  function caderno(lado) {
    const n = D.futuro.length, f = D.futuro[folha], vira = q => { folha = (folha + q + n) % n; const c = $('cad'); c.replaceWith(caderno(q)); $(q > 0 ? 'cadP' : 'cadA').focus({ preventScroll: true }); };
    return h('div', { id: 'cad' }, h('div.cad', null, h('article.pag', { 'aria-live': 'polite' }, h('figure', null, fotoDe(M['ft_' + folha]) ? h('img', { src: fotoDe(M['ft_' + folha]), alt: 'Minha foto de ' + f[0] }) : window.CentralCenas.s('svg', { viewBox: '0 0 300 400', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, DES[folha % 5]())), h('div.tx', null, h('h3', null, f[0]), h('dl', null, [['Em 5 anos', 1], ['Em 10 anos', 2], ['O que atrapalha', 3], ['O passo de agora', 4]].map(([t, i]) => [h('dt', null, t), h('dd', null, f[i])])))), lado && h('div.folha' + (lado < 0 ? '.tras' : ''), { 'aria-hidden': 'true' })),
      h('div.cadn', null, bt('Anterior', () => vira(-1), 'q', { id: 'cadA', 'aria-label': 'Folha anterior' }), h('span', null, (folha + 1) + ' de ' + n), bt('Próxima', () => vira(1), '', { id: 'cadP', 'aria-label': 'Próxima folha' })));
  }
  // ---------- Mural ----------
  async function poeFoto(id, arq) { try { await salva(id, { img: await reduz(arq), at: hj() }); } catch (e) { st('Não consegui abrir essa foto. Tente uma em JPG ou PNG.'); } }
  function quadroFoto(id, nome, des, cls) {
    const img = fotoDe(M[id]), ar = h('input', { type: 'file', accept: 'image/*', id: 'ar' + id, hidden: true }); ar.addEventListener('change', () => ar.files[0] && poeFoto(id, ar.files[0]));
    return h('figure.' + cls, null, img ? h('img', { src: img, alt: 'Minha foto de ' + nome }) : window.CentralCenas.s('svg', { viewBox: '0 0 300 400', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, DES[des % 5]()), h('figcaption', null, nome), ar,
      bt(img ? 'Tirar foto' : 'Pôr foto', () => (img ? salva(id, { del: true, at: hj() }) : ar.click()), 'pf', { id: 'pf' + id, 'aria-label': (img ? 'Voltar ao desenho em ' : 'Pôr minha foto em ') + nome }));
  }
  const MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  // Os passos sugeridos vêm do plano; depois da primeira mudança valem os dele
  const passosDe = g => (M['ps_' + g] || {}).l || ((D.passos || {})[g] || []).map(t => ({ t, ok: false }));
  function mural() {
    const d = hj(), at = ativos(), tri = d < '2027-01-01' ? 0 : Math.floor(dt(d).getMonth() / 3), falta = Math.round((dt('2027-01-01') - dt(d)) / 864e5), F = D.futuro, ct = M.carta_2027 || {}, abre = d >= '2027-12-20';
    return [h('h1.so', null, 'Mural 2027'),
      h('div.colagem' + (chegou ? '.monta' : ''), { style: CM.ceu() }, F.map((f, i) => quadroFoto('ft_' + i, f[0], i, 'cl' + i)), h('div.cl27', null, h('p.ano', { role: 'img', 'aria-label': '2027' }, '2', h('i', { 'aria-hidden': 'true', style: 'view-transition-name:sol' }), '27'), h('p', null, falta > 0 ? 'Faltam ' + falta + (falta === 1 ? ' dia' : ' dias') : 'Dia ' + (1 - falta) + ' de 365'))),
      h('div.row', { style: 'margin-top:14px' }, h('a.b.q', { href: '/central/tv.html#ano' }, 'Mostrar na TV')),
      h('h2', null, 'Metas do ano'), det('escada', 'Objetivo, meta e atividade: qual a diferença?', CP.escada(h, [['Objetivo', 'aonde quero chegar', 'Não tem número. Diz a direção.'], ['Meta', 'quanto e até quando', 'Tem número e prazo. Diz se cheguei.'], ['Atividade', 'o que faço no dia', 'Tem hora para começar e um jeito de saber que acabou.']])), h('div.mts', null, D.metas.map((g, i) => {
        const v = val(g), ps = passosDe(g.id), px = ps.findIndex(x => !x.ok), poe = l => salva('ps_' + g.id, { l, at: d }), q = ritmo(g), prox = CT.todas(D, M).filter(x => !x.del && !x.livre && x.d >= d && !fora(x.id) && metaT(x) === g).sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : x.ord - y.ord)).map(x => ({ ...x, min: Math.round(horas(x.t) * 60) }));
        return h('article.mt', null, quadroFoto('fm_' + g.id, g.c || g.n, [0, 1, 4, 2][i % 4], 'mf'), h('div.mc', null,
          h('p', null, h('span.et', null, 'Objetivo'), h('b.objn', null, g.n)), h('p', null, h('span.et', null, 'Meta'), metaTx(g)), h('div.row.entre', null, h('p', { style: 'margin:0' }, h('b.num', null, String(v)), ' de ' + g.ate + g.u), h('div.row', null, bt('Tirar 1', () => salva('g_' + g.id, { v: Math.max(g.de, v - 1), at: d }), 'q', { id: 'gm' + g.id, 'aria-label': 'Diminuir: ' + g.n }), bt('Concluí 1', () => salva('g_' + g.id, { v: Math.min(g.ate, v + 1), at: d }), '', { id: 'gp' + g.id, 'aria-label': 'Aumentar: ' + g.n }))), barra(v / g.ate * 100),
          h('p.rp' + (q.atras > 0 ? '.at' : ''), null, h('span.et', null, 'Atividades'), h('span.rs', null, q.st)), prox.length ? prox.slice(0, 1).map(x => tkt(x, quandoE(x.d) + (x.min ? '. ' + dura(x.min) : ''))) : h('p', null, 'Nenhuma no plano. Ponha uma na tela Hoje.'), prox.length > 1 && det('pa' + g.id, prox.length === 2 ? 'Ver a outra atividade' : 'Ver as outras ' + (prox.length - 1) + ' atividades', prox.slice(1).map(x => tkt(x, quandoE(x.d) + (x.min ? '. ' + dura(x.min) : '')))),
          h('p', { style: 'margin-top:16px' }, h('b', null, 'Para fechar o trimestre: '), g.q[tri]),
          ps.map((x, j) => h('label.t' + (j === px ? '.vez' : ''), null, h('input', { type: 'checkbox', id: 'ps' + g.id + j, checked: x.ok, click: () => poe(ps.map((y, k) => (k === j ? { ...y, ok: !y.ok } : y))) }), h('span', null, x.t))),
          det('m' + g.id, ps.length ? 'Mais passos e o ano inteiro' : 'Quebrar em passos pequenos', h('form.l', { id: 'fps_' + g.id }, h('input', { type: 'text', id: 'np' + g.id, maxlength: 120, autocomplete: 'off', 'aria-label': 'Novo passo: ' + g.n, placeholder: 'Um passo que cabe em um dia' }), h('button', null, 'Pôr')), ps.length > 0 && bt('Limpar os feitos', () => poe(ps.filter(x => !x.ok)), 'lk'), h('p', null, g.por), h('div.tri', null, g.q.map((t, k) => h('div', null, h('b', null, ['Jan a mar', 'Abr a jun', 'Jul a set', 'Out a dez'][k]), h('p', null, t)))))));
      })),
      CI.meses({ h, bt, D, M, hoje: d, desenha, br, ativos: at, chegadas: CC.chegadas(D) }),
      CB.bingo({ h, bt, D, M, hoje: d, salva, desenha, br }),
      CI.atelie({ h, bt, M, hoje: d, desenha, br }),
      h('h2', null, 'Carta para o Alexandre de dezembro'), ct.t && (abre || !ct.lac) && abre ? h('p.carta', null, ct.t) : ct.lac ? [CB.envelope(h, br(ct.at)), bt('Escrever outra', () => salva('carta_2027', { ...ct, lac: false }), 'lk')]
        : h('form', { id: 'fcarta' }, h('p', null, 'O que você quer ter para contar no fim de 2027? Escreva, lacre e só leia em dezembro.'), h('textarea', { id: 'carta', rows: 5, maxlength: 4000, 'aria-label': 'Carta' }, ct.t || ''), h('div.row', null, h('button', null, 'Lacrar a carta'), bt('Não sei o que escrever', () => window.CentralIA.pergunta('Me ajude a escrever a carta para 2027'), 'q', { id: 'ctIa' }))),
      futuro()];
  }
  // ---------- Tarefa, tempo e meta ----------
  const semTempo = x => x.replace(/\s*\((?:\d+\s?h\s?\d*|\d+ min)\)/, ''), dura = m => (m < 60 ? m + ' min' : hm(m));
  // A meta de uma tarefa: pela habilidade ou pelas palavras guardadas em cada meta
  const metaDe = (x, k) => D.metas.find(g => k && (g.ks || []).includes(k)) || D.metas.find(g => g.re && new RegExp(g.re, 'i').test(x));
  const metaT = x => (x.g ? D.metas.find(g => g.id === x.g) : metaDe(x.t, x.k));
  // treinos2 = { de, l }: o treino fixo muda sozinho a partir de uma data
  const fixoDe = d => (D.treinos2 && d >= D.treinos2.de ? D.treinos2.l : D.treinos)[dt(d).getDay()];
  const treinoDe = d => { const pr = aj().prim && (D.acomp || []).find(a => a.k === aj().prim && a.url); if (pr) return { id: d + '_t', t: pr.n, min: +pr.min || 10, u: pr.url }; const x = fixoDe(d); return { id: d + '_t', t: x[1], min: parseInt(x[2], 10) || 0, u: x[3] }; };
  const itens = d => [...tarefas(d).map(x => ({ id: x.id, t: semTempo(x.t), min: Math.round(horas(x.t) * 60), g: metaT(x) })), ...(parado(d) ? [] : [treinoDe(d)].map(x => ({ ...x, g: metaDe(x.t) })))];
  const marcosDe = d => (D.marcos || []).filter(x => x[0] === d).map(x => x[1]);
  const miudo = x => [x.min ? dura(x.min) : '', x.g ? 'Para: ' + (x.g.c || x.g.n) : ''].filter(Boolean).join('. ');
  // Ritmo: do que já devia estar feito até ontem, quanto foi feito. Dia parado e tarefa dispensada não contam.
  function ritmo(g) {
    const d = hj(), ini = D.fases[0][0], de = ini > soma(d, -13) ? ini : soma(d, -13); let dev = 0, fez = 0, px = null;
    for (let x = de; x < d; x = soma(x, 1)) if (!parado(x)) for (const i of itens(x)) if (i.g === g && !(M[i.id] && M[i.id].skip)) { dev++; if (ok(i.id)) fez++; }
    for (let x = d, n = 0; n < 45 && !px; n++, x = soma(x, 1)) if (!parado(x)) { const i = itens(x).find(y => y.g === g && !fora(y.id)); if (i) px = { ...i, d: x }; }
    const atras = dev - fez, st = !dev ? 'Começando' : !atras ? 'Em dia' : atras === 1 ? '1 atrasada' : atras + ' atrasadas', pz = (g.prazo || []).find(p => p[0] >= d);
    return { dev, fez, atras, st, px, pz, faltam: pz ? Math.round((dt(pz[0]) - dt(d)) / 864e5) : null };
  }
  const metaTx = g => g.mt || g.ate + g.u + ' ' + g.m;
  // ---------- Atividade: a ficha de uma tarefa ----------
  const abreT = id => { ficha = id; aberto.delete('tEd'); if (aba !== 'tarefa') deT = aba; vai('tarefa'); };
  const achaT = id => { if (/_t$/.test(id)) { const d = id.slice(0, 10), x = treinoDe(d); return { ...x, d, de: d, tt: x.t, treino: true, orig: x.t }; } const x = CT.todas(D, M).find(y => y.id === id); return x && { ...x, tt: semTempo(x.t), min: Math.round(horas(x.t) * 60), as: (M[chaveT(x)] || {}).as }; };
  // Linha de lista: caixa de feito e o nome que abre a ficha
  const tkt = (x, q) => h('div.tl', null, h('input', { type: 'checkbox', id: 'k' + x.id, 'data-k': x.id, checked: ok(x.id), 'aria-label': 'Feito: ' + semTempo(x.t) }), h('div', null, bt(semTempo(x.t), () => abreT(x.id), 'lk tt', { id: 'a' + x.id, 'data-u': 'Abrir atividade' }), q && h('small', null, q)));
  // Próximo dia que não é folga, viagem nem férias
  const proxDia = d => { let n = soma(d, 1); for (let i = 0; i < 60 && parado(n); i++) n = soma(n, 1); return n; };
  function tarefa() {
    const x = achaT(ficha); if (!x) { aba = 'hoje'; return hoje(); }
    return [musicaB(), CP.tela({ br, tarefas: daMeta, D, M, h, bt, det, x, salva, marca, ok, url, copia, soma, quandoE, dura, prox: proxDia(x.d > hj() ? x.d : hj()), hoje: hj(), g: metaT(x), metas: D.metas, vai, volta: () => vai(deT === 'tarefa' ? 'hoje' : deT), sql: q => { sqlQ = q; vai('sql'); }, lab: l => { const x = CL.acha(l[0]), f = (M['lab_' + l[0]] || {}).f || {}; deLab = true; abreLab(l[0], (l[1] && !f[l[1]] ? l[1] : (x.M.find(m => !f[m.id]) || x.M[0]).id)); } })].flat(2);
  }
  const varios = l => { l.forEach(([id, v]) => { M[id] = CT.comNome(D, M, id, v); pend[id] = Date.now() + Math.random(); }); guarda(); desenha(); envia(); };
  const sql = () => [!ficha && !sqlQ && sub(SUBT), (ficha || sqlQ) && bt('Voltar', () => (ficha ? vai('tarefa') : vai('treinar')), 'lk', { id: 'tVolta' }), CS.tela({ h, bt, det, M, desenha, casca: c => CL.acha('dbx').casca({ h, ic: CL.ic, k: (id, x, cl, nm) => h('button' + (cl ? '.' + cl.trim().split(/\s+/).join('.') : ''), { type: 'button', 'data-lb': id, 'aria-label': nm || null, click: () => st(CL.acha('dbx').G[id] || 'Este botão é só da tela de treino.') }, x) }, 'sb-sql', c, '.dbsql'), salva, varios, copia, hoje: hj(), quais: sqlQ })];
  // Calendário: o que é compromisso, passo do plano e chegada de meta, no mesmo lugar
  const chaveT = x => (x.nova ? 'tn_' + x.id.slice(2) : 'ed_' + x.id);
  const cal = () => CC.tela(calO());
  function calO() {
    const hoje = hj(), todas = () => CT.todas(D, M).filter(x => !x.del && !(M[x.id] && M[x.id].skip)).map(x => ({ ...x, tt: semTempo(x.t), min: Math.round(horas(x.t) * 60), as: (M[chaveT(x)] || {}).as })).sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : x.ord - y.ord));
    const poe = l => { l.forEach(([k, v]) => { M[k] = v; pend[k] = Date.now() + Math.random(); }); guarda(); desenha(); envia(); };
    const at = ativos(); return { move: (x, d) => salva(chaveT(x), { ...M[chaveT(x)], d: x.nova || d !== x.de ? d : undefined, mv: undefined, at: hoje }), h, bt, det, salva, D, M, hoje, soma, dt, iso, br, dura, desenha, todas, ok, fora, tkt, parado, poe, fonte: fonteAg(), vivo: !!AG && !agMsg, cel: matchMedia('(max-width:760px)').matches, ativo: x => at.has(x), agenda: agendaDia, eventos: eventosAg, tipo: tipoDia, livre: tempoLivre, cartoes, chave: chaveT, A, metaId: x => (metaT(x) || {}).id || '',
      decide: (c, v) => { const k = 'cc_' + c.id, a = M[k] || {}, l = []; let tn = a.tn || ''; if (v === 'sim') { let n = c.abre && c.abre > hoje ? c.abre : soma(hoje, 1); while (parado(n) && n < c.fecha) n = soma(n, 1); tn = tn || 'tn_' + Date.now(); l.push([tn, { t: 'Fazer a inscrição: ' + c.n + ' (30 min)', d: n, g: '', at: hoje }]); } else if (tn) l.push([tn, { ...M[tn], del: true, at: hoje }]); poe([...l, [k, { v, tn, at: hoje }]]); } };
  }
  // Uma vez por dia, o que ficou para trás muda de dia sozinho (regras em central-rola.js). Dá para desfazer.
  function autoPlano() {
    const d = hj(), k = 'ajd_' + d; if (!D || M[k]) return;
    const ont = M['av_' + soma(d, -1)] || {}, tudo = CT.todas(D, M).filter(x => !x.del && !(M[x.id] && M[x.id].skip)).map(x => ({ ...x, tt: semTempo(x.t), min: Math.round(horas(x.t) * 60) })).sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : x.ord - y.ord));
    const r = CR.rola({ hoje: d, tudo, soma, fora, parado, livre: tempoLivre, leve: ['tempo', 'cansaco'].includes(ont.m), mudou: x => (M[chaveT(x)] || {}).mv || 0, prazo: x => { const g = metaT(x), p = g && (g.prazo || []).find(y => y[0] >= d); return p ? p[0] : ''; } });
    if (!r.mover.length && !r.largar.length) return;
    const an = [], l = []; r.mover.forEach(([x, n]) => { const c = chaveT(x); an.push([c, M[c] || { at: d }]); l.push([c, { ...M[c], d: n, mv: ((M[c] || {}).mv || 0) + 1, at: d }]); }); r.largar.forEach(x => { an.push([x.id, { ok: false, at: d }]); l.push([x.id, { ok: false, skip: true, at: d }]); });
    varios([...l, [k, { at: d, an, mv: r.mover.map(([x, n]) => [x.id, x.d, n]), lg: r.largar.length }]]);
  }
  const avisoPlano = d => { const k = 'ajd_' + d, a = M[k]; if (!a || a.visto || a.volta) return null;
    return h('section.notou', { id: 'avP' }, h('h2', { 'data-s': 'Plano ajustado' }, 'Arrumei o seu plano'), a.mv.length > 0 && [h('p', null, 'O que não foi feito não acumulou em um dia só. Mudou assim:'), h('ul', null, a.mv.map(([id, de, n]) => { const x = achaT(id); return x && h('li', null, h('b', null, quandoE(n) + ': '), bt(x.tt, () => abreT(id), 'lk tt', { id: 'mv' + id })); }))],
      a.lg > 0 && h('p', null, a.lg === 1 ? 'Uma tarefa diária antiga saiu da conta: vale a de hoje.' : a.lg + ' tarefas diárias antigas saíram da conta: vale a de hoje.'), h('div.row', null, bt('Está bom', () => salva(k, { ...a, visto: true }), '', { id: 'avOk' }), bt('Desfazer', () => varios([...a.an, [k, { ...a, volta: true }]]), 'q', { id: 'avDz' }))); };
  // O que a Central não muda sozinha: tinha hora marcada, não coube antes do prazo ou já mudou três vezes
  const decidir = (l, d) => { const x = l[0], tt = semTempo(x.t), hora = CR.marcada(tt), c = chaveT(x), mv = (M[c] || {}).mv || 0, poe = n => salva(c, { ...M[c], ...n, d, mv: 0, at: d });
    return h('section.notou', { id: 'dec' }, h('h2', { 'data-s': 'Você decide' }, hora ? 'Isto aconteceu?' : 'Esta precisa de você' + (l.length > 1 ? ' (1 de ' + l.length + ')' : '')), h('p', null, bt(tt, () => abreT(x.id), 'lk tt', { id: 'decT' }), ' Era para ' + quandoE(x.d) + '.', !hora && (mv >= 3 ? ' Já mudou de dia três vezes. Diminua ou tire.' : (M['ajd_' + d] || {}).volta ? ' Você desfez a mudança. Escolha o que fazer com ela.' : ' Não achei dia com tempo antes do prazo.')),
      h('div.row', null, hora ? [bt('Sim', () => marca(x.id, true), '', { id: 'decS' }), bt('Não', () => salva(x.id, { ok: false, skip: true, at: d }), 'q', { id: 'decN' })] : [bt('Fazer hoje', () => poe({}), '', { id: 'decH' }), bt('Só 10 minutos hoje', () => poe({ t: tt + ' (10 min)' }), 'q', { id: 'decM' }), bt('Tirar do plano', () => salva(x.id, { ok: false, skip: true, at: d }), 'q', { id: 'decN' })])); };
  // Fechar o dia: rendeu ou não, e o que atrapalhou. A resposta muda o dia seguinte.
  const MOT = [['tempo', 'Faltou tempo'], ['cansaco', 'Cansaço'], ['duvida', 'Não entendi'], ['distracao', 'Distração'], ['imprevisto', 'Imprevisto']];
  const RESP = { tempo: 'Amanhã fica mais leve: no máximo 1h30 de atividades. O resto vai para outros dias.', cansaco: 'Amanhã fica mais leve: no máximo 1h30 de atividades. Durma cedo hoje.', duvida: 'Abra a atividade que travou e toque em "Não entendi, me explique".', distracao: 'Amanhã, abra esta página antes das redes e faça só os primeiros 10 minutos.', imprevisto: 'Acontece. O que faltou muda de dia sozinho, sem acumular.' };
  const avalia = d => { const k = 'av_' + d, a = M[k], t = itens(d).find(x => !fora(x.id));
    return h('div.avd', null, h('p', null, 'O dia rendeu?'), h('div.row', null, [[2, 'Rendeu'], [1, 'Mais ou menos'], [0, 'Não rendeu']].map(([r, n]) => bt(n, () => salva(k, { r, m: r === 2 ? '' : (a || {}).m || '', at: d }), 'q', { id: 'av' + r, 'aria-pressed': String(!!a && a.r === r) }))),
      a && a.r < 2 && [h('p', null, 'O que mais atrapalhou?'), h('div.row', null, MOT.map(([m, n]) => bt(n, () => salva(k, { ...a, m }), 'q', { id: 'am_' + m, 'aria-pressed': String(a.m === m) })))],
      a && (a.r === 2 || a.m) && h('p.rs', { role: 'status' }, a.r === 2 ? 'Boa. Dia fechado.' : RESP[a.m], a.m === 'duvida' && t && [' ', bt('Abrir: ' + t.t, () => abreT(t.id), 'lk', { id: 'avA' })])); };
  const quandoE = x => (x === hj() ? 'hoje' : x === soma(hj(), 1) ? 'amanhã' : W[dt(x).getDay()] + ', ' + br(x));
  // Atividades que puxam um objetivo. Descanso e dia livre não contam.
  let cmSel = '';
  const daMeta = g => CT.todas(D, M).filter(x => !x.del && !x.livre && !/^(descans|dia livre)/i.test(x.t) && (metaT(x) || {}).id === g.id).map(x => ({ id: x.id, d: x.d, t: semTempo(x.t), ok: ok(x.id), em: (M[x.id] || {}).at }));
  // Ouvir meu dia: junta o que já está na tela em um roteiro curto. A música fica guardada só neste aparelho.
  let ouvAb = false; const musP = v => { try { if (v === undefined) return localStorage.getItem('central_musica') === '1'; localStorage.setItem('central_musica', v ? '1' : '0'); } catch (e) { /* sem espaço */ } return !!v; };
  function montaDia() {
    const d = hj(), n = Math.floor(dt(d) / 864e5), ts = tarefas(d).filter(x => !fora(x.id)), tp = tipoDia(d), dia = D.dias.find(x => x.d === d), folga = tp ? tp.n : dia && dia.f ? 'descanso' : '', g = ts.map(metaT).find(Boolean) || D.metas[0], c = CW.conta(g, daMeta(g), d), T = window.CentralTermos.lista, me = (D.melhorar || [])[Math.floor((n + 3) / 7) % Math.max(1, (D.melhorar || []).length)];
    return { hora: new Date().getHours(), diaTx: W[dt(d).getDay()] + ', ' + br(d), dura, folga, tarefas: ts.map(x => ({ t: semTempo(x.t), min: Math.round(horas(x.t) * 60), pq: (CT.guia(D, x) || {}).pq })), agenda: agendaDia(d), pilula: T[n % T.length], caminho: { obj: g.n, parada: c.p.t, dias: c.dias, frase: CW.frase(c, br), por: g.por }, datas: (D.marcos || []).filter(x => x[0] > d && x[0] !== c.p.d).slice(0, 2).map(x => [br(x[0]), x[1]]), melhorar: me && [me[0], me[2]] };
  }
  const ouvir = () => OUV.tela({ h, bt, det, re: () => { if (aba === 'hoje') desenha(); }, monta: montaDia, abrir: ouvAb, liga: v => { ouvAb = v; }, mus: musP(), setMus: musP, ouvi: () => marca('ouv_' + hj(), true) });
  // Música para estudar: liga e desliga em Treinar e nas atividades. Guarda o dia para comparar com e sem música.
  let musEm = 0; const musicaB = () => OUV.musica.tem() && h('p.mus', null, bt(OUV.musica.on() ? 'Desligar a música calma' : 'Estudar com música calma', () => { if (OUV.musica.on()) { OUV.musica.desliga(); if (Date.now() - musEm > 3e5) marca('mus_' + hj(), true); } else { OUV.musica.liga(); musEm = Date.now(); } desenha(); }, 'lk', { id: 'musB', 'aria-pressed': String(OUV.musica.on()), 'data-u': 'Música' }));
  const caminho = ab => { const g = ab.map(metaT).find(Boolean); return CW.tela({ h, bt, metas: D.metas, sel: cmSel || (g || {}).id, troca: k => { cmSel = k; desenha(); }, tarefas: daMeta, hoje: hj(), br, quandoE, abreT, ceu: CM.ceu() }); };
  const linhaMeta = g => { const q = ritmo(g); return h('div.rm' + (q.atras > 0 ? '.at' : ''), null, h('b', null, h('span.et', null, 'Objetivo '), g.n), h('span.rs', null, q.st), h('p', null, h('span.et', null, 'Meta '), metaTx(g)), h('p', null, h('span.et', null, 'Atividade '), q.px ? [bt(q.px.t, () => abreT(q.px.id), 'lk tt', { id: 'rm' + g.id, 'data-u': 'Abrir atividade' }), ' ' + quandoE(q.px.d)] : 'nenhuma no plano. Escolha uma no Mural.'), h('p.g', null, [q.pz && q.pz[1] + (q.faltam ? ' em ' + q.faltam + (q.faltam === 1 ? ' dia' : ' dias') : ' é hoje'), q.dev && q.fez + ' de ' + q.dev + ' feitos do que já passou'].filter(Boolean).join('. '))); };
  // Ideia do dia: escrita pela análise diária. A resposta dele ensina a próxima.
  const ideia = () => { const d = hj(), x = Object.entries(M).filter(([k, v]) => k.startsWith('in_') && v && v.t && !v.resp && k.slice(3) <= d && k.slice(3) >= soma(d, -2)).sort((a, b) => (a[0] < b[0] ? 1 : -1))[0]; if (!x) return null; const [id, v] = x, rs = q => salva(id, { ...v, resp: q, em: d });
    return h('section.notou.ideia', null, h('h2', { 'data-s': 'Ideia do dia' }, v.t), h('p', null, v.x), h('div.row', null, v.ir && TELAS.includes(v.ir) && bt(v.b || 'Ver', () => { rs('usou'); vai(v.ir); }), bt('Boa ideia', () => rs('boa'), 'q'), bt('Não serve', () => rs('nao'), 'q'))); };
  function opcoes() {
    const d = hj(), hje = itens(d).filter(x => !fora(x.id)).map(x => ({ t: x.t, min: x.min || 15, quando: 0, pq: (x.min ? dura(x.min) + '. ' : '') + 'Está no plano de hoje' + (x.g ? ' e serve para: ' + (x.g.c || x.g.n) + '.' : '.'), vai: () => abreT(x.id) }));
    const dep = CT.todas(D, M).filter(x => !x.del && !x.livre && x.d > d && x.d <= soma(d, 4) && !fora(x.id)).map(x => { const g = metaT(x), m = Math.round(horas(x.t) * 60); return { t: semTempo(x.t), min: m, quando: 2, pq: dura(m) + '. É de ' + quandoE(x.d) + '. Feita agora, alivia esse dia' + (g ? ' e serve para: ' + (g.c || g.n) + '.' : '.'), vai: () => abreT(x.id) }; });
    const p = CL.proxima(M); return [...hje, ...(p ? [{ t: p[0].n + ': ' + p[1].t, min: p[1].min, quando: 1, pq: p[1].min + ' min. É a próxima missão do seu treino de dados.', vai: () => abreLab(p[0].k, p[1].id) }] : []), ...dep.filter(x => x.min)];
  }
  function hoje() {
    const d = hj(), H = new Date(), dia = D.dias.find(x => x.d === d), tp = tipoDia(d), casa = tp && tp.tipo === 'feriado', folga = (dia && dia.f) || (tp && !(casa && usar === d)), ts = tarefas(d), tr = fixoDe(d);
    const ab = ts.filter(t => !fora(t.id)), a = !folga && ab[0], card = !a && !folga && !ts.length && cartoes().find(c => c.col === 'fazendo');
    const tit = folga ? (dia && dia.f && ts[0] ? ts[0].t : casa ? 'Feriado: ' + tp.n : tp ? 'Hoje não tem tarefa' : 'Descanso') : a ? a.t : card ? card.t : ts.length ? 'O principal de hoje acabou' : 'Dia livre';
        const acao = h('div', { id: 'acao' });
    if (a || card) {
      acao.append(h('div.row', null, a && bt('Ver como fazer', () => abreT(a.id), 'p', { id: 'comoF' }), ...(tempoLivre(d) < 45 ? [['Só 10 min', 6e5]] : [['Começar 25 min', 15e5]]).map(([x, y]) => bt(x, () => poeFim(Date.now() + y), a ? 'o' : 'p')), a && bt('Já fiz', () => marca(a.id, true), 'o')));
      if (gat) acao.append(h('form.l', { id: 'fg' }, h('input', { type: 'text', id: 'gi', maxlength: 80, 'aria-label': 'Momento do dia que inicia o estudo', value: gatilho() }), h('button.p', null, 'Salvar')));
      else acao.append(h('p', null, 'Quando eu ', bt(gatilho(), () => { gat = true; desenha(); $('gi').focus(); }, 'lk'), ', abro esta página e começo.'));
    } else if (casa && folga) acao.append(...(dia && dia.f ? [h('p', null, 'Descanse sem culpa.')] : [h('p', null, 'Descanse sem culpa. Se quiser, aproveite um pouco do dia.'), bt('Quero usar o dia', () => { usar = d; desenha(); }, 'o')]));
    else if (tp && folga) acao.append(h('p', null, tp.n + '. Aproveite: hoje a Central não cobra nada.'));
    else if (!folga) acao.append(h('p', null, 'Pode parar por aqui. Amanhã tem mais.'));
    const cron = h('div', { id: 'cron', hidden: true }, h('div', { id: 'tempo', role: 'timer' }), h('p', { id: 'cronMsg' }), h('div.row', null, a && bt('Terminei', () => { poeFim(0); marca(a.id, true); }, 'p'), bt('Fiz um pouco', () => { poeFim(0); marca(d + '_pouco', true); }, 'o'), bt('Parar', () => poeFim(0), 'lk')));
    const frases = tr[3] === '#es' && !folga;
    const velhas = CT.todas(D, M).filter(x => !x.del && !x.livre && x.d < d && !fora(x.id)).sort((x, y) => (x.d < y.d ? -1 : 1)), atras = velhas.filter(x => !parado(x.d)), folgas = velhas.filter(x => parado(x.d));
    const nl = CM.AREAS.filter(l => CM.valor(M['gd_' + d], l) != null || CM.estado(l.k, d, M, A) === 'v').length, trocaL = () => { aberto.has('areas') ? aberto.delete('areas') : aberto.add('areas'); dm = 0; desenha(); };
    // Três passos por dia. Cada um concluído faz o sol subir; os três fecham o dia.
    const tj = treinoDe(d), pri = a || ts[0], it = x => (x ? itens(d).find(y => y.id === x.id) : null), mi = x => (x ? miudo(x).replace(/\.? ?Para: .*$/, '') : ''), levaA = x => { const p = x && CW.leva(metaT(x), x.d, d); return p ? 'Leva a: ' + p.t.replace(/, \d.*$/, '') + ', ' + br(p.d) : ''; };
    const av = M['av_' + d], passos = folga ? [] : [
      [pri ? semTempo(pri.t) : card ? card.t : 'Dia sem tarefa no plano', !a && !card || ok(d + '_pouco'), a && [bt('Abrir', () => abreT(a.id), '', { id: 'ab1' }), bt('Já fiz', () => marca(a.id, true), 'q')], null, [aj().curta && a ? 'Hoje vale fazer só 10 min' : mi(it(pri)), levaA(pri)].filter(Boolean).join('. '), ok(d + '_pouco') ? d + '_pouco' : pri && fora(pri.id) && pri.id, pri && pri.id],
      [tj.t, ok(tj.id), tj.u === '#rev' ? bt('Abrir', () => vai('mais'), 'q') : /^https/.test(tj.u) ? h('a.b.q', { href: tj.u, target: '_blank', rel: 'noopener', 'data-app': ((D.acomp || []).find(x => url(x.url || '') === tj.u) || {}).k }, 'Abrir') : null, tj.id, mi(it(tj)), tj.id, tj.id],
['Fechar o dia: rendeu?', !!av || nl === 6, bt(aberto.has('areas') ? 'Fechar' : 'Responder', trocaL, 'q', { id: 'lgV' }), null, av ? ['Não rendeu', 'Mais ou menos', 'Rendeu'][av.r] : '1 min, no fim do dia', null, null]];
    // O que mais está no plano de hoje, e o amanhã inteiro
    const extra = ts.filter(x => x !== pri), falta = folga ? 0 : itens(d).filter(x => !fora(x.id)).reduce((s, x) => s + x.min, 0), tl = tempoLivre(d), am = soma(d, 1), ta = tipoDia(am), da = D.dias.find(x => x.d === am), ia = itens(am), sa = ia.reduce((s, x) => s + x.min, 0);
    const cel = matchMedia('(max-width:760px)').matches; // no celular a lista vem antes do mapa
    const amanha = h('section.am', null, h('h2', { 'data-s': 'Amanhã' }, 'Amanhã, ' + W[dt(am).getDay()]), marcosDe(am).map(x => h('p', null, h('b', null, x))), ta && h('p', null, h('b', null, ta.n), '. A Central não cobra estudo.'),
      ia.length ? h('ol.lam', null, ia.map(x => h('li', null, bt(x.t, () => abreT(x.id), 'lk tt', { id: 'am' + x.id, 'data-u': 'Abrir atividade' }), miudo(x) && h('small', null, miudo(x))))) : !ta && h('p', null, 'Nada no plano ainda.'), agendaDia(am).length > 0 && h('ul.g', null, agendaDia(am).map(e => linhaAg(e, am))), sa > 0 && !parado(am) && h('p.g', null, 'Soma ' + dura(sa) + '. Comece pela primeira.'));
    // A próxima data marcada, quando está a até 14 dias
    const vem = (D.marcos || []).map(x => [x[0], x[1], Math.round((dt(x[0]) - dt(d)) / 864e5)]).filter(x => x[2] > 0 && x[2] <= 14).sort((x, y) => x[2] - y[2]).slice(0, 1);
    const nf = passos.filter(x => x[1]).length, luz = folga ? 1 : nf / 3, sq = sequencia(), vez = passos.findIndex(x => !x[1]);
    const resto = [
      !folga && det('novaT', 'Pôr uma atividade no plano', h('form', { id: 'fnt' }, h('p', null, h('label', { for: 'ntT' }, 'O que fazer'), h('input', { type: 'text', id: 'ntT', maxlength: 160, autocomplete: 'off' })), h('div.duo', null, h('p', null, h('label', { for: 'ntM' }, 'Minutos'), h('input', { type: 'text', id: 'ntM', inputmode: 'numeric', maxlength: 3 })), h('p', null, h('label', { for: 'ntD' }, 'Dia'), h('input', { type: 'date', id: 'ntD', min: d, value: d })), h('p', null, h('label', { for: 'ntG' }, 'Serve para qual meta?'), h('select', { id: 'ntG' }, h('option', { value: '' }, 'Nenhuma'), D.metas.map(g => h('option', { value: g.id }, g.n))))), h('button', null, 'Pôr no plano'))),
      !folga && CI.escolhe({ h, bt, desenha, lista: opcoes }),
      amanha,
      !folga && CI.melhora({ h, bt, D, M, hoje: d, br, decide: calO().decide, vai, ok, marca }),
      h('p', null, bt('Ver a semana e o mês no calendário', () => vai('cal'), 'lk', { id: 'hCal' })),
      CN.nota(oNovo()),
      ideia(),
      cel && h('section.agora.dia0.somapa', { style: CM.ceu() }, h('h2', null, 'Como foi o dia?'), mapa(d)),
      blocoAgenda(d),
      frases && [0, 1, 2].map(i => D.frases[(Math.floor(dt(d) / 864e5) * 3 + i) % D.frases.length]).map(x => h('div.par', null, h('div.row', null, h('b', { lang: 'es' }, x[0]), bt('Ouvir', () => fala(x[0]), 'q')), h('p.g', null, x[1]))),
      h('form.l', { id: 'fi', style: 'margin:26px 0' }, h('input', { type: 'text', id: 'nova', maxlength: 200, autocomplete: 'off', placeholder: 'Tirar uma ideia da cabeça', 'aria-label': 'Nova ideia' }), h('button', null, 'Guardar')),
      h('p', null, bt('Fazer ' + rodada() + ' perguntas em vez do Reels', () => { novaMao(); vai('treinar'); }, 'q'), ' ', bt('Ver o que já fiz', () => vai('painel'), 'lk')),
      !folga && det('resto', 'Bom para todo dia: ler e mexer o corpo', tk(d + '_ler', 'Ler 10 minutos'), tk(d + '_corpo', 'Mexer o corpo')),
      !folga && folgas.length > 0 && det('folgas', 'Era para os dias de folga (' + folgas.length + ')', folgas.map(t => tkt(t))),
      h('p', { style: 'margin-top:26px' }, bt('Quanto tempo gastei e onde cliquei', () => vai('uso'), 'lk', { id: 'irUso' }), ' ', bt('Fechar a semana, plano e ajustes', () => vai('mais'), 'lk'), ' ', bt('Compartilhar por link', () => vai('links'), 'lk', { id: 'irL' }))
    ];
    return [
      h('section.agora.dia0', { style: CM.ceu() }, CM.astro(), h('p', null, W[H.getDay()] + ', ' + br(d) + (sq ? '. ' + sq + (sq === 1 ? ' dia seguido' : ' dias seguidos') : '')), h('h1', { id: 'tit', 'data-s': 'Tarefa principal' }, luz === 1 && !folga ? 'Dia fechado. Pode largar o celular' : semTempo(tit)), acao, cron, !cel && mapa(d)),
      ouvir(),
      marcosDe(d).map(x => h('p.norte', null, h('b', null, 'Hoje: ' + x))),
      vem.map(x => h('p.norte', null, h('b', null, x[1] + ': '), (x[2] === 1 ? 'é amanhã' : 'faltam ' + x[2] + ' dias') + ', ' + W[dt(x[0]).getDay()] + ', ' + br(x[0]) + '.')),
      avisoPlano(d),
      !folga && [h('h2.hj', null, 'Hoje, nesta ordem'), h('p.g', null, falta ? 'Faltam ' + dura(falta) + ' do plano.' + (falta > tl && tl < 10 ? ' O dia está no fim: faça só o 1, dez minutos já valem. O resto muda de dia sozinho.' : falta > tl ? ' Você tem cerca de ' + dura(Math.floor(tl / 15) * 15) + ' livres: faça o 1 e o 2, o resto muda de dia sozinho.' : '') : 'O plano de hoje está completo.')],
      !folga && h('ol.passos', { 'aria-label': 'O que fazer hoje' }, passos.map((x, i) => h('li' + (x[1] ? '.fez' : i === vez ? '.vez' : ''), null, h('span.pn', { 'aria-hidden': 'true' }, x[1] ? '\u2713' : String(i + 1)), h('span', null, x[6] ? bt(x[0], () => abreT(x[6]), 'lk tt', { id: 'pt' + i, 'data-u': 'Abrir atividade' }) : x[0], x[1] && h('span.so', null, ', feito'), x[4] && h('small', null, x[4])), h('span.ac', null, !x[1] && x[2], x[1] && x[5] && bt('Desfazer', () => marca(x[5], false), 'lk', { id: 'dz' + i, 'aria-label': 'Desfazer: ' + x[0] }), x[1] && i === 2 && bt(aberto.has('areas') ? 'Fechar' : 'Ver e mudar', trocaL, 'lk', { id: 'lgV' }), !x[1] && x[3] && bt('Fiz', () => marca(x[3], true), 'q', { id: 'pz' + i })), i === 2 && aberto.has('areas') && [avalia(d), det('seis', 'As 6 áreas da vida (opcional), ' + nl + ' de 6', CP.lugares({ h, bt, CM, M, A, br, salva, hoje: d, d: soma(d, -dm), atras: dm, muda: n => { dm = Math.min(13, Math.max(0, dm + n)); desenha(); } }))]))),
      !folga && extra.length > 0 && [h('h3', null, 'Se der tempo'), extra.map(x => tkt(x, mi(it(x))))],
      !folga && atras.length > 0 && decidir(atras, d),
      destaque() || notou(),
      caminho(ab),
      ...(aj().foco ? [det('restoDia', 'Ver o resto do dia', resto)] : resto)
    ];
  }
  const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function listaP() {
    const b = semAcento(busca).split(/\s+/).filter(Boolean);
    const l = P.filter(p => (b.length || !filtro || p[2] === filtro) && b.every(x => semAcento([p[0], p[1], p[3], p[5]].join(' ')).includes(x)));
    const gs = [...new Set(l.map(p => p[1]))];
    return [h('p.g', { role: 'status' }, l.length + (l.length === 1 ? ' projeto' : ' projetos')), gs.map(g => [h('h2', null, g), l.filter(p => p[1] === g).map(p => h('article.pj', null,
      h('div.row.entre', null, h('h3', null, p[0]), h('span.sit.' + p[2], null, SIT[p[2]])), h('p', null, p[3]),
      p[4].length > 0 && h('div.row', null, p[4].map((x, i) => h('a.b' + (i ? '.q' : ''), { href: url(x[1]), target: '_blank', rel: 'noopener' }, x[0]))),
      p[5] && h('p', null, h('span.g', null, 'No computador: '), h('code', null, p[5]), ' ', bt('Copiar', e => { const b2 = e.currentTarget; navigator.clipboard.writeText(p[5]).then(() => { b2.textContent = 'Copiado'; }, () => { b2.textContent = 'Não copiou'; }); }, 'lk'))))]),
      !b.length && filtro && l.length < P.length && h('p', null, bt('Ver todos os ' + P.length + ' projetos', () => { filtro = ''; desenha(); }, 'q', { id: 'pjTodos' }))];
  }
  // Notinha de atualizações: o que chegou desde a última visita e se alguma leitura atrasou
  const vivo = () => ({ n: AG && !agMsg ? agendas().length : 0 });
  let vistoAntes = null;
  const oNovo = () => ({ h, bt, det, D, M, hoje: hj(), vai, salva, vivo: vivo(), TELAS, irAg, sites: CO.sites, antes: vistoAntes, pede: (s, tx) => { const id = 'fila_' + Date.now(); M[id] = { t: tx.slice(0, 600), site: s, st: 'novo', at: hj() }; pend[id] = Date.now() + Math.random(); guarda(); envia(); } });
  // Abrir a tela já conta como visto. A marca "Nova" fica até ele sair dela.
  function novo() { if (vistoAntes == null) { vistoAntes = CN.visto(M); const u = CN.lista(M)[0]; if (u && u.em > vistoAntes) { M.nv_visto = { em: u.em }; pend.nv_visto = Date.now() + Math.random(); guarda(); envia(); } } return [sub(SUBJ), CN.tela(oNovo())]; }
  function projetos() {
    const i = h('input', { type: 'search', id: 'bp', placeholder: 'Buscar projeto', 'aria-label': 'Buscar projeto', value: busca });
    i.addEventListener('input', () => { busca = i.value; $('lp').replaceChildren(...listaP().flat(9)); });
    return [sub(SUBJ), h('section', { id: 'compL' }, h('h2', null, 'Compartilhar por link'), h('p', null, 'Escolha o que mostrar. A pessoa abre sem senha e só olha.'), h('div.row', null, bt('Minha Central', () => vai('links'), '', { id: 'cpC' }), h('a.b', { href: '/londres/#links' }, 'Londres'), h('a.b', { href: '/treinos/#links' }, 'Treinos'))), CO.tela({ h, bt, det, D, M, hoje: hj(), salva, varios, copia, url }), h('h2', null, 'Todos os projetos'), i, h('div.filtro', null, [['', 'Todos'], ...Object.entries(SIT)].map(([k, n]) => bt(n, () => { filtro = k; desenha(); }, 'q', { id: 'f' + k, 'aria-pressed': String(filtro === k) }))), h('div', { id: 'lp' }, listaP())];
  }
  // Decisão com motivo, ação e prazo. No prazo, a pergunta é o que aconteceu e o que ficou de lição.
  function decisoes() {
    const l = Object.entries(M).filter(([k, v]) => k.startsWith('dc_') && !v.del).map(([id, v]) => ({ id, ...v })).sort((a, b) => (a.ate < b.ate ? -1 : 1)), ab = l.filter(x => !x.res), fe = l.filter(x => x.res).reverse(), d = hj();
    const c = (i, r, p) => h('p', null, h('label', { for: i }, r), h('input', { type: 'text', id: i, maxlength: 300, autocomplete: 'off', ...p }));
    return [h('h2', null, 'Decisões e lições'), !l.length && h('p', null, 'Escreva por que decidiu e quando vai conferir. É assim que o próximo plano começa melhor.'),
      ab.map(x => h('div.par', null, h('b', null, x.dec), h('p.g', null, [x.por && 'Motivo: ' + x.por, x.acao && 'Ação: ' + x.acao, (x.ate < d ? 'Era para conferir em ' : 'Conferir em ') + br(x.ate)].filter(Boolean).join('. ')), det('fe' + x.id, x.ate <= d ? 'Como terminou?' : 'Fechar agora', h('form', { id: 'fdr_' + x.id }, c('res' + x.id, 'O que aconteceu'), c('lic' + x.id, 'O que aprendi'), h('button', null, 'Fechar decisão'))))),
      det('novadc', 'Registrar uma decisão', h('form', { id: 'fdc' }, c('dcd', 'O que decidi', { placeholder: 'Ex.: estudar só SQL até o dia 10' }), c('dcp', 'Por quê'), c('dca', 'Próxima ação'), h('p', null, h('label', { for: 'dct' }, 'Conferir em'), h('input', { type: 'date', id: 'dct', value: soma(d, 14) })), h('button', null, 'Registrar'))),
      fe.length > 0 && det('licoes', 'Lições (' + fe.length + ')', fe.map(x => h('div.par', null, h('b', null, x.lic || x.res), h('p.g', null, x.dec + '. Resultado: ' + x.res))))];
  }
  function quadro() {
    const cs = cartoes();
    return [sub(SUBJ), h('h2', null, 'Quadro'), h('p', null, 'No máximo 2 em Fazendo. Para começar outro, termine ou devolva um.'), avisoQ && h('p.erro', { role: 'alert' }, avisoQ),
      h('form.l', { id: 'fc' }, h('input', { type: 'text', id: 'novoc', maxlength: 200, autocomplete: 'off', 'aria-label': 'Novo cartão' }), h('button', null, 'Criar cartão')),
      h('div.quadro', null, COL.map(([k, n]) => {
        let l = cs.filter(c => c.col === k); const tot = l.length;
        if (k === 'feito') l = l.sort((a, b) => ((b.at || '') < (a.at || '') ? -1 : 1)).slice(0, 8);
        return h('div.col' + (k === 'fazendo' ? '.f' : ''), null, h('h3', null, h('span', null, n), h('span', null, tot + (k === 'fazendo' ? ' de 2' : ''))), tot ? l.map(c => h('div.cd', null, edit === c.id
          ? [h('input', { type: 'text', id: 'ed', maxlength: 200, 'aria-label': 'Editar cartão', value: c.t }), bt('Salvar', () => { const t = $('ed').value.trim(); edit = ''; t ? salva(c.id, { t, a: c.a || '', col: c.col, at: c.at || hj() }) : desenha(); })]
          : [h('p', null, c.t), h('small', null, c.a), h('select', { id: 's' + c.id, 'data-c': c.id, 'aria-label': 'Mover ' + c.t }, COL.map(x => h('option', { value: x[0], selected: x[0] === k }, x[1]))), bt('Editar', () => { edit = c.id; desenha(); $('ed').focus(); }, 'lk'), bt('Excluir', e => { const b = e.currentTarget; if (b.dataset.s) salva(c.id, { t: c.t, a: c.a || '', col: c.col, del: true }); else { b.dataset.s = 1; b.textContent = 'Confirmar exclusão'; } }, 'lk')])) : h('p.g', null, 'Vazio'));
      }))];
  }
  // ---------- Meu Atlas e meu uso ----------
  const ENT = 'central_entrada', entrada = v => { try { if (v === undefined) return localStorage.getItem(ENT) !== 'nao'; localStorage.setItem(ENT, v ? hj() : 'nao'); } catch (e) { /* sem espaço */ } return true; };
  function atlas() {
    if (!M.atlas) return [h('h1.tb', null, 'Meu Atlas'), h('p', null, 'O Atlas ainda não chegou neste aparelho. Abra com internet uma vez.')];
    const o = calO(); return CA.tela({ ...o, url, dados: M.atlas, projetos: P, val, abreT, vai, cartoes, entrada, chega: chegou, ceu: CM.ceu(), chegadas: CC.chegadas(D), cofres: () => CV.dinheiro(visao()), quadros: () => CC.quadros({ ...o, vaiDia: d => { CC.vaiPara(d); vai('cal'); } }) });
  }
  // Treinos com meta por semana: o que saiu do tempo gasto, e qual está parado há mais dias
  const resultado = (de, ate) => {
    const q = Object.entries(M).filter(([k, v]) => k.startsWith('q_') && v.n && k.slice(2) >= de && k.slice(2) <= ate), n = q.reduce((s, x) => s + x[1].n, 0), c = q.reduce((s, x) => s + x[1].c, 0), ev = eventos();
    return [['treinar', 'Perguntas rápidas', n ? c + ' certas de ' + n : 'nenhuma ainda'], ...(D.acomp || []).filter(a => a.url && a.k !== 'bd').map(a => { const x = daAtiv(ev, a).filter(e => e.d >= de && e.d <= ate).length; return [a.k, a.n, x ? x + (x === 1 ? ' registro' : ' registros') : 'nenhum registro', !a.app]; })];
  };
  const paradoHa = () => { const ev = eventos(), d = hj(); return (D.acomp || []).filter(a => a.meta > 0 && a.k !== 'bd').map(a => { const l = daAtiv(ev, a)[0], u = [l && l.d, CU.ultimo(a.k)].filter(Boolean).sort().pop(); return [a.k, a.n, u ? Math.round((dt(d) - dt(u)) / 864e5) : 0, a.meta, !u]; }).filter(x => x[4] || x[2] >= 4).sort((a, b) => b[3] - a[3])[0] || null; };
  const mudancas = () => Object.entries(M).filter(([k, v]) => k.startsWith('me_') && v && v.ini).map(([id, v]) => ({ id, ...v })).sort((a, b) => (a.ini < b.ini ? 1 : -1));
  // O ciclo da semana: o que ele olha e o que grava. "Voltar como era" tira só o que aquela mudança ligou.
  const feitasEm = (de, ate) => CT.todas(D, M).filter(x => !x.del && !x.livre && ok(x.id) && (M[x.id].at || x.d) >= de && (M[x.id].at || x.d) <= ate).length;
  const usoC = () => { const d = hj(), s = soma(d, -7), on = soma(d, -1), ab = tarefas(d).filter(x => !fora(x.id)).map(metaT).find(Boolean) || D.metas[0]; return { hoje: d, primeiro: CU.primeiro(), semana: CU.resumo(s, on), resumo: CU.resumo, mudancas: mudancas(), ajuste: aj(), metas: D.metas, meta: (ab || {}).id, parado: paradoHa(), feitas: feitasEm(s, on), feitasEm, venceram: CT.todas(D, M).filter(x => !x.del && !x.livre && x.d >= s && x.d < d && !ok(x.id) && !parado(x.d)).length }; };
  function rodaCiclo() { if (!D || parado(hj())) return; let g = null; try { g = CIC.roda(usoC()); } catch (e) { return; } if (g) { varios(Object.entries(g)); } }
  const desfaz = x => { const { id, ...v } = x, a = { ...aj() }; if (x.ch) delete a[x.ch]; varios([...(x.ch ? [['ajuste', a]] : []), [id, { ...v, res: 'voltou', fim: hj(), quem: 'eu', lic: 'Você pediu para voltar.' }]]); };
  const destaque = () => { const x = aj().dest; return x && x.t && !(x.ate && x.ate < hj()) && h('section.notou', null, h('h2', null, x.t), x.x && h('p', null, x.x), x.ir && TELAS.includes(x.ir) && h('div.row', null, bt(x.b || 'Abrir', () => vai(x.ir)))); };
  const optU = () => ({ ciclo: () => CIC.tela({ h, bt, br, det, u: usoC(), desfaz, vai }), h, bt, det, barra, br, vai, colunas, valeu: resultado, parado: paradoHa(), re: desenha });
  const uso = () => [sub(SUBP), CU.tela(optU())];
  // Links de acesso: quem recebe abre /ver e enxerga só as partes escolhidas
  const LKD = window.Links.dono({ sb, tipo: 'central', partes: window.CentralLinks.PARTES, padrao: ['projetos'], monta: p => window.CentralLinks.monta(p, { D, M, hoje: hj(), val, soma, tempoLivre, agendaDia, tipoDia }), h: (tg, p, ...c) => { const n = h(tg, p && p.change ? { ...p, change: null } : p, ...c); if (p && p.change) n.addEventListener('change', p.change); return n; }, bt, muda: () => { if (aba === 'links') desenha(); } });
  const links = () => [sub(SUBP), h('h2', null, 'Compartilhar uma parte da Central'), h('p', null, 'A Central continua só sua. Aqui você cria um link para uma pessoa ver as partes que escolher.'), LKD.painel()];
  // Um aviso por dia, no máximo. "Entendi" guarda e só volta amanhã.
  const notou = () => { const cic = CIC.aviso({ h, bt, u: usoC(), desfaz, vai }); if (cic) return cic; const d = hj(); if (parado(d) || ok('viu_' + d)) return null; const n = CU.nota(optU()); return n && h('section.notou', null, h('h2', null, n.t), h('p', null, n.x), h('div.row', null, bt(n.b, () => vai(n.ir)), bt('Entendi', () => marca('viu_' + d, true), 'q'))); };
  // Versão limpa: a régua das metas e o caminho do dinheiro
  const visao = () => ({ h, bt, det, D, M, hoje: hj(), val, salva, CF, patrimonio, redesenha: desenha, abre: vai, chegadas: CC.chegadas(D) });
  const metas = () => [sub(SUBP), CV.metas(visao())], dinheiro = () => [sub(SUBP), CV.dinheiro(visao())];
  function painel() {
    const d = hj(), s = soma(d, -((dt(d).getDay() + 6) % 7)), wd = [0, 1, 2, 3, 4, 5, 6].map(i => soma(s, i));
    const wt = wd.flatMap(x => (diaDe(x).f ? [] : tarefas(x))), wf = wt.filter(t => ok(t.id)).length, n = k => wd.filter(x => ok(x + k)).length;
    const at = ativos(), q = [...Array(14)].map((_, i) => soma(d, i - 13));
    return [sub(SUBP), graficos(), progresso(), h('h2', null, 'Onde estou no ano'), h('div.linha', null, D.fases.map(f => { const ja = d >= f[0] && d <= f[1]; return h('div.es' + (d >= f[0] ? '.ok' : '') + (ja ? '.ja' : ''), null, h('b', null, f[2]), h('p.g', null, br(f[0]) + ' a ' + br(f[1])), h('p', null, f[3]), ja && h('p', null, h('b', null, 'Você está aqui. Faltam ' + Math.round((dt(f[1]) - dt(d)) / 864e5) + ' dias.'))); })),
      h('div.duo', null,
        h('div', null, h('h2', null, 'Dias em que avancei'), h('p.num', null, q.filter(x => at.has(x)).length + ' de 14'), h('div.dd', null, q.map(x => h('div' + (at.has(x) ? '.a' : '') + (x === d ? '.h' : ''), { title: br(x) + (at.has(x) ? ': avançou' : ': sem registro') }, h('i'), String(+x.slice(8))))), h('p.g', null, 'Dez minutos já pintam o dia. Falhou um? Só não falhe dois seguidos.')),
        h('div', null, h('h2', null, 'Esta semana'), wt.length ? [h('p.num', null, wf + ' de ' + wt.length), h('p', null, 'tarefas do plano feitas'), barra(wf / wt.length * 100)] : h('p', null, 'Sem tarefas no plano.'), h('p', null, 'Treino: ' + n('_t') + ' de 7. Leitura: ' + n('_ler') + ' de 7. Corpo: ' + n('_corpo') + ' de 7.'))),
      motivos(), decisoes()];
  }
  // O que mais atrapalhou nas últimas quatro semanas, pelas respostas de "Fechar o dia"
  const motivos = () => { const l = [...Array(28)].map((_, i) => M['av_' + soma(hj(), -i)]).filter(Boolean); if (!l.length) return [h('h2', null, 'Como os dias renderam'), h('p', null, 'Ainda sem resposta. Na aba Hoje, o passo 3 pergunta se o dia rendeu e o que atrapalhou.')]; const c = MOT.map(([k, n]) => [k, n, l.filter(x => x.m === k).length]).filter(x => x[2]).sort((x, y) => y[2] - x[2]);
    return [h('h2', null, 'Como os dias renderam'), h('p.num', null, l.filter(x => x.r === 2).length + ' de ' + l.length), h('p', null, 'dias renderam, dos que você fechou nas últimas quatro semanas.'), c.length > 0 && [h('h3', null, 'O que mais atrapalhou'), c.map(x => h('div.hb', null, h('span', null, x[1]), barra(x[2] / c[0][2] * 100), h('span', null, String(x[2])))), h('p', null, RESP[c[0][0]])]]; };
  const semana = () => { const d = hj(), g = dt(d).getDay(); return 'rev_' + soma(d, g === 0 ? 0 : g === 1 ? -1 : 7 - g); };
  function mais() {
    const r = M[semana()] || {}, d = hj(), px = diasT().filter(x => x > d).map(diaDe), tir = CT.todas(D, M).filter(x => x.del);
    const li = x => h('div.dia', null, h('b', null, br(x.d), h('small', null, W[dt(x.d).getDay()])), h('div', null, h('b', null, x.n), x.f && !tarefas(x.d).some(t => !t.livre) ? h('p', null, x.t[0][0]) : parado(x.d) ? h('p', null, tipoDia(x.d).n) : tarefas(x.d).map(t => tkt(t)), agendaDia(x.d).length > 0 && h('ul.g', null, agendaDia(x.d).map(e => linhaAg(e, x.d)))));
    return [sub(SUBP), h('h2', null, 'Fechar a semana'), h('p', null, '20 minutos no domingo. O plano se ajusta sozinho todo dia. Para uma conversa sobre a semana, pergunte ao Kai ou diga "fecha minha semana" à IA que você usa.'),
      [['r1', 'O que andou?'], ['r2', 'O que travou, e por quê?'], ['r3', 'O que muda na próxima semana?']].map(([k, n]) => h('p', null, h('label', { for: k }, n), h('textarea', { id: k, rows: 2 }, r[k] || ''))),
      bt('Salvar revisão', () => { salva(semana(), { r1: $('r1').value, r2: $('r2').value, r3: $('r3').value, at: d }); }),
      px.length > 0 && [h('h2', null, 'Próximos dias'), px.slice(0, 3).map(li), px.length > 3 && det('plano', 'Ver o plano inteiro', px.slice(3).map(li))],
      tir.length > 0 && det('tirei', 'Tiradas do plano (' + tir.length + ')', tir.map(x => h('div.par', null, h('b', null, semTempo(x.t)), h('p.g', null, 'Era para ' + quandoE(x.de)), bt('Trazer de volta', () => { const k = x.nova ? 'tn_' + x.id.slice(2) : 'ed_' + x.id; salva(k, { ...M[k], del: false, at: d }); }, 'q', { 'aria-label': 'Trazer de volta: ' + semTempo(x.t) })))),
      ajustes(),
      h('h2', null, 'Pausado de propósito'), D.parado.map(a => h('div.par', null, h('b', null, a[0]), h('p.g', null, a[1]))),
      h('h2', null, 'Trocar o Reels por esta página'), h('p', null, 'No iPhone ou iPad: app Atalhos, Automação, nova automação, App. Escolha Instagram e TikTok, "É aberto" e "Executar imediatamente". Na ação, use Abrir URLs com o endereço desta página terminando em #treinar.'), h('p', null, 'No Android: Bem-estar digital, limite de tempo para esses apps, e deixe esta página na tela inicial no lugar deles.'),
      h('h2', null, 'Este aparelho'), h('p', null, 'No celular ou tablet, abra o menu do navegador e escolha "Adicionar à tela inicial" para usar como aplicativo.'),
      bt('Sair', async () => { await envia(); const OUTROS = ['londres_v1', 'treinos_v1', 'dados_v1'], ler = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } }, falta = OUTROS.reduce((n, k) => n + Object.keys(ler(k).pend || {}).length, Object.keys(pend).length + Object.keys(ler('ingles_fila')).length); if (falta && !window.confirm('Há marcações que ainda não subiram. Sair assim mesmo e perder?')) return; await CU.envia(); await sb.auth.signOut({ scope: 'local' }); SR.sai(); CU.sai(); try { [CH, ...OUTROS, 'ingles_base', 'ingles_dono', 'ingles_v1', 'ingles_fila', 'ingles_em'].forEach(k => localStorage.removeItem(k)); } catch (e) { /* nada */ } D = null; P = []; M = {}; A = {}; AG = null; pend = {}; $('app').replaceChildren(); tela('login'); st(''); }, 'q')];
  }
  function desenha() {
    if (!D) return;
    const f = document.activeElement && document.activeElement.id, y = scrollY, txt = {};
    document.querySelectorAll('#app input[type=text],#app textarea').forEach(x => { txt[x.id] = [x.value, x.defaultValue]; });
    if (aba === 'atlas' && !aj().atlas) aba = 'hoje'; // o Atlas só aparece depois de aprovado pelo dono
    $('nav').replaceChildren(...AB.filter(x => x[0] !== 'atlas' || aj().atlas).map(([k, n]) => bt(n, () => vai(k === 'painel' ? 'metas' : k), '', { role: 'tab', id: 'tab-' + k, 'aria-selected': String(k === (DENTRO[aba] || aba)) })));
    $('app').className = 'tela-' + aba + (chegou ? ' chega' : ''); $('app').replaceChildren(...[{ hoje, cal, mural, atlas, treinar, dados, tarefa, sql, bd, lab, projetos, quadro, novo, painel, uso, mais, links, metas, dinheiro }[aba]()].flat(9).filter(Boolean));
    if (aj().barra && !['hoje', 'tarefa', 'sql', 'lab', 'bd', 'treinar'].includes(aba) && !parado(hj())) { const x = tarefas(hj()).find(y => !fora(y.id)); if (x) $('app').prepend(h('p.agb', null, h('b', null, 'Agora: '), bt(semTempo(x.t), () => abreT(x.id), 'lk tt', { id: 'agb', 'data-u': 'Barra: atividade de agora' }))); }
    if (['painel', 'uso', 'mais', 'links'].includes(aba)) $('app').prepend(h('h1.tb', null, 'Progresso'));
    const fx = FAIXA[DENTRO[aba] || aba]; if (fx && !(aba === 'lab' && CL.na())) $('app').prepend(CM.faixa(fx[1], h(aba === 'treinar' ? 'h2' : 'h1', null, fx[0])));
    for (const id in txt) if ($(id) && txt[id][0] !== txt[id][1] && id !== 'gi') { $(id).value = txt[id][0]; if (/^sq\d/.test(id)) $(id).dispatchEvent(new Event('input')); }
    if (f && $(f) && document.activeElement !== $(f)) $(f).focus({ preventScroll: true });
    scrollTo(0, y); tic();
  }
  let chegou = false;
  // Cada aba entra no histórico: o voltar do celular vai para a aba anterior, e não para fora da Central
  const visto = new Set(); let voltando = false;
  const vai = k => { const antes = aba; aba = k; visto.add(antes).add(k); if (k !== 'novo') vistoAntes = null; CU.entra(k); edit = ''; avisoQ = ''; try { if (!voltando) history[antes === k ? 'replaceState' : 'pushState'](null, '', '#' + k); } catch (e) { /* nada */ } const f = () => { chegou = true; desenha(); chegou = false; scrollTo(0, 0); }, R0 = document.documentElement, i = x => AB.findIndex(y => y[0] === (DENTRO[x] || x)); CM.fecha(); if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) { f(); return; } R0.dataset.ir = i(k) >= i(antes) ? '1' : '-1'; const vt = document.startViewTransition(f); vt.ready.catch(() => {}); vt.finished.catch(() => {}).finally(() => { delete R0.dataset.ir; }); };
  const fala = t => { if (!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-419'; u.rate = 0.9; const v = speechSynthesis.getVoices().find(x => x.lang.startsWith('es')); if (v) u.voice = v; speechSynthesis.speak(u); };
  let fim = 0; try { fim = +localStorage.getItem('central_fim') || 0; } catch (e) { /* nada */ } if (fim < Date.now() - 36e5) fim = 0;
  const poeFim = v => { fim = v; try { localStorage.setItem('central_fim', v); } catch (e) { /* nada */ } tic(); };
  function tic() {
    if (!$('cron')) return;
    $('cron').hidden = !fim; $('acao').hidden = !!fim; if (!fim) return;
    const r = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
    $('tempo').textContent = p2(Math.floor(r / 60)) + ':' + p2(r % 60);
    $('cronMsg').textContent = r ? 'Só esta tarefa. O resto espera.' : 'Acabou o tempo. Terminou ou fez um pouco? Os dois contam.';
  }
  setInterval(tic, 1000);

  document.addEventListener('change', e => { const x = e.target.dataset; if (x.a === 'assunto') { assunto = e.target.value; mao = []; vira = false; feitas = 0; desenha(); } else if (x.a === 'curva') { curva = e.target.value; desenha(); } else if (x.k) marca(x.k, e.target.checked); else if (x.f) { const f = livres().find(l => l.id === x.f); salva(x.f, { de: f.de, ate: f.ate, n: f.n, tipo: e.target.value }); } else if (x.c) muda(cartoes().find(c => c.id === x.c), e.target.value); });
  document.addEventListener('submit', async e => {
    e.preventDefault(); const id = e.target.id;
    if (id === 'login') return entrar(e.target);
    if (id === 'mfa') return codigo(e.target);
    if (id === 'fconta') { $('cn').click(); return; }
    if (id === 'fag') {
      const u = $('agu').value.trim(); if (!ICAL.test(u)) { agMsg = 'Esse não é o endereço secreto. Ele começa com https://calendar.google.com/calendar/ical/ e termina com basic.ics.'; desenha(); return; }
      if (agendas().some(x => x.u === u)) { agMsg = 'Essa agenda já está ligada. Entre com o outro e-mail e copie o endereço dele.'; $('agu').value = ''; desenha(); return; }
      agMsg = ''; $('agu').value = ''; M.agenda = { l: [...agendas(), { u }] }; pend.agenda = Date.now() + Math.random(); guarda(); desenha();
      await envia(); puxaAgenda(); return;
    }
    if (id === 'ffe') { const n = $('fn').value.trim(), de = $('fd').value, ate = $('fa').value; if (!n) { $('fn').focus(); return; } if (!de || !ate || ate < de) { $('fa').focus(); return; } $('fn').value = ''; salva('f_n' + Date.now(), { de, ate, n, tipo: $('ft').value }); return; }
    if (id === 'freg') { const k = $('rk').value, a = (D.acomp || []).find(x => x.k === k), t = $('rt').value.trim(), m = parseInt($('rm').value, 10), dia = $('rd').value; if (!k && !t) { $('rt').focus(); return; } $('rt').value = $('rt').defaultValue; $('rm').value = $('rm').defaultValue; aberto.add('hist'); novoReg(k, a ? a.n + (t ? ': ' + t : '') : t, m > 0 ? m : undefined, /^\d{4}-\d\d-\d\d$/.test(dia) && dia <= hj() ? dia : hj()); return; }
    if (id === 'fedt') {
      const x = achaT(ficha), n = $('etT').value.trim(), m = parseInt($('etM').value, 10), dd = $('etD').value, T = n + (m > 0 ? ' (' + dura(m) + ')' : ''); if (!x || !n) { $('etT').focus(); return; }
      const ddo = /^\d{4}-\d\d-\d\d$/.test(dd) ? dd : x.d; $('etT').defaultValue = $('etT').value; $('etM').defaultValue = $('etM').value; aberto.delete('tEd');
      if (x.nova) salva('tn_' + x.id.slice(2), { ...M['tn_' + x.id.slice(2)], t: T, d: ddo, g: $('etG').value, as: $('etS').value ? [$('etS').value] : [], at: hj() }); else salva('ed_' + x.id, { t: T === x.orig ? undefined : T, d: ddo === x.de ? undefined : ddo, as: $('etS').value ? [$('etS').value] : undefined, at: hj() });
      return;
    }
    if (CI.envia(id, { M, hoje: hj(), salva, desenha })) return;
    if (CO.envia(id, { $, D, M, hoje: hj(), salva })) return;
    if (CV.envia(id, { $, M, hoje: hj(), salva, CF, abre: (k, v) => (v ? aberto.add(k) : aberto.delete(k)) })) return;
    if (CF.envia(id, { $, D, M, hoje: hj(), salva, abre: (k, v) => (v ? aberto.add(k) : aberto.delete(k)) })) return;
    if (id.startsWith('fcd_')) { const d = id.slice(4), i = $('nd' + d), n = i.value.trim(); if (!n) { i.focus(); return; } i.value = ''; salva('tn_' + Date.now(), { t: n, d, g: '', as: CC.marcados(), at: hj() }); return; }
    if (id.startsWith('ftw_')) { const i = $('ntw'), n = i.value.trim(); if (!n) { i.focus(); return; } i.value = ''; CC.poeTres(calO(), id.slice(4), n); return; }
    if (id === 'fcal') { const n = $('ncT').value.trim(); if (!n) { $('ncT').focus(); return; } $('ncT').value = ''; salva('tn_' + Date.now(), { t: n, d: CC.dia() || hj(), g: '', as: CC.marcados(), at: hj() }); return; }
    if (id === 'fnt') { const n = $('ntT').value.trim(), m = parseInt($('ntM').value, 10); if (!n) { $('ntT').focus(); return; } const v = { t: n + (m > 0 ? ' (' + dura(m) + ')' : ''), d: $('ntD').value || hj(), g: $('ntG').value, at: hj() }; $('ntT').value = ''; $('ntM').value = ''; aberto.delete('novaT'); salva('tn_' + Date.now(), v); return; }
    if (id === 'fg') { const g = $('gi').value.trim(); gat = false; if (g) salva('pref', { g }); else desenha(); return; }
    if (id === 'fdc') { const g = i => $(i).value.trim(), dec = g('dcd'); if (!dec) { $('dcd').focus(); return; } const v = { dec, por: g('dcp'), acao: g('dca'), ate: $('dct').value || soma(hj(), 14), at: hj() }; ['dcd', 'dcp', 'dca'].forEach(i => { $(i).value = ''; }); aberto.delete('novadc'); salva('dc_' + Date.now(), v); return; }
    if (id.startsWith('fdr_')) { const k = id.slice(4), res = $('res' + k).value.trim(); if (!res) { $('res' + k).focus(); return; } aberto.add('licoes'); salva(k, { ...M[k], res, lic: $('lic' + k).value.trim(), fim: hj() }); return; }
    if (id.startsWith('fps_')) { const g = id.slice(4), i = $('np' + g), x = i.value.trim(); if (!x) { i.focus(); return; } i.value = ''; aberto.add('m' + g); salva('ps_' + g, { l: [...passosDe(g), { t: x, ok: false }], at: hj() }); return; }
    if (id === 'fcarta') { const x = $('carta').value.trim(); if (!x) { $('carta').focus(); return; } $('carta').value = $('carta').defaultValue; CB.lacra(); salva('carta_2027', { t: x, at: hj(), lac: true }); return; }
    const n = $(id === 'fi' ? 'nova' : 'novoc'), t = n.value.trim(); if (!t) return;
    n.value = ''; salva('c_n' + Date.now(), { t, a: 'Ideia', col: 'ideias', at: hj() }); if (id === 'fi') $('nova').placeholder = 'Guardado em Ideias. Mais uma?';
  });

  // Treinos do dono abrem já ligados: o código vai depois do #, que não chega a nenhum servidor, e só para os dois endereços dele
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[data-app]'); if (a && uid && /^https:\/\/treino-(joule|raciocinio)\.vercel\.app(\/|$)/.test(a.href)) { const u = a.href.split('#')[0]; a.href = u + '#ligar=' + pegaCodigo(); setTimeout(() => { a.href = u; }, 500); } }, true);

  // ---------- Entrada ----------
  let ia = null;
  const tela = k => { ['boot', 'login', 'mfa', 'app'].forEach(x => { $(x).hidden = x !== k; }); $('nav').hidden = k !== 'app'; if (k === 'app' && !ia) ia = window.CentralIA.liga({ sb, h, bt, dados: () => ({ D, tela: aba, M: AG ? { ...M, agenda_copia: { em: hj(), ev: AG.ev } } : M, hoje: hj() }), faz: (a, v) => (a === 'tarefa' ? abreT(v) : a === 'sql' ? (sqlQ = v, vai('sql')) : vai(v)), aplica: l => varios(l), leva: t => { const c = M.carta_2027 || {}; if (c.lac) return false; salva('carta_2027', { ...c, t: t.slice(0, 4000), lac: false, at: hj() }); return true; }, cria: t => salva('c_n' + Date.now(), { t, a: 'Assistente', col: 'semana', at: hj() }) }); else if (k !== 'app' && ia) { ia.some(); ia = null; } };
  // A última cópia deste aparelho, se for desta conta
  function daCopia(id) {
    let c = null; try { c = JSON.parse(localStorage.getItem(CH) || 'null'); } catch (e) { /* nada */ }
    uid = id;
    if (!(c && c.uid === id && c.D)) { M = {}; A = {}; AG = null; pend = {}; D = null; em = 0; return false; }
    D = c.D; P = c.P || []; M = c.M || {}; A = c.A || {}; AG = c.AG || null; pend = c.pend || {}; em = c.em || 0; F.abre(c); tela('app'); desenha(); return true;
  }
  async function abre(sessao) {
    try {
      const { data: nv } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (nv && nv.nextLevel === 'aal2' && nv.currentLevel !== 'aal2') { tela('mfa'); $('cod').focus(); return true; }
    } catch (e) { /* sem internet: segue com a cópia do aparelho */ }
    if (!(D && uid === sessao.user.id)) daCopia(sessao.user.id);
    try {
      await baixa();
      if (!D) { await sb.auth.signOut({ scope: 'local' }); tela('login'); $('loginErr').textContent = 'Esta conta não tem acesso à central.'; return true; }
      if (!location.hash && aba === 'hoje' && M.atlas && aj().atlas && entrada()) { let ja = ''; try { ja = localStorage.getItem(ENT); } catch (e) { /* nada */ } if (ja !== hj()) { entrada(true); aba = 'atlas'; } }
      tela('app'); autoPlano(); chegou = aba === 'atlas'; desenha(); chegou = false; st('Sincronizado.'); ligada = true; await envia(); puxaAgenda();
      CU.liga({ sb, uid, onde: () => [aba, aba === 'treinar' ? (mao[0] ? mao[0][1] : '') : aba === 'atlas' ? CA.onde() : aba === 'bd' ? trilhaAberta : aba === 'tarefa' ? ((achaT(ficha) || {}).tt || '') : ''] });
      CU.envia().then(CU.baixa).then(() => { rodaCiclo(); if (aba === 'uso') desenha(); }, () => { /* sem internet: vale a última cópia */ });
      return !Object.keys(pend).length;
    } catch (e) { semConexao(); return false; }
  }
  let ligada = false;
  function semConexao() { if (D) st('Sem conexão. Mostrando a cópia deste aparelho.'); else { tela('boot'); $('boot').textContent = SR.SEM; } RV.caiu(); }
  // Sobe o que falta e pega o que mudou em outro aparelho
  const RV = SR.vigia({ n: () => F.n(), em: () => em, pronto: () => ligada, tenta: async () => {
    const s = await SR.sessao(sb); if (!s) { D = null; tela('login'); return false; }
    if (!ligada) { if (!(await abre(s))) throw new Error('rede'); return; }
    const r = await F.envia(); if (r) guarda(); await baixa(); autoPlano(); desenha(); st('Sincronizado.'); puxaAgenda();
  } });
  async function entrar(f) {
    const b = f.querySelector('button'), er = $('loginErr'); er.textContent = ''; b.disabled = true;
    const { data, error } = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('se').value });
    b.disabled = false;
    if (error || !data.session) { er.textContent = window.SemRede.erroLogin(error); return; }
    $('se').value = ''; abre(data.session);
  }
  async function codigo(f) {
    const b = f.querySelector('button'), er = $('mfaErr'), code = $('cod').value.replace(/\D/g, ''); er.textContent = '';
    if (code.length !== 6) { er.textContent = 'Digite os 6 números do app.'; return; }
    b.disabled = true;
    const { data } = await sb.auth.mfa.listFactors(), fa = data && data.totp && data.totp[0];
    const { error } = fa ? await sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code }) : { error: true };
    b.disabled = false;
    if (error) { er.textContent = 'Código inválido ou vencido. Tente o próximo.'; return; }
    $('cod').value = ''; const { data: s } = await sb.auth.getSession(); if (s.session) abre(s.session);
  }
  const h0 = location.hash.slice(1); if (TELAS.includes(h0)) aba = h0; if (h0 === 'ouvir') { aba = 'hoje'; ouvAb = true; }
  addEventListener('hashchange', () => { const k = location.hash.slice(1); if (D && k === 'ouvir') { ouvAb = true; aba = 'hoje'; desenha(); $('ouvir') && $('ouvir').scrollIntoView(); return; } if (D && k !== aba && (TELAS.includes(k) || visto.has(k) || !k)) { voltando = true; vai(k || 'hoje'); voltando = false; } });
  let ult = Date.now();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !D || Date.now() - ult < 15000) return; ult = Date.now(); RV.tenta(); });
  // Aberta na tela, a agenda se atualiza a cada 5 minutos, sem atrapalhar quem está digitando
  setInterval(() => { const f = document.activeElement; if (D && !RV.fora() && document.visibilityState === 'visible' && (aba === 'hoje' || aba === 'cal') && !(f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))) puxaAgenda(); }, 3e5);
  // Aberta na tela, confere a cada minuto se algo mudou na nuvem (projeto novo, outro aparelho) e só então baixa.
  // Não mexe na tela enquanto ele digita, treina ou está com uma janela aberta.
  const livre = () => { const f = document.activeElement; return D && ligada && !RV.fora() && document.visibilityState === 'visible' && !['tarefa', 'sql', 'lab', 'bd', 'dados'].includes(aba) && !CM.ocupado() && !document.querySelector('dialog[open]') && !(f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && f.type !== 'checkbox'); };
  setInterval(async () => {
    if (!livre()) return;
    try { const { data } = await sb.from('central_docs').select('atualizado_em').or('id.eq.en_resumo,id.not.like.en\\_*').order('atualizado_em', { ascending: false }).limit(1); if (data && data[0] && data[0].atualizado_em > selo && livre()) { ult = Date.now(); RV.tenta(); } } catch (e) { /* a próxima volta tenta de novo */ }
  }, 6e4);
  SR.liga('/central/sw.js', '/central/');
  // Abre na hora com a última cópia e atualiza por trás. Sem internet, fica na cópia.
  if (SR.dono()) { if (daCopia(SR.dono())) st('Atualizando...'); if (navigator.onLine === false) semConexao(); }
  SR.sessao(sb).then(s => { if (s) abre(s); else { D = null; tela('login'); } }, semConexao);
})();
