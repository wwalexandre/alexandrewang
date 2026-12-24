// Meu uso: mede quanto tempo o dono passa em cada tela e assunto e monta o relatório.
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
  function conta() {
    const n = Date.now(), dt = Math.min(n - marca, PASSO * 2); marca = n;
    if (!uid || document.visibilityState !== 'visible' || n - ult > PARADO || dt <= 0) return;
    const [tela, assunto] = onde(), k = tela + (assunto ? '|' + String(assunto).slice(0, 40) : ''), s = dt / 1000, hh = new Date().getHours();
    muda(t => { if (t.k[k] == null && Object.keys(t.k).length > 120) return; t.k[k] = Math.round(((t.k[k] || 0) + s) * 10) / 10; t.h[hh] = Math.round(((t.h[hh] || 0) + s) * 10) / 10; });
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
    muda(t => { t.v++; }); if (antes) return;
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach(e => addEventListener(e, () => { ult = Date.now(); }, { passive: true, capture: true }));
    setInterval(conta, PASSO); setInterval(envia, 9e4);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { conta(); envia(); } else { ult = marca = Date.now(); if (uid) muda(t => { t.v++; }); } });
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
  const NOME = { hoje: 'Hoje', mural: 'Mural', atlas: 'Meu Atlas', treinar: 'Perguntas rápidas', bd: 'Trilha da BD', projetos: 'Projetos', quadro: 'Quadro', painel: 'Progresso', uso: 'Meu uso', mais: 'Semana e ajustes', joule: 'Joule Studio', raciocinio: 'Raciocínio lógico', cubo: 'Cubo mágico', desafios: 'Desafios Talentos' };
  const FAZ = new Set(['treinar', 'bd', 'joule', 'raciocinio', 'cubo', 'desafios']);
  const num = v => (Number.isFinite(+v) && +v > 0 ? +v : 0);
  function resumo(de, ate) {
    const r = { tot: 0, faz: 0, tela: {}, ass: {}, h: {}, dias: {}, v: 0, abriu: {} };
    for (const x of linhas()) {
      if (x.dia < de || x.dia > ate) continue; const d = x.dados || {};
      for (const [k, s0] of Object.entries(d.k || {})) { const s = num(s0), i = k.indexOf('|'), t = x.app === 'central' ? (i < 0 ? k : k.slice(0, i)) : x.app, a = i < 0 ? '' : k.slice(i + 1); r.tot += s; if (FAZ.has(t)) r.faz += s; r.tela[t] = (r.tela[t] || 0) + s; if (a) { const n = (NOME[t] || t) + ': ' + a; r.ass[n] = (r.ass[n] || 0) + s; } r.dias[x.dia] = (r.dias[x.dia] || 0) + s; }
      for (const [k, s] of Object.entries(d.h || {})) r.h[k] = (r.h[k] || 0) + num(s);
      for (const [k, n] of Object.entries(d.a || {})) r.abriu[k] = (r.abriu[k] || 0) + num(n);
      r.v += num(d.v);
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
  function tela(o) {
    const { h, bt, det, barra, br } = o, d = hj(), a = resumo(soma(d, -6), d), b = resumo(soma(d, -13), soma(d, -7)), nd = Object.keys(a.dias).length;
    const cab = [h('h2', null, 'Meu uso nos últimos 7 dias')], regra = h('p.g', null, 'Conta só com a página aberta na frente e em uso. Depois de 2 minutos sem tocar em nada, para. Não mede Instagram, TikTok nem outros aplicativos.');
    if (a.tot < 60) return [cab, ciclo(o), h('div.vazio', null, h('p', null, 'A medição começou agora. Use normalmente e volte amanhã: o relatório se monta sozinho.')), regra];
    const v = nota(o), lista = (l, mx) => l.map(([n, s]) => h('div.hb', null, h('span', null, n), barra(s / mx * 100), h('span', null, min(s)))), t = ordena(a.tela), as = ordena(a.ass).slice(0, 10), org = a.tot - a.faz;
    const dif = b.tot > 60 ? Math.round((a.tot / b.tot - 1) * 100) : null, sem = [...Array(7)].map((_, i) => soma(d, i - 6)), hm = ordena(a.h)[0];
    return [cab, ciclo(o),
      h('div.placar', null, h('div', null, h('p.num', null, min(a.tot)), h('p.g', null, dif == null ? 'no total' : dif === 0 ? 'igual aos 7 dias anteriores' : Math.abs(dif) + '% a ' + (dif > 0 ? 'mais' : 'menos') + ' que antes')), h('div', null, h('p.num', null, nd + ' de 7'), h('p.g', null, 'dias com uso')), hm && h('div', null, h('p.num', null, hm[0] + 'h'), h('p.g', null, 'sua hora mais usada'))),
      v && h('div.notou', null, h('h3', null, v.t), h('p', null, v.x), v.ir !== 'uso' && h('div.row', null, bt(v.b, () => o.vai(v.ir)))),
      h('h3', null, 'Treinando ou organizando?'), h('div.divide', { role: 'img', 'aria-label': 'Treinando ' + min(a.faz) + ', organizando ' + min(org) }, a.faz >= 1 && h('i', { style: 'flex:' + a.faz }), org >= 1 && h('i', { style: 'flex:' + org })), h('p', null, h('b', null, min(a.faz)), ' treinando e ', h('b', null, min(org)), ' olhando plano, mural e projetos.'),
      h('h3', null, 'Onde o tempo foi'), lista(t.map(([k, s]) => [NOME[k] || k, s]), t[0][1]),
      as.length > 0 && [h('h3', null, 'Assuntos que mais prenderam'), lista(as, as[0][1])],
      h('h3', null, 'Valeu a pena?'), h('p.g', null, 'Tempo comparado com o que saiu dele nos mesmos 7 dias.'), h('table', null, h('thead', null, h('tr', null, ['Treino', 'Tempo', 'Resultado'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', null, o.valeu(soma(d, -6), d).map(x => h('tr', null, h('th', { scope: 'row' }, x[1]), h('td', null, a.tela[x[0]] >= 1 ? min(a.tela[x[0]]) : a.abriu[x[0]] ? 'aberto ' + a.abriu[x[0]] + (a.abriu[x[0]] === 1 ? ' vez' : ' vezes') : x[3] ? 'sem medição' : 'não abriu'), h('td', null, x[2]))))),
      h('h3', null, 'Dia a dia'), h('div', null, o.colunas('Minutos de uso por dia', sem.map(x => [br(x), Math.round((a.dias[x] || 0) / 60)]), 'minutos')),
      det('usoh', 'Por hora do dia', h('table', null, h('thead', null, h('tr', null, ['Hora', 'Tempo'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', null, Object.entries(a.h).sort((x, y) => x[0] - y[0]).map(x => h('tr', null, h('th', { scope: 'row' }, x[0] + 'h'), h('td', null, min(x[1]))))))),
      regra];
  }
  window.CentralUso = { liga, sai, envia, baixa, nota, tela, ultimo, resumo };
})();
