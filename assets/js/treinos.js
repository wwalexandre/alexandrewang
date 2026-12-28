// Treinos: planos, academias, mapa e calendário de duas pessoas. Página privada: tudo vem da tabela central_docs (RLS com is_admin())
// ou de um link de acesso. Este arquivo é público e não tem dado pessoal. Todo texto entra como texto.
(() => {
  'use strict';
  const sb = window.supabase.createClient('https://apezjjrpvlglaawvhqoo.supabase.co', 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', { auth: { persistSession: true, autoRefreshToken: true }, global: { fetch: window.SemRede.busca } });
  const CV = window.Links && window.Links.daUrl();
  const LK = window.Links;
  const $ = i => document.getElementById(i), NS = 'http://www.w3.org/2000/svg';
  const cria = n => (t, p, ...c) => { const [g, ...k] = t.split('.'), e = n ? document.createElementNS(NS, g) : document.createElement(g); if (k.length) e.setAttribute('class', k.join(' ')); for (const a in p || {}) { const v = p[a]; if (v == null || v === false) continue; if (a === 'click' || a === 'change') e.addEventListener(a, v); else if (a === 'value' || a === 'checked') e[a] = v; else e.setAttribute(a, v === true ? '' : v); } e.append(...c.flat(9).filter(x => x != null && x !== false)); return e; };
  const h = cria(false), s = cria(true), bt = (t, f, cl, p) => h('button' + (cl ? '.' + cl : ''), { type: 'button', click: f, ...p }, t);
  const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), dt = x => { const [a, b, c] = x.split('-'); return new Date(+a, b - 1, +(c || 1)); }, soma = (x, n) => { const d = dt(x); d.setDate(d.getDate() + n); return iso(d); }, hj = () => iso(new Date()), br = x => x.slice(8) + '/' + x.slice(5, 7), W = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], MS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const din = v => 'R$\u00a0' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), ORD = ['Gold', 'Gold+', 'Platinum', 'Diamond', 'Diamond+'], cab = (p, x) => ORD.indexOf(x.p) <= ORD.indexOf(p), COR = { Gold: 'p1', 'Gold+': 'p1', Platinum: 'p2', Diamond: 'p3', 'Diamond+': 'p4' };
  const AB0 = [['inicio', 'Início'], ['planos', 'Planos'], ['lugares', 'Lugares'], ['cal', 'Calendário'], ['links', 'Compartilhar']], CH = 'treinos_v1';
  let RO = null; const AB = () => AB0.filter(([k]) => k === 'inicio' || (RO ? RO.includes(k) : true));
  const IC = { inicio: 'M4 11l8-7l8 7v9H4zM10 20v-6h4v6', planos: 'M4 20h4v-5H4zM10 20h4V10h-4zM16 20h4V4h-4z', lugares: 'M12 21c5-6 7-8.500 7-12a7 7 0 1 0-14 0c0 3.500 2 6 7 12zM12 11.500a2.500 2.500 0 1 0 0-5a2.500 2.500 0 0 0 0 5', cal: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4', links: 'M10 14l4-4M8 12l-2 2a3 3 0 0 0 4 4l2-2M16 12l2-2a3 3 0 0 0-4-4l-2 2' };
  const icone = k => s('svg', { viewBox: '0 0 24 24', class: 'ic', 'aria-hidden': 'true' }, s('path', { d: IC[k], fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  let D = null, M = {}, uid = '', pend = {}, aba = 'inicio', fp = 'Gold+', fr = '', ft = '', mes = '', dia = '', enviando = false, voltando = false, sPl = 'Gold+', sN = '3', sQ = '2';

  // ---------- Dados ----------
  const SR = window.SemRede, F = SR.fila({ sb, le: () => ({ uid, M, pend }) }); let em = 0;
  const guarda = () => { try { localStorage.setItem(CH, JSON.stringify({ uid, D, M, pend, base: F.base(), em })); } catch (e) { /* sem espaço */ } }, st = t => { $('st').textContent = t; };
  async function envia() {
    if (!Object.keys(pend).length) return; if (navigator.onLine === false) { RV.caiu(); return; }
    try { const r = await F.envia(); if (!r) return; guarda(); if (r.mudou) desenha(); st('Salvo no celular e no computador.'); RV.ok(); }
    catch (e) { guarda(); st('Sem conexão. Ficou salvo neste aparelho e sobe depois.'); RV.caiu(); }
  }
  const salva = (id, v) => { if (RO) return; M[id] = v; pend[id] = Date.now() + Math.random(); guarda(); desenha(); envia(); };
  async function baixa() { const t0 = Date.now(), { data, error } = await sb.from('central_docs').select('id,dados').or('id.eq.treinos,id.like.tr\\_*'); if (error) throw error; const N = {}; let d = null; data.forEach(x => { if (x.id === 'treinos') d = x.dados; else N[x.id] = x.dados; }); if (D && !d) throw new Error('sessao'); D = d; M = F.recebe(N, t0); em = Date.now(); guarda(); }
  const ok = () => (M.tr_ok || {}).f || {}, lug = i => D.lug.find(x => x.id === i), feitos = () => (M.tr_fui || {}).f || {}, topoD = i => soma(D.topo.de, i);
  // O roteiro do mês do topo já vem pronto; o que for mudado no calendário vale mais.
  const plano = d => { const m = (M.tr_cal || {}).f || {}; if (d in m) return m[d] ? { id: m[d], x: '' } : null; const y = D.topo && D.topo.sem.find(z => topoD(z[0]) === d); return y ? { id: y[1], x: y[2] } : null; };

  // ---------- Início ----------
  const raia = () => s('svg', { viewBox: '0 0 600 400', class: 'raia', 'aria-hidden': 'true' }, [0, 1, 2, 3].map(i => s('rect', { x: 20 + i * 42, y: 20 + i * 42, width: 2400, height: 360 - i * 84, rx: 180 - i * 42, class: 'r' + i })));
  function inicio() {
    const f = ok(), n = (D.agora || []).find(x => !f[x[0]]), T = { planos: 'O que cada plano abre e quanto custa', lugares: 'Mapa e lista, pelo plano que vocês têm', cal: 'Mês a mês, com o mês do topo pronto', links: 'Criar um link para alguém ver' };
    return [h('header.capa.pista', null, raia(), h('div.ct', null, h('h1', { id: 'tit', tabindex: '-1' }, D.conclusao), h('p', null, D.porque))),
      !RO && n && h('section.uma', null, h('h2', null, 'Primeiro, isto'), h('p.ut', null, n[1]), h('p', null, n[2] + ' Até ' + br(n[3]) + '.'), h('div.row', null, bt('Já fiz', () => marca(n[0]), 'p', { id: 'umaF' }))),
      ve('planos') && D.planos && h('section', null, h('h2', null, 'A subida, em quatro degraus'), h('ol.deg', null, D.planos.map(p => h('li.' + COR[p[0]], null, h('b', null, p[0]), h('span', null, din(p[1]) + ' por pessoa'), h('p', null, p[3]))))),
      D.contra && !RO && h('section', null, h('h2', null, 'Antes de assinar, pensem nisto'), h('div.dcs', null, D.contra.map(x => h('article.dc', null, h('h3', null, x[0]), h('p', null, x[1]))))),
      h('section', null, h('h2', null, 'Para onde ir'), h('div.portas.lisa', null, AB().slice(1).map(([k, n2]) => h('button.porta.l-' + k, { type: 'button', id: 'ir' + k, click: () => vai(k) }, icone(k), h('span', null, h('b', null, n2), h('small', null, T[k])))))),
      !RO && D.agora && h('section', null, h('h2', null, 'O que resolver'), h('ul.tar', null, D.agora.map(x => h('li' + (f[x[0]] ? '.fez' : ''), null, h('label', null, h('input', { type: 'checkbox', id: 'ok' + x[0], checked: !!f[x[0]], change: () => marca(x[0]) }), h('span', null, h('b', null, x[1]), h('span.g', null, x[2] + ' Até ' + br(x[3]) + '.'))))))),
      !RO && h('p', null, h('a', { href: '/central/' }, 'Voltar para a Minha Central'))];
  }
  const ve = k => !RO || RO.includes(k), marca = k => { const f = { ...ok() }; if (f[k]) delete f[k]; else f[k] = hj(); salva('tr_ok', { f, at: hj() }); };

  // ---------- Planos ----------
  function planos() {
    const sel = (id, v, l, f) => h('select', { id, change: e => { f(e.target.value); desenha(); } }, l.map(([a, b]) => h('option', { value: a, selected: a === v }, b))), P = D.planos.find(x => x[0] === sPl), q = +sN, pes = +sQ, porT = P[1] / (q * 52 / 12);
    return [topo('Planos', 'Quanto custa e o que abre', 'Só entra aqui o plano com acesso inteiro. Silver e Student ficam de fora.'),
      h('section.conta', null, h('h2', null, 'Faça a conta de vocês'), h('div.duas', null, h('p', null, h('label', { for: 'cPl' }, 'Plano'), sel('cPl', sPl, D.planos.map(x => [x[0], x[0]]), v => { sPl = v; })), h('p', null, h('label', { for: 'cN' }, 'Treinos por semana'), sel('cN', sN, ['1', '2', '3', '4', '5', '6'].map(x => [x, x]), v => { sN = v; })), h('p', null, h('label', { for: 'cQ' }, 'Pessoas'), sel('cQ', sQ, [['1', 'Uma'], ['2', 'Duas']], v => { sQ = v; }))), h('p.big', { 'aria-live': 'polite' }, din(P[1] * pes) + ' por mês'), h('p', null, 'Cada treino sai por ' + din(porT) + ' por pessoa.')),
      D.planos.map((p, i) => { const a = D.planos[i - 1], novos = D.lug.filter(x => a ? cab(p[0], x) && !cab(a[0], x) : cab(p[0], x)), df = a ? p[1] - a[1] : 0;
        return h('section.pl.' + COR[p[0]], null, h('h2', null, p[0]), h('p.pv', null, h('b', null, din(p[1])), a ? ' por pessoa, ' + din(df) + ' a mais que o ' + a[0] : ' por pessoa'), h('p', null, p[2] + '. ' + p[3]), h('h3', null, a ? 'Abre mais ' + novos.length + (novos.length === 1 ? ' lugar' : ' lugares') : novos.length + ' lugares desta lista'), h('ul.nv', null, novos.map(x => h('li', null, h('b', null, x.n), h('span', null, x.x)))), a && h('p.g', null, 'Indo 4 vezes no mês a esses lugares, a diferença sai por ' + din(df / 4) + ' cada vez.'), bt('Ver no mapa', () => { fp = p[0]; fr = ft = ''; vai('lugares'); }, 'q', { id: 'vm' + i })); }),
      h('section', null, h('h2', null, 'Regras que mudam a conta'), h('div.dcs', null, D.regras.map(x => h('article.dc', null, h('h3', null, x[0]), h('p', null, x[1]))))), fontes()];
  }
  const fontes = () => D.fontes && h('p.g', null, 'De onde veio: ', D.fontes.map((x, i) => [i ? ', ' : '', h('a', { href: x[1], target: '_blank', rel: 'noopener' }, x[0])]), '. Horários lidos no site do Wellhub em ' + br(D.em) + '.');

  // ---------- Lugares ----------
  let mapaEl = null, mapa = null, camada = null, chM = '', leaf = null;
  const carregaMapa = () => leaf || (leaf = new Promise((a, b) => { if (window.L) return a(); const e = h('script', { src: '/assets/js/vendor/leaflet.js' }); e.onload = a; e.onerror = () => { leaf = null; b(new Error('mapa')); }; document.head.append(e); }));
  const TP = { academia: 'Academia', diferente: 'Para variar', calma: 'Calma e descanso' }, passa = x => cab(fp, x) && (!fr || x.r === fr) && (!ft || x.t === ft);
  function pintaMapa() {
    const l = D.lug.filter(x => x.lat && passa(x)), k = l.map(x => x.id).join(); if (!mapaEl) mapaEl = h('div.mapa', { id: 'mapa', role: 'region', 'aria-label': 'Mapa das academias. A lista abaixo tem as mesmas.' }); if (k === chM) return; chM = k;
    carregaMapa().then(() => { const G = window.L; if (!mapaEl.isConnected) { chM = ''; return; }
      if (!mapa) { mapa = G.map(mapaEl, { scrollWheelZoom: false }); mapa.attributionControl.setPrefix(''); mapa.attributionControl.getContainer().replaceChildren('© ', h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, 'OpenStreetMap')); const t = G.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }); t.on('tileerror', () => mapaEl.classList.add('semrede')); t.on('tileload', () => mapaEl.classList.remove('semrede')); t.addTo(mapa); camada = G.layerGroup().addTo(mapa); }
      camada.clearLayers(); l.forEach(x => G.marker([x.lat, x.lon], { icon: G.divIcon({ html: h('span.pn.' + COR[x.p]), className: 'pino', iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -14] }), title: x.n, alt: x.n }).bindPopup(h('div.pop', null, h('b', null, x.n), h('p', null, x.x), rota(x))).addTo(camada));
      if (l.length) mapa.fitBounds(G.latLngBounds(l.map(x => [x.lat, x.lon])).pad(.08), { maxZoom: 15, animate: false }); mapa.invalidateSize(); }).catch(() => { chM = ''; mapaEl.classList.add('semrede'); });
  }
  const rota = x => h('a', { href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(x.n + ', ' + x.e + ', São Paulo'), target: '_blank', rel: 'noopener' }, 'Como chegar');
  function lugares() {
    pintaMapa(); const l = D.lug.filter(passa), gr = (id, v, op, f) => h('div.fil.rol', { role: 'group', 'aria-label': id }, op.map(([a, b]) => bt(b, () => { f(a); desenha(); }, 'q', { id: 'f' + id + a.replace('+', 'm'), 'aria-pressed': String(v === a) })));
    return [topo('Lugares', 'Onde treinar', l.length + ' lugares com acesso inteiro no ' + fp + '.'), h('p', null, h('b', null, 'Se o plano for')), gr('Plano', fp, D.planos.map(p => [p[0], p[0]]), v => { fp = v; }), gr('Região', fr, [['', 'Todas as regiões'], ...D.regioes], v => { fr = v; }), gr('Tipo', ft, [['', 'Todo tipo'], ...Object.entries(TP)], v => { ft = v; }), mapaEl, h('p.semr.g', null, 'O mapa precisa de internet. A lista abaixo funciona sem.'),
      D.regioes.filter(r => l.some(x => x.r === r[0])).map(r => h('section', null, h('h2', null, r[1]), h('div.lus', null, l.filter(x => x.r === r[0]).map(x => { const n = Object.values(feitos()).filter(y => y === x.id).length; return h('article.ac.' + COR[x.p], { id: 'l' + x.id }, h('h3', null, x.n), h('p.pd', null, 'A partir do ' + x.p), h('p', null, x.x + '.'), x.a && h('p.av', null, x.a), h('p.g', null, x.e + (x.h ? '. Segunda, ' + x.h.replace(/ - /g, ' às ').replace(/(\d) (\d)/g, '$1 e $2') : '') + (x.s ? '; sábado, ' + x.s.replace(/ - /g, ' às ').replace(/(\d) (\d)/g, '$1 e $2') : '') + '.'), n > 0 && h('p', null, 'Vocês já foram ' + n + (n === 1 ? ' vez.' : ' vezes.')), h('p.lkz', null, rota(x), h('a', { href: x.u, target: '_blank', rel: 'noopener' }, 'Ver no Wellhub'), x.v && h('a', { href: 'https://www.youtube.com/watch?v=' + x.v[0], target: '_blank', rel: 'noopener' }, 'Ver por dentro')), x.v && h('p.g', null, 'Vídeo ' + x.v[1] + '.')); })))), fontes()];
  }

  // ---------- Calendário ----------
  function cal() {
    const ini = mes || (hj() < D.topo.de ? D.topo.de.slice(0, 7) : hj().slice(0, 7)), d0 = dt(ini), n = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), m = D.meses.find(x => x[0] === ini), anda = q => { const d = new Date(d0.getFullYear(), d0.getMonth() + q, 1); mes = iso(d).slice(0, 7); dia = ''; desenha(); }, F = feitos(), P = m && D.planos.find(x => x[0] === m[3]), G = { cheio: 'Mês cheio', medio: 'Dá para manter', livre: 'Mês livre' };
    const dias = Array.from({ length: n }, (_, i) => ini + '-' + p2(i + 1)), v = dias.filter(plano).length, fz = dias.filter(d => F[d]).length;
    const painel = () => { const x = plano(dia), L = x && lug(x.id), f = F[dia]; return h('section.pday', { id: 'pday' }, h('h2', { id: 'pdt', tabindex: '-1' }, br(dia) + ', ' + W[dt(dia).getDay()]), L ? h('p', null, h('b', null, L.n), x.x ? '. ' + x.x : '') : h('p', null, 'Nada marcado neste dia.'), L && L.a && h('p.av', null, L.a), L && h('p.lkz', null, rota(L), h('a', { href: L.u, target: '_blank', rel: 'noopener' }, 'Ver no Wellhub')),
      !RO && h('p.sel', null, h('label', { for: 'dL' }, 'Trocar por'), h('select', { id: 'dL', change: e => salva('tr_cal', { f: { ...((M.tr_cal || {}).f || {}), [dia]: e.target.value }, at: hj() }) }, h('option', { value: '', selected: !L }, 'Nada'), D.regioes.map(r => h('optgroup', { label: r[1] }, D.lug.filter(y => y.r === r[0]).map(y => h('option', { value: y.id, selected: !!L && L.id === y.id }, y.n + ' (' + y.p + ')')))))),
      !RO && L && dia <= hj() && bt(f ? 'Desfazer, não fomos' : 'Fomos', () => { const g = { ...F }; if (f) delete g[dia]; else g[dia] = L.id; salva('tr_fui', { f: g, at: hj() }); }, f ? 'q' : '', { id: 'fui' })); };
    return [topo('Calendário', 'Quando subir de plano', 'Cruza os seus compromissos com o que cada plano pede de tempo.'),
      h('ol.ano', null, D.meses.map(x => h('li', null, h('button.mz.' + x[1] + (x[0] === ini ? '.on' : ''), { type: 'button', id: 'm' + x[0], 'aria-pressed': String(x[0] === ini), click: () => { mes = x[0]; dia = ''; desenha(); } }, h('b', null, MS[+x[0].slice(5) - 1]), h('span', null, x[3] || 'Não mudar'), h('small', null, G[x[1]]))))),
      h('div.cabm', null, bt('Mês anterior', () => anda(-1), 'q', { id: 'mA' }), h('h2', { 'aria-live': 'polite' }, MS[d0.getMonth()] + ' de ' + d0.getFullYear()), bt('Próximo mês', () => anda(1), 'q', { id: 'mP' })),
      m && h('p', null, h('b', null, m[4] + ' '), m[2] + (P ? ' Para dois, ' + din(P[1] * 2) + '.' : '')), (v > 0 || fz > 0) && h('p.g', null, v + (v === 1 ? ' treino marcado' : ' treinos marcados') + (fz ? ', ' + fz + (fz === 1 ? ' feito' : ' feitos') : '') + (v && ini === D.topo.de.slice(0, 7) ? '. É uma sugestão: toque no dia para trocar.' : '.')),
      h('div.grade', { role: 'group', 'aria-label': 'Dias do mês' }, W.map(w => h('span.sm', { 'aria-hidden': 'true' }, w.slice(0, 3))), Array.from({ length: d0.getDay() }, () => h('span')), dias.map(d => { const x = plano(d), L = x && lug(x.id), f = F[d]; return h('button.dz' + (L ? '.' + COR[L.p] + '.tem' : '') + (f ? '.fez' : '') + (d === hj() ? '.hj' : '') + (d === dia ? '.on' : ''), { type: 'button', id: 'd' + d, 'aria-label': br(d) + (L ? ', ' + L.n + (f ? ', feito' : '') : ', livre'), 'aria-pressed': String(d === dia), click: () => { dia = d; desenha(); setTimeout(() => $('pday') && $('pday').scrollIntoView({ block: 'nearest', behavior: calmo() ? 'auto' : 'smooth' }), 30); } }, h('b', null, +d.slice(8)), L && h('span', null, L.n), f && h('i', { 'aria-hidden': 'true' }, 'Feito')); })), dia && painel()];
  }

  // ---------- Compartilhar ----------
  const PARTES = [['planos', 'Planos e conta'], ['lugares', 'Lugares e mapa'], ['cal', 'Calendário', 'Mostra os meses e o que marcaram, sem os seus compromissos']];
  function monta(P) { const d = { em: D.em, lug: D.lug, regioes: D.regioes, planos: D.planos, conclusao: D.conclusao, porque: D.porque }, m = {}; if (P.includes('planos')) { d.regras = D.regras; d.fontes = (D.fontes || []).filter(x => !/TotalPass|Canaltech/i.test(x[0])); } if (P.includes('cal')) { d.topo = D.topo; d.meses = D.meses.map(x => [x[0], x[1], '', x[3], '']); ['tr_cal', 'tr_fui'].forEach(k => { if (M[k]) m[k] = M[k]; }); } return JSON.parse(JSON.stringify({ D: d, M: m })); }
  const DL = LK.dono({ sb, tipo: 'treinos', partes: PARTES, padrao: ['planos', 'lugares', 'cal'], monta, h, bt, muda: () => { if (aba === 'links') desenha(); } });
  const links = () => [topo('Compartilhar', 'Mostre para quem vai treinar junto', 'Esta página não aparece em busca nem no seu site. Só abre com a sua senha ou com um link que você mandar.'), DL.painel()];

  // ---------- Montagem ----------
  const topo = (n, t, x) => h('header.topo', null, h('p', null, n), h('h1', { id: 'tit', tabindex: '-1' }, t), h('p', null, x)), TELA = { inicio, planos, lugares, cal, links }, calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  function desenha() {
    if (!D) return; const f = document.activeElement, id = f && f.id, y = scrollY, rl = [...document.querySelectorAll('.rol')].map(e => e.scrollLeft);
    $('app').className = 't-' + aba; $('app').replaceChildren(...TELA[aba]().flat(9).filter(x => x != null && x !== false)); document.querySelectorAll('.rol').forEach((e, i) => { e.scrollLeft = rl[i] || 0; }); if (aba === 'lugares') pintaMapa();
    $('nav').replaceChildren(...AB().map(([k, n]) => h('button.l-' + k, { type: 'button', id: 'n' + k, 'aria-current': aba === k ? 'page' : null, click: () => vai(k) }, icone(k), h('span', null, n)))); if (id && $(id)) $(id).focus({ preventScroll: true }); scrollTo(0, y);
  }
  function vai(k) { if (!TELA[k] || (RO && k !== 'inicio' && !RO.includes(k))) return; const era = aba, pos = q => AB().findIndex(x => x[0] === q), ida = pos(k) >= pos(aba); aba = k; try { if (RO) { if (!voltando && k !== era) history.pushState({ k }, ''); } else if (!voltando && k !== era) history.pushState(null, '', '#' + k); else history.replaceState(null, '', '#' + k); } catch (e) { /* nada */ } const f = () => { desenha(); scrollTo(0, 0); }; document.documentElement.dataset.ida = ida ? '1' : '0'; if (document.startViewTransition && !calmo()) document.startViewTransition(f); else f(); }
  document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'login') entrar(e.target); else if (e.target.id === 'mfa') codigo(e.target); });

  // ---------- Entrada ----------
  const tela = k => { if (k === 'app') document.title = 'Treinos'; ['boot', 'login', 'mfa', 'app'].forEach(x => { $(x).hidden = x !== k; }); $('nav').hidden = k !== 'app'; };
  const copia = () => { try { return JSON.parse(localStorage.getItem(CH) || 'null'); } catch (e) { return null; } };
  const usa = c => { uid = c.uid; D = c.D; M = c.M || {}; pend = c.pend || {}; em = c.em || 0; F.abre(c); tela('app'); desenha(); };
  async function abre(sessao) {
    try { const { data: n } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (n && n.nextLevel === 'aal2' && n.currentLevel !== 'aal2') { tela('mfa'); $('cod').focus(); return true; } } catch (e) { /* sem internet: segue com a cópia */ }
    if (!(D && uid === sessao.user.id)) { const c = copia(); uid = sessao.user.id; if (c && c.uid === uid && c.D) usa(c); else { D = null; M = {}; pend = {}; em = 0; } }
    try { await baixa(); if (!D) { tela('login'); $('loginErr').textContent = 'Esta conta não tem acesso a esta página.'; return true; } tela('app'); desenha(); st('Sincronizado.'); ligada = true; await envia(); DL.atualiza(); return !Object.keys(pend).length; }
    catch (e) { semConexao(); return false; }
  }
  let ligada = false;
  function semConexao() { if (D) st('Sem conexão. Mostrando a cópia deste aparelho.'); else { tela('boot'); $('boot').textContent = SR.SEM; } RV.caiu(); }
  const RV = CV ? { caiu() {}, ok() {}, tenta() {} } : SR.vigia({ n: () => F.n(), em: () => em, pronto: () => ligada, tenta: async () => { const s2 = await SR.sessao(sb); if (!s2) { D = null; tela('login'); return false; } if (!ligada) { if (!(await abre(s2))) throw new Error('rede'); return; } const r = await F.envia(); if (r) guarda(); await baixa(); desenha(); st('Sincronizado.'); } });
  async function entrar(f) { const b = f.querySelector('button'), er = $('loginErr'); er.textContent = ''; b.disabled = true; const { data, error } = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('se').value }); b.disabled = false; if (error || !data.session) { er.textContent = window.SemRede.erroLogin(error); return; } $('se').value = ''; abre(data.session); }
  async function codigo(f) {
    const b = f.querySelector('button'), er = $('mfaErr'), code = $('cod').value.replace(/\D/g, ''); er.textContent = ''; if (code.length !== 6) { er.textContent = 'Digite os 6 números do app.'; return; } b.disabled = true;
    const { data } = await sb.auth.mfa.listFactors(), fa = data && data.totp && data.totp[0], { error } = fa ? await sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code }) : { error: true }; b.disabled = false;
    if (error) { er.textContent = 'Código inválido ou vencido. Tente o próximo.'; return; } $('cod').value = ''; const { data: q } = await sb.auth.getSession(); if (q.session) abre(q.session);
  }
  const h0 = location.hash.slice(1); if (TELA[h0]) aba = h0;
  addEventListener('popstate', e => { const k = RO ? (e.state && e.state.k) || 'inicio' : location.hash.slice(1) || 'inicio'; if (D && k !== aba) { voltando = true; vai(k); voltando = false; } });
  let ult = Date.now(); document.addEventListener('visibilitychange', () => { if (RO || document.visibilityState !== 'visible' || !D || Date.now() - ult < 15000) return; ult = Date.now(); RV.tenta(); });
  SR.liga('/treinos/sw.js', '/treinos/');
  // Aberta por um link de acesso: não olha login nem cópia do aparelho, só o que o link traz
  if (CV) LK.abre(sb, CV).then(r => { if (!r || r.tipo !== 'treinos') { tela('boot'); $('boot').textContent = 'Este link não está mais ativo. Peça outro a quem mandou.'; $('boot').classList.add('fim'); return; } RO = r.partes; D = r.dados.D; M = r.dados.M || {}; aba = 'inicio'; tela('app'); desenha(); }, () => { tela('boot'); $('boot').textContent = 'Não consegui abrir. Confira a internet e tente de novo.'; });
  else {
    // Abre na hora com a última cópia e atualiza por trás. Sem internet, fica na cópia.
    const eu = SR.dono(), c = eu && copia(); if (c && c.uid === eu && c.D) { usa(c); st('Atualizando...'); } if (eu && navigator.onLine === false) semConexao();
    SR.sessao(sb).then(x => { if (x) abre(x); else { D = null; tela('login'); } }, semConexao);
  }
})();
