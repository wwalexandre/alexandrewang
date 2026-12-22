// Atlas de BI: estado comum das três vistas (seleção, busca, filtro por área, destaques e painel).
// Os efeitos das vistas são adaptados do Archify (github.com/tt-a1i/archify, Apache-2.0).
// Os dados (atlas-bi-dados.js) são fictícios.
(function () {
  const D = window.CEREBRO;
  const raiz = document.getElementById('ab');
  if (!D || !raiz) return;
  const EN = document.documentElement.lang === 'en';
  const tr = (pt, en) => (EN ? en : pt);
  const N = D.notas, L = D.links, P = D.pastas;
  const NOME = 0, REL = 1, PASTA = 2, SUB = 3, PAL = 4, DATA = 5, TIPO = 6, STATUS = 7, TAGS = 8, ENT = 9, SAI = 10;
  const CORES = ['#34d399', '#22d3ee', '#e879f9', '#a78bfa', '#60a5fa', '#f472b6', '#fb923c', '#a3e635', '#fb7185', '#94a3b8'];
  const cor = (p) => CORES[p % CORES.length];
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const semAcento = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const fmt = (n) => Number(n).toLocaleString(EN ? 'en-US' : 'pt-BR');
  const curta = (p) => P[p];
  const dataBR = (s) => { if (!s) return ''; const [a, m, d] = s.split('-'); return EN ? `${m}/${d}/${a}` : `${d}/${m}/${a}`; };
  const $ = (id) => document.getElementById(id);

  const sai = N.map(() => []), entra = N.map(() => []);
  L.forEach(([a, b]) => { sai[a].push(b); entra[b].push(a); });
  const grau = N.map((n, i) => sai[i].length + entra[i].length);
  const porPasta = P.map(() => []); N.forEach((n, i) => porPasta[n[PASTA]].push(i));
  const hoje = new Date(D.hoje + 'T12:00:00');
  const dias = N.map((n) => Math.round((hoje - new Date(n[DATA] + 'T12:00:00')) / 864e5));
  const vol = (v) => tr(`${fmt(v)} mil linhas por mês`, `${fmt(v)}k rows a month`);

  const hubsOrd = N.map((_, i) => i).sort((a, b) => N[b][ENT] - N[a][ENT]);
  const ACHADOS = [
    { id: 'hubs', t: tr('Mais usados', 'Most used'), c: '#34d399', notas: hubsOrd.slice(0, 10) },
    { id: 'recentes', t: tr('Atualizados hoje', 'Updated today'), c: '#fbbf24', notas: N.map((_, i) => i).filter((i) => dias[i] === 0) },
    { id: 'orfas', t: tr('Sem ligação', 'Unconnected'), c: '#fb7185', notas: N.map((_, i) => i).filter((i) => grau[i] === 0) },
    { id: 'grandes', t: tr('Maior volume', 'Largest volume'), c: '#a78bfa', notas: N.map((_, i) => i).sort((a, b) => N[b][PAL] - N[a][PAL]).slice(0, 10) },
  ];
  ACHADOS[0].txt = tr(`10 itens que mais recebem ligações. Topo: ${N[hubsOrd[0]][NOME]} (${N[hubsOrd[0]][ENT]})`, `10 items with the most incoming links. Top: ${N[hubsOrd[0]][NOME]} (${N[hubsOrd[0]][ENT]})`);
  ACHADOS[1].txt = tr(`${ACHADOS[1].notas.length} itens com carga de dados de hoje`, `${ACHADOS[1].notas.length} items with today's data load`);
  ACHADOS[2].txt = tr(`${ACHADOS[2].notas.length} painéis que ninguém usa: candidatos a desligar`, `${ACHADOS[2].notas.length} dashboards nobody uses: switch-off candidates`);
  ACHADOS[3].txt = tr('10 itens com mais linhas por mês', '10 items with the most rows a month');

  const state = { sel: -1, pasta: -1, ocultas: new Set(), achado: null, view: 'atlas', resumo: false };
  const views = {}, ouvintes = [];
  let dentro = false;
  const APP = window.APP = {
    D, N, L, P, NOME, REL, PASTA, SUB, PAL, DATA, TIPO, STATUS, TAGS, ENT, SAI, EN, tr,
    cor, rgba, esc, fmt, curta, dataBR, sai, entra, grau, porPasta, dias, ACHADOS, state,
    view(id, v) { views[id] = v; },
    on(fn) { ouvintes.push(fn); },
    emit(o) { renderSide(); renderPastas(); renderAchados(); ouvintes.forEach((fn) => fn(o || {})); },
    acesas() {
      if (state.sel !== -1) return new Set([state.sel, ...sai[state.sel], ...entra[state.sel]]);
      if (state.achado) return new Set(ACHADOS.find((a) => a.id === state.achado).notas);
      return null;
    },
    select(i) { state.sel = i; if (i !== -1) state.achado = null; APP.emit({ sel: true }); },
    focarPasta(p) { state.pasta = state.pasta === p ? -1 : p; if (p !== -1) state.ocultas.delete(p); APP.emit({ pasta: true }); },
    abrir(i) { APP.select(i); },
    tip(x, y, html) {
      const t = $('ab-tip');
      if (!html) { t.hidden = true; return; }
      t.innerHTML = html; t.hidden = false;
      const w = t.offsetWidth, h = t.offsetHeight;
      t.style.left = Math.min(window.innerWidth - w - 8, x + 14) + 'px';
      t.style.top = Math.min(window.innerHeight - h - 8, y + 14) + 'px';
    },
    tipNota(i) {
      const n = N[i];
      return `<b>${esc(n[NOME])}</b><span>${esc(P[n[PASTA]])} / ${esc(n[SUB])}<br>${vol(n[PAL])} · ${n[ENT]} ${tr('entram', 'in')} · ${n[SAI]} ${tr('saem', 'out')}</span>`;
    },
    margens(W) {
      if (W < 760) return { esq: 10, dir: 10 };
      const esq = W > 1100 ? 252 : 214, lado = !$('ab-side').hidden;
      return { esq, dir: lado ? (W > 1100 ? 322 : 282) : 16 };
    },
    caption(txt) { $('ab-caption').textContent = txt; },
    legend(html) { $('ab-legend').innerHTML = html; },
  };

  // ------------------------------------------------------------- abas
  function mostrar(id) {
    state.view = id;
    raiz.querySelectorAll('.ab-tabs button[data-tab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === id)));
    raiz.querySelectorAll('.ab-view').forEach((v) => { v.hidden = v.dataset.view !== id; });
    Object.entries(views).forEach(([k, v]) => { if (k !== id && v.hide) v.hide(); });
    if (views[id]) views[id].show();
    APP.tip(0, 0, '');
  }
  APP.mostrar = mostrar;
  raiz.querySelectorAll('.ab-tabs button[data-tab]').forEach((b) => b.addEventListener('click', () => { if (APP.ligado) mostrar(b.dataset.tab); }));

  // ------------------------------------------------------------- áreas
  const elPastas = $('ab-pastas');
  function renderPastas() {
    elPastas.innerHTML = P.map((p, k) => `<button type="button" class="ab-pasta${state.ocultas.has(k) ? ' off' : ''}${state.pasta === k ? ' on' : ''}" data-p="${k}" title="${tr('Clique: liga e desliga. Clique duplo: só esta.', 'Click: show or hide. Double click: only this one.')}"><i class="ab-dot" style="background:${cor(k)}"></i><span>${esc(p)}</span><em>${porPasta[k].length}</em></button>`).join('');
  }
  let cliqueTimer = null;
  elPastas.addEventListener('click', (e) => {
    const b = e.target.closest('.ab-pasta'); if (!b) return;
    const k = Number(b.dataset.p);
    clearTimeout(cliqueTimer);
    cliqueTimer = setTimeout(() => {
      if (state.ocultas.has(k)) state.ocultas.delete(k); else state.ocultas.add(k);
      if (state.ocultas.has(k) && state.pasta === k) state.pasta = -1;
      if (state.sel !== -1 && state.ocultas.has(N[state.sel][PASTA])) state.sel = -1;
      APP.emit({ filtro: true });
    }, 220);
  });
  elPastas.addEventListener('dblclick', (e) => {
    const b = e.target.closest('.ab-pasta'); if (!b) return;
    clearTimeout(cliqueTimer);
    const k = Number(b.dataset.p);
    state.ocultas = new Set(P.map((_, i) => i).filter((i) => i !== k));
    state.pasta = -1;
    APP.emit({ filtro: true });
  });
  $('ab-todas').addEventListener('click', () => { state.ocultas.clear(); APP.emit({ filtro: true }); });

  // ------------------------------------------------------------- destaques
  const elAch = $('ab-achados');
  function renderAchados() {
    elAch.innerHTML = ACHADOS.map((a) => `<button type="button" class="ab-achado${state.achado === a.id ? ' on' : ''}" data-a="${a.id}" style="--c:${a.c}"><b>${esc(a.t)} · ${a.notas.length}</b><span>${esc(a.txt)}</span></button>`).join('');
  }
  elAch.addEventListener('click', (e) => {
    const b = e.target.closest('.ab-achado'); if (!b) return;
    state.achado = state.achado === b.dataset.a ? null : b.dataset.a;
    if (state.achado) state.sel = -1;
    APP.emit({ achado: true });
  });

  // ------------------------------------------------------------- busca
  const q = $('ab-q'), sug = $('ab-sug');
  const indice = N.map((n, i) => semAcento(n[NOME] + ' ' + P[n[PASTA]] + ' ' + n[SUB] + ' ' + (D.desc[i] || '')));
  let achadosBusca = [], ativo = 0;
  function buscar() {
    const termos = semAcento(q.value.trim()).split(/\s+/).filter(Boolean);
    if (!termos.length) { sug.hidden = true; return; }
    achadosBusca = N.map((n, i) => i).filter((i) => termos.every((t) => indice[i].includes(t)))
      .sort((a, b) => (semAcento(N[b][NOME]).startsWith(termos[0]) - semAcento(N[a][NOME]).startsWith(termos[0])) || grau[b] - grau[a]).slice(0, 8);
    ativo = 0;
    sug.innerHTML = achadosBusca.length ? achadosBusca.map((i, k) => `<button type="button" role="option" data-i="${i}" aria-selected="${k === ativo}"><i style="background:${cor(N[i][PASTA])}"></i><span>${esc(N[i][NOME])}</span><small>${esc(P[N[i][PASTA]])} / ${esc(N[i][SUB])}</small></button>`).join('') : `<p class="ab-note" style="margin:6px">${tr('Nada encontrado.', 'Nothing found.')}</p>`;
    sug.hidden = false;
  }
  function escolher(i) { state.ocultas.delete(N[i][PASTA]); sug.hidden = true; q.blur(); APP.select(i); if (views[state.view] && views[state.view].focar) views[state.view].focar(i); }
  q.addEventListener('input', buscar);
  q.addEventListener('focus', buscar);
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); ativo = (ativo + (e.key === 'ArrowDown' ? 1 : -1) + achadosBusca.length) % Math.max(1, achadosBusca.length); sug.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-selected', String(k === ativo))); }
    if (e.key === 'Enter' && achadosBusca.length) escolher(achadosBusca[ativo]);
    if (e.key === 'Escape') { sug.hidden = true; q.blur(); }
  });
  sug.addEventListener('mousedown', (e) => { const b = e.target.closest('button[data-i]'); if (b) { e.preventDefault(); escolher(Number(b.dataset.i)); } });
  q.addEventListener('blur', () => setTimeout(() => { sug.hidden = true; }, 120));
  // Atalhos só valem com o mouse ou o foco dentro do atlas, para não atrapalhar a página.
  raiz.addEventListener('pointerenter', () => { dentro = true; });
  raiz.addEventListener('pointerleave', () => { dentro = false; });
  document.addEventListener('keydown', (e) => {
    if (!APP.ligado || !(dentro || raiz.contains(document.activeElement))) return;
    if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && document.activeElement !== q) { state.sel = -1; state.achado = null; state.pasta = -1; state.resumo = false; APP.emit({}); }
  });

  // ------------------------------------------------------------- painel lateral
  const side = $('ab-side');
  const item = (i) => `<button type="button" data-i="${i}"><i class="ab-dot" style="background:${cor(N[i][PASTA])}"></i><span>${esc(N[i][NOME])}</span></button>`;
  function renderSide() {
    const i = state.sel;
    side.hidden = i === -1 && state.pasta === -1 && !state.resumo;
    $('ab-resumo').setAttribute('aria-pressed', String(!side.hidden && i === -1 && state.pasta === -1));
    if (i === -1) {
      const max = Math.max(...porPasta.map((x) => x.length));
      const foco = state.pasta !== -1 ? `<div class="ab-k">${tr('Área aberta', 'Open area')}</div><h3 style="color:${cor(state.pasta)}">${esc(P[state.pasta])}</h3><p class="ab-note">${porPasta[state.pasta].length} ${tr('itens. Os mais usados:', 'items. The most used:')}</p><div class="ab-lista">${porPasta[state.pasta].slice().sort((a, b) => N[b][ENT] - N[a][ENT]).slice(0, 12).map(item).join('')}</div>` : '';
      side.innerHTML = `<button type="button" class="ab-fechar" id="ab-fechar" aria-label="${tr('Fechar painel', 'Close panel')}">×</button><div class="ab-k" style="margin-top:2px">Meridara · ${tr('BI farmacêutico', 'Pharma BI')}</div>
        <div class="ab-stats"><div class="ab-stat"><b>${fmt(N.length)}</b><span>${tr('itens', 'items')}</span></div><div class="ab-stat"><b>${fmt(L.length)}</b><span>${tr('ligações', 'links')}</span></div><div class="ab-stat"><b>${P.length}</b><span>${tr('áreas', 'areas')}</span></div></div>
        <p class="ab-note">${tr('Empresa, pessoas e números inventados. Uma ligação vai de quem usa para quem é usado: o painel usa o KPI, o KPI usa a tabela, a tabela vem do sistema.', 'Made-up company, people and numbers. A link goes from the user to what it uses: the dashboard uses the KPI, the KPI uses the table, the table comes from the system.')}</p>
        ${foco}
        <div class="ab-k">${tr('Itens por área', 'Items per area')}</div>
        <div class="ab-hist">${P.map((p, k) => `<button type="button" data-p="${k}"><span>${esc(p)}</span><i style="width:${Math.max(3, 100 * porPasta[k].length / max)}%;background:${cor(k)}"></i><em>${porPasta[k].length}</em></button>`).join('')}</div>`;
      return;
    }
    const n = N[i];
    const saem = sai[i].slice().sort((a, b) => grau[b] - grau[a]), entram = entra[i].slice().sort((a, b) => grau[b] - grau[a]);
    side.innerHTML = `<button type="button" class="ab-fechar" id="ab-fechar" aria-label="${tr('Fechar painel', 'Close panel')}">×</button><div class="ab-k" style="margin-top:2px;color:${cor(n[PASTA])}">${esc(P[n[PASTA]])} / ${esc(n[SUB])}</div>
      <h3>${esc(n[NOME])}</h3><p class="ab-desc">${esc(D.desc[i] || '')}</p>
      <div class="ab-chips"><span class="ab-chip">${tr('atualizado em', 'updated')} ${dataBR(n[DATA])}</span>${dias[i] > 300 ? `<span class="ab-chip" style="color:#fb7185">${tr('sem uso há mais de 300 dias', 'unused for over 300 days')}</span>` : ''}</div>
      <div class="ab-stats"><div class="ab-stat"><b>${fmt(n[PAL])}</b><span>${tr('mil linhas/mês', 'k rows/month')}</span></div><div class="ab-stat"><b>${n[ENT]}</b><span>${tr('usam este', 'use this')}</span></div><div class="ab-stat"><b>${n[SAI]}</b><span>${tr('este usa', 'this uses')}</span></div></div>
      ${entram.length ? `<div class="ab-k">${tr('Quem usa', 'Used by')} (${entram.length})</div><div class="ab-lista">${entram.map(item).join('')}</div>` : ''}
      ${saem.length ? `<div class="ab-k">${tr('Usa', 'Uses')} (${saem.length})</div><div class="ab-lista">${saem.map(item).join('')}</div>` : ''}
      ${!entram.length && !saem.length ? `<p class="ab-note">${tr('Sem nenhuma ligação: ninguém usa e ele não usa nada. No BI, é o primeiro candidato a ser desligado.', 'No links at all: nobody uses it and it uses nothing. In BI, it is the first candidate to switch off.')}</p>` : ''}`;
  }
  side.addEventListener('click', (e) => {
    if (e.target.id === 'ab-fechar') { state.pasta = -1; state.resumo = false; return APP.select(-1); }
    const b = e.target.closest('button[data-i]');
    if (b) { const k = Number(b.dataset.i); state.ocultas.delete(N[k][PASTA]); APP.select(k); if (views[state.view].focar) views[state.view].focar(k); return; }
    const p = e.target.closest('button[data-p]');
    if (p) APP.focarPasta(Number(p.dataset.p));
  });
  $('ab-resumo').addEventListener('click', () => { if (!APP.ligado) return; state.resumo = !state.resumo; if (state.resumo) { state.sel = -1; state.pasta = -1; } APP.emit({}); });
  $('ab-filtros').addEventListener('click', () => raiz.classList.toggle('ab-esq-aberta'));

  APP.ligado = false;
  APP.start = function () {
    if (APP.ligado) return;
    APP.ligado = true;
    raiz.classList.add('ab-ligado');
    renderPastas(); renderAchados(); renderSide();
    mostrar('atlas');
    let pendente = 0;
    window.addEventListener('resize', () => { cancelAnimationFrame(pendente); pendente = requestAnimationFrame(() => { const v = views[state.view]; if (v && v.resize) v.resize(); }); });
  };
  $('ab-pill-sub').textContent = tr(`${N.length} itens · ${L.length} ligações · dados fictícios`, `${N.length} items · ${L.length} links · fictional data`);
  // O véu de entrada: o botão passa pelo pedido de e-mail do site (data-lead-demo) antes de ligar o atlas.
  $('ab-explorar').addEventListener('click', () => { $('ab-veu').hidden = true; APP.start(); });
})();
