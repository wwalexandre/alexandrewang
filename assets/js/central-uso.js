// Meu uso: mede quanto tempo o dono passa em cada tela e assunto e monta o relatório.
// Mede também a seção que está à vista (s), os toques em botões e links (c), quantas vezes cada tela foi aberta (n),
// quantas saídas em menos de 10 segundos (q) e até onde a página foi rolada (r). Nunca guarda o que foi digitado.
// Só conta com a página aberta na frente e alguma ação nos últimos 2 minutos. Não mede outros sites nem aplicativos.
// Arquivo público e sem nenhum dado: tudo fica na tabela central_uso, que só abre para o admin logado.
(function () {
  'use strict';
  const CH = 'central_uso', PARADO = 12e4, PASSO = 5000, p2 = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), hj = () => iso(new Date());
  const soma = (s, n) => { const [a, b, c] = s.split('-'); return iso(new Date(+a, b - 1, +c + n)); };
  let sb = null, uid = '', onde = null, ult = 0, marca = 0, enviando = false, banco = [];
  const le = () => { let x = null; try { x = JSON.parse(localStorage.getItem(CH) || 'null'); } catch (e) { /* recomeça */ } if (!x || x.uid !== uid) x = { uid, ap: '', dias: {}, sujo: {}, banco: [] }; if (!/^[a-z0-9]{8}$/.test(x.ap)) x.ap = Array.from(crypto.getRandomValues(new Uint8Array(8)), n => 'abcdefghijklmnopqrstuvwxyz012345'[n % 32]).join(''); return x; };
  const poe = x => { try { localStorage.setItem(CH, JSON.stringify(x)); } catch (e) { /* sem espaço */ } };
  // Lê de novo a cada escrita: assim duas abas abertas somam em vez de uma apagar a outra
  const muda = f => { const x = le(), d = hj(), t = x.dias[d] = x.dias[d] || { k: {}, h: {}, a: {}, v: 0 }; f(t); x.sujo[d] = (x.sujo[d] || 0) + 1; poe(x); };
  const limpa = s => String(s || '').replace(/[\s|]+/g, ' ').trim().slice(0, 36), telaDe = () => (document.querySelector('dialog.ia[open]') ? ['assistente', ''] : onde());
  const mais = (o, k, n, max) => { if (o[k] == null && Object.keys(o).length >= max) return; o[k] = Math.round(((o[k] || 0) + n) * 10) / 10; };
  // Seção à vista: o último título que já passou do meio da tela
  function secao() {
    const l = [...document.querySelectorAll('#app h1,#app h2,#app h3')].filter(e => !e.classList.contains('so') && (e.checkVisibility ? e.checkVisibility() : e.getClientRects().length));
    let s = l[0]; for (const e of l) if (e.getBoundingClientRect().top < innerHeight * .5) s = e;
    return s ? limpa(s.dataset.s || (s.firstChild && s.firstChild.textContent) || s.textContent) : '';
  }
  // Nome do botão tocado. Texto de tarefa vira nome genérico pelo data-u; aria-label perde o que vem depois dos dois-pontos.
  const nomeDe = e => (e.matches('input[type=checkbox]') ? 'Marcar ou desmarcar' : e.dataset.u || (e.matches('.lug') ? 'Mapa: ' + (e.getAttribute('aria-label') || '').split(':')[0] : (e.getAttribute('aria-label') || '').split(':')[0] || e.textContent.replace(/\(.*$/, '')));
  let telaAt = '', telaEm = 0;
  function entra(k) { if (!uid || k === telaAt) return; const n = Date.now(), a = telaAt, rap = a && n - telaEm < 1e4; telaAt = k; telaEm = n; muda(t => { mais(t.n = t.n || {}, k, 1, 20); if (rap) mais(t.q = t.q || {}, a, 1, 20); }); }
  function conta() {
    const n = Date.now(), dt = Math.min(n - marca, PASSO * 2); marca = n;
    if (!uid || document.visibilityState !== 'visible' || n - ult > PARADO || dt <= 0) return;
    const [tela, assunto] = telaDe(), sc = tela === 'assistente' ? '' : secao(), fundo = Math.min(100, Math.round((scrollY + innerHeight) / Math.max(1, document.documentElement.scrollHeight) * 100)), k = tela + (assunto ? '|' + String(assunto).slice(0, 40) : ''), s = dt / 1000, hh = new Date().getHours();
    muda(t => { if (sc) mais(t.s = t.s || {}, tela + '|' + sc, s, 40); t.r = t.r || {}; t.r[tela] = Math.max(t.r[tela] || 0, fundo); if (t.k[k] == null && Object.keys(t.k).length > 60) return; t.k[k] = Math.round(((t.k[k] || 0) + s) * 10) / 10; t.h[hh] = Math.round(((t.h[hh] || 0) + s) * 10) / 10; });
  }
  async function envia() {
    if (!uid || enviando) return; const x = le(), l = Object.keys(x.sujo); if (!l.length) return;
    enviando = true; let error = true;
    try { ({ error } = await sb.from('central_uso').upsert(l.map(d => ({ user_id: uid, dia: d, app: 'central', ap: x.ap, dados: x.dias[d], atualizado_em: new Date().toISOString() })), { onConflict: 'user_id,dia,app,ap' })); } catch (e) { /* sem internet: tenta depois */ }
    enviando = false; if (error) return;
    const y = le(), lim = soma(hj(), -2); for (const d of l) if (y.sujo[d] === x.sujo[d]) delete y.sujo[d];
    for (const d in y.dias) if (d < lim && !y.sujo[d]) delete y.dias[d];
    poe(y);
  }
  async function baixa() {
    const l = [];
    for (let i = 0; ; i += 1000) { const { data, error } = await sb.from('central_uso').select('dia,app,ap,dados').gte('dia', soma(hj(), -62)).order('dia').order('app').order('ap').range(i, i + 999); if (error) throw error; l.push(...data); if (data.length < 1000) break; }
    banco = l; const x = le(); x.banco = l; poe(x);
  }
  function liga(o) {
    const antes = uid; sb = o.sb; uid = o.uid; onde = o.onde; ult = marca = Date.now(); banco = le().banco || [];
    muda(t => { t.v++; }); telaAt = ''; entra(onde()[0]); if (antes) return;
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach(e => addEventListener(e, () => { ult = Date.now(); }, { passive: true, capture: true }));
    setInterval(conta, PASSO); setInterval(envia, 9e4);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { conta(); envia(); } else { ult = marca = Date.now(); if (uid) muda(t => { t.v++; }); } });
    document.addEventListener('click', e => { const b = uid && e.target.closest && e.target.closest('button,a[href],summary,input[type=checkbox],[role=button]'); if (!b) return; const n = limpa(nomeDe(b)); if (n) muda(t => mais(t.c = t.c || {}, telaDe()[0] + '|' + n, 1, 60)); }, true);
    // Sites que a Central não consegue medir por dentro: guarda só que foram abertos
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[data-app]'); if (a && uid) { muda(t => { t.a[a.dataset.app] = (t.a[a.dataset.app] || 0) + 1; }); envia(); } }, true);
  }
  const sai = () => { uid = ''; banco = []; try { localStorage.removeItem(CH); } catch (e) { /* nada */ } };
  // Linhas do banco mais o que este aparelho ainda não enviou
  function linhas() {
    if (!uid) return []; const x = le(), o = {}; for (const r of banco) o[r.dia + r.app + r.ap] = r;
    for (const d in x.dias) o[d + 'central' + x.ap] = { dia: d, app: 'central', ap: x.ap, dados: x.dias[d] };
    return Object.values(o);
  }

  // ---------- Contas ----------
  const NOME = { hoje: 'Hoje', cal: 'Calendário', mural: 'Mural', atlas: 'Meu Atlas', treinar: 'Perguntas rápidas', tarefa: 'Atividade', sql: 'Exercícios de SQL', lab: 'Ferramentas', assistente: 'Assistente', bd: 'Trilha da BD', projetos: 'Projetos', quadro: 'Quadro', novo: 'Atualizações', painel: 'Progresso', uso: 'Meu uso', mais: 'Semana e ajustes', joule: 'Joule Studio', raciocinio: 'Raciocínio lógico', cubo: 'Cubo mágico', desafios: 'Desafios Talentos' };
  const FAZ = new Set(['treinar', 'tarefa', 'sql', 'lab', 'bd', 'joule', 'raciocinio', 'cubo', 'desafios']);
  const num = v => (Number.isFinite(+v) && +v > 0 ? +v : 0);
  function resumo(de, ate) {
    const r = { tot: 0, faz: 0, tela: {}, ass: {}, h: {}, dias: {}, v: 0, abriu: {}, sec: {}, cl: {}, ent: {}, rap: {}, fun: {} };
    for (const x of linhas()) {
      if (x.dia < de || x.dia > ate) continue; const d = x.dados || {};
      for (const [k, s0] of Object.entries(d.k || {})) { const s = num(s0), i = k.indexOf('|'), t = x.app === 'central' ? (i < 0 ? k : k.slice(0, i)) : x.app, a = i < 0 ? '' : k.slice(i + 1); r.tot += s; if (FAZ.has(t)) r.faz += s; r.tela[t] = (r.tela[t] || 0) + s; if (a) { const n = (NOME[t] || t) + ': ' + a; r.ass[n] = (r.ass[n] || 0) + s; } r.dias[x.dia] = (r.dias[x.dia] || 0) + s; }
      for (const [k, s] of Object.entries(d.h || {})) r.h[k] = (r.h[k] || 0) + num(s);
      for (const [k, n] of Object.entries(d.a || {})) r.abriu[k] = (r.abriu[k] || 0) + num(n);
      r.v += num(d.v); if (x.app !== 'central') continue;
      for (const [a, b] of [['s', 'sec'], ['c', 'cl'], ['n', 'ent'], ['q', 'rap']]) for (const [k, n] of Object.entries(d[a] || {})) r[b][k] = (r[b][k] || 0) + num(n);
      for (const [k, n] of Object.entries(d.r || {})) r.fun[k] = Math.max(r.fun[k] || 0, num(n));
    }
    return r;
  }
  const ordena = o => Object.entries(o).filter(x => x[1] >= 1).sort((a, b) => b[1] - a[1]);
  const min = s => { const m = Math.round(s / 60); return m < 1 ? 'até 1 min' : m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? p2(m % 60) : ''); };
  const ultimo = t => linhas().filter(x => (x.app === 'central' ? Object.keys((x.dados || {}).k || {}).some(k => k.split('|')[0] === t) : x.app === t)).map(x => x.dia).sort().pop() || '';
  // Uma observação por vez, a que mais muda o dia. Só fala com pelo menos 3 dias medidos.
  function nota(o) {
    const d = hj(), r = resumo(soma(d, -6), d), n = Object.keys(r.dias).length; if (n < 3) return null;
    const alvo = o.parado; // treino que devia estar andando e não teve registro: [chave, nome, dias, meta, nunca]
    if (r.tot > 900 && r.faz / r.tot < 0.35) return { t: 'Você está mais organizando do que treinando', x: 'Nos últimos 7 dias, ' + min(r.tot - r.faz) + ' olhando planos e ' + min(r.faz) + ' treinando. Comece pelo treino de hoje e deixe o plano para domingo.', b: 'Treinar agora', ir: 'treinar' };
    if (alvo) return { t: alvo[1] + ' ficou para trás', x: alvo[4] ? 'Ainda não há nenhum registro dele.' : 'Faz ' + alvo[2] + ' dias que não aparece nada dele.', b: 'Ver treinos', ir: 'treinar' };
    const hs = ordena(r.h); if (hs.length && hs[0][1] / Math.max(1, r.tot) > 0.45) return { t: 'Sua hora é perto das ' + hs[0][0] + 'h', x: 'É quando você mais usa a Central. Vale deixar o treino principal nesse horário.', b: 'Ver meu uso', ir: 'uso' };
    return null;
  }
  // ---------- Ciclo de melhoria: uma mudança por vez, com antes, depois e lição ----------
  const MEDE = { faz: ['minutos treinando por dia', r => r.faz / 60], tot: ['minutos na Central por dia', r => r.tot / 60], dias: ['dias com uso por semana', (r, n) => Object.keys(r.dias).length * 7] };
  const medida = m => MEDE[m] || [(NOME[m] || m) + ', minutos por dia', r => (r.tela[m] || 0) / 60];
  function balanco(x) {
    const d = hj(), n = Math.min(14, Math.round((new Date(d) - new Date(x.ini)) / 864e5)), fim = soma(x.ini, Math.max(0, n - 1)), [nome, f] = medida(x.med), pr = linhas().map(y => y.dia).sort()[0] || d, na = Math.min(14, Math.max(0, Math.round((new Date(x.ini) - new Date(pr)) / 864e5)));
    return { nome, n, na, antes: na >= 3 ? f(resumo(soma(x.ini, -na), soma(x.ini, -1))) / na : null, depois: n ? f(resumo(x.ini, fim)) / n : null };
  }
  function ciclo(o) {
    const { h, bt, br, det } = o, l = o.mudancas, at = l.find(x => !x.res), fe = l.filter(x => x.res), v = x => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    if (!l.length) return null;
    const R = { ficou: 'Ficou', voltou: 'Voltou atrás', neutro: 'Não mudou nada' };
    let a = null;
    if (at) { const b = balanco(at), falta = 7 - b.n; a = h('section.vigente', null, h('h3', null, 'Em teste: ' + at.t), h('p', null, at.por), h('p.g', null, 'Desde ' + br(at.ini) + '. Olhando ' + b.nome + ': ' + (b.antes == null ? 'sem medida de antes' : v(b.antes) + ' antes') + (b.depois == null ? ', ainda sem dia completo.' : ' e ' + v(b.depois) + ' agora.')), falta > 0 ? h('p', null, falta === 1 ? 'Falta 1 dia para comparar.' : 'Faltam ' + falta + ' dias para comparar.') : h('p', null, 'Já dá para decidir.'),
      h('div.row', null, bt('Ficou melhor', () => o.fecha(at, 'ficou'), 'q'), bt(at.aj === undefined ? 'Não gostei' : 'Voltar como era', () => o.fecha(at, 'voltou'), 'q'))); }
    return [a, fe.length > 0 && det('melh', 'O que já foi testado (' + fe.length + ')', fe.map(x => h('div.par', null, h('b', null, R[x.res] + ': ' + x.t), h('p.g', null, [br(x.ini) + ' a ' + br(x.fim || x.ini), x.lic].filter(Boolean).join('. ')))))];
  }
  // ---------- Relatório ----------
  const TELAS = ['hoje', 'mural', 'atlas', 'treinar', 'bd', 'projetos', 'quadro', 'painel', 'uso', 'mais'];
  // O que o uso sugere mudar no site. Regras simples, com o número que levou a cada uma.
  function sugere(a, dias) {
    const l = [], ent = Object.values(a.ent).reduce((x, y) => x + y, 0);
    for (const [t, n] of ordena(a.ent)) if (n >= 4 && (a.rap[t] || 0) / n >= .5) l.push([(NOME[t] || t) + ': você abre e sai', a.rap[t] + ' de ' + n + ' vezes em menos de 10 segundos. O que você procura ali precisa aparecer logo no começo.']);
    if (a.ent.hoje >= 3 && a.fun.hoje && a.fun.hoje < 60) l.push(['Hoje está comprida', 'Você viu no máximo ' + a.fun.hoje + '% da tela. O que fica no fim pode subir ou sair.']);
    const nunca = TELAS.filter(t => !a.ent[t] && !a.tela[t]); if (dias >= 3 && nunca.length) l.push(['Telas que você não abriu', nunca.map(t => NOME[t]).join(', ') + '. Se continuarem assim por 14 dias, dá para tirar do menu.']);
    if (ent >= 10 && !a.ent.tarefa) l.push(['Você ainda não abriu nenhuma atividade', 'O passo a passo está no botão "Ver como fazer", na tela Hoje.']);
    return l;
  }
  const quem = k => { const i = k.indexOf('|'); return [k.slice(i + 1), NOME[k.slice(0, i)] || k.slice(0, i)]; };
  let per = 7;
  function tela(o) {
    const { h, bt, det, barra, br } = o, d = hj(), a = resumo(soma(d, 1 - per), d), b = resumo(soma(d, 1 - 2 * per), soma(d, -per)), nd = Object.keys(a.dias).length;
    const cab = [h('h2', { 'data-s': 'Resumo do uso' }, per === 1 ? 'Meu uso hoje' : 'Meu uso nos últimos 7 dias'), h('div.filtro', { role: 'group', 'aria-label': 'Período' }, [[1, 'Hoje'], [7, '7 dias']].map(([n, t]) => bt(t, () => { per = n; o.re(); }, 'q', { id: 'per' + n, 'aria-pressed': String(per === n) })))], regra = h('p.g', null, 'Conta só com a página aberta na frente e em uso. Depois de 2 minutos sem tocar em nada, para. Guarda o nome do botão tocado, nunca o que você digita. Não mede Instagram, TikTok nem outros aplicativos.');
    if (a.tot < 60) return [cab, ciclo(o), h('div.vazio', null, h('p', null, 'A medição começou agora. Use normalmente e volte amanhã: o relatório se monta sozinho.')), regra];
    const v = nota(o), lista = (l, mx) => l.map(([n, s]) => h('div.hb', null, h('span', null, n), barra(s / mx * 100), h('span', null, min(s)))), t = ordena(a.tela), as = ordena(a.ass).slice(0, 10), org = a.tot - a.faz;
    const dif = b.tot > 60 ? Math.round((a.tot / b.tot - 1) * 100) : null, se = ordena(a.sec), cs = ordena(a.cl), sg = sugere(a, nd), seg = s => (s < 60 ? Math.round(s) + ' s' : min(s)), lin2 = (k, v, p) => { const [n, t] = quem(k); return h('div.hb', null, h('span', null, n, h('small', null, t)), barra(p), h('span', null, v)); }, cli = ([k, n]) => lin2(k, n + 'x', n / cs[0][1] * 100), blocoS = se.length > 0 && [h('h3', null, 'Em que parte da tela você parou'), h('div', null, se.slice(0, 10).map(([k, s]) => lin2(k, seg(s), s / se[0][1] * 100))), se.length > 10 && det('usos', 'Todas as partes (' + se.length + ')', se.slice(10).map(([k, s]) => lin2(k, seg(s), s / se[0][1] * 100)))], sem = [...Array(7)].map((_, i) => soma(d, i - 6)), hm = ordena(a.h)[0];
    return [cab, ciclo(o),
      h('div.placar', null, h('div', null, h('p.num', null, min(a.tot)), h('p.g', null, dif == null ? 'no total' : dif === 0 ? 'igual a antes' : Math.abs(dif) + '% a ' + (dif > 0 ? 'mais' : 'menos') + ' que ' + (per === 1 ? 'ontem' : 'antes'))), per > 1 && h('div', null, h('p.num', null, nd + ' de 7'), h('p.g', null, 'dias com uso')), h('div', null, h('p.num', null, String(Object.values(a.cl).reduce((x, y) => x + y, 0))), h('p.g', null, 'toques em botões')), hm && h('div', null, h('p.num', null, hm[0] + 'h'), h('p.g', null, 'sua hora mais usada'))),
      v && h('div.notou', null, h('h3', null, v.t), h('p', null, v.x), v.ir !== 'uso' && h('div.row', null, bt(v.b, () => o.vai(v.ir)))),
      h('h3', null, 'Treinando ou organizando?'), h('div.divide', { role: 'img', 'aria-label': 'Treinando ' + min(a.faz) + ', organizando ' + min(org) }, a.faz >= 1 && h('i', { style: 'flex:' + a.faz }), org >= 1 && h('i', { style: 'flex:' + org })), h('p', null, h('b', null, min(a.faz)), ' treinando e ', h('b', null, min(org)), ' olhando plano, mural e projetos.'),
      h('h3', null, 'Onde o tempo foi'), lista(t.map(([k, s]) => [NOME[k] || k, s]), t[0][1]),
      blocoS, h('h3', null, 'Tela por tela'), h('div.rola', null, h('table', null, h('thead', null, h('tr', null, ['Tela', 'Abriu', 'Tempo por vez', 'Saiu em 10 s', 'Viu até'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', null, ordena(a.ent).map(([k, n]) => h('tr', null, h('th', { scope: 'row' }, NOME[k] || k), h('td', null, String(n)), h('td', null, seg((a.tela[k] || 0) / n)), h('td', null, String(a.rap[k] || 0)), h('td', null, a.fun[k] ? a.fun[k] + '%' : '')))))),
      cs.length > 0 && [h('h3', null, 'Onde você mais toca'), h('div', null, cs.slice(0, 10).map(cli)), cs.length > 10 && det('usoc', 'Todos os toques (' + cs.length + ')', cs.slice(10).map(cli))],
      sg.length > 0 && [h('h3', null, 'O que isso sugere mudar no site'), sg.map(x => h('div.par', null, h('b', null, x[0]), h('p', null, x[1]))), h('p.g', null, 'A revisão das 7h33 lê estes números, muda uma coisa por vez e mede de novo.')],
      as.length > 0 && [h('h3', null, 'Assuntos que mais prenderam'), lista(as, as[0][1])],
      h('h3', null, 'Valeu a pena?'), h('p.g', null, 'Tempo comparado com o que saiu dele no mesmo período.'), h('table', null, h('thead', null, h('tr', null, ['Treino', 'Tempo', 'Resultado'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', null, o.valeu(soma(d, 1 - per), d).map(x => h('tr', null, h('th', { scope: 'row' }, x[1]), h('td', null, a.tela[x[0]] >= 1 ? min(a.tela[x[0]]) : a.abriu[x[0]] ? 'aberto ' + a.abriu[x[0]] + (a.abriu[x[0]] === 1 ? ' vez' : ' vezes') : x[3] ? 'sem medição' : 'não abriu'), h('td', null, x[2]))))),
      h('h3', null, 'Dia a dia'), h('div', null, o.colunas('Minutos de uso por dia', sem.map(x => [br(x), Math.round((a.dias[x] || 0) / 60)]), 'minutos')),
      det('usoh', 'Por hora do dia', h('table', null, h('thead', null, h('tr', null, ['Hora', 'Tempo'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', null, Object.entries(a.h).sort((x, y) => x[0] - y[0]).map(x => h('tr', null, h('th', { scope: 'row' }, x[0] + 'h'), h('td', null, min(x[1]))))))),
      regra];
  }
  window.CentralUso = { entra, liga, sai, envia, baixa, nota, tela, ultimo, resumo };
})();
