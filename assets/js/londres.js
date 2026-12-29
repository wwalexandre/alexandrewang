// Site da viagem (/londres). Página privada, com o mesmo login da Central.
// Este arquivo é público e não tem data, valor nem nome: tudo vem de central_docs, que só abre para o dono logado (RLS).
// Todo texto entra como texto, nunca como HTML.
(function () {
  'use strict';
  const sb = window.supabase.createClient('https://apezjjrpvlglaawvhqoo.supabase.co', 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', { auth: { persistSession: true, autoRefreshToken: true }, global: { fetch: window.SemRede.busca } });
  const $ = i => document.getElementById(i), { cena, icone, onibus } = window.LondresArte, FT = window.LondresFotos || {}, LK = window.Links;
  const h = (t, p, ...c) => { const [tag, ...cl] = t.split('.'), n = document.createElement(tag); if (cl.length) n.className = cl.join(' '); for (const [k, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (typeof v === 'function') n.addEventListener(k, v); else if (k === 'value' || k === 'checked') n[k] = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...c.flat(9).filter(x => x != null && x !== false)); return n; };
  const bt = (t, f, cl, p) => h('button' + (cl ? '.' + cl : ''), { type: 'button', click: f, ...p }, t);
  const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), dt = x => { const [a, b, c] = x.split('-'); return new Date(+a, b - 1, +c); };
  const soma = (x, n) => { const d = dt(x); d.setDate(d.getDate() + n); return iso(d); }, dif = (a, b) => Math.round((dt(b) - dt(a)) / 864e5), br = x => x.slice(8) + '/' + x.slice(5, 7), hj = () => iso(new Date());
  const SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], sem = x => SEM[dt(x).getDay()];
  const rs = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR'), num = t => { const x = String(t || '').trim(), n = parseFloat(x.includes(',') ? x.replace(/\./g, '').replace(',', '.') : x.replace(/\.(?=\d{3}(\D|$))/g, '')); return n > 0 && n < 1e7 ? n : 0; };
  const AB0 = [['inicio', 'Início'], ['roteiro', 'Roteiro'], ['lugares', 'Lugares'], ['dicas', 'Dicas'], ['eventos', 'Eventos'], ['planejar', 'Planejar']], SUB0 = [['preparar', 'Tarefas'], ['dinheiro', 'Dinheiro'], ['sonhos', 'Sonhos'], ['seguranca', 'Segurança e mala'], ['melhorias', 'Melhorias'], ['links', 'Compartilhar']], CH = 'londres_v1';
  // RO: a página aberta por um link de acesso. Mostra só as partes escolhidas e não grava nada.
  let RO = null; const ve = k => !RO || RO.includes(k), SUB = () => SUB0.filter(([k]) => RO ? RO.includes(k) : true), AB = () => [...AB0.slice(0, 1), ...(RO && RO.includes('votar') ? [['votar', 'Votar']] : []), ...AB0.slice(1)].filter(([k]) => k === 'inicio' || (k === 'planejar' ? SUB().length : ve(k))), mae = k => SUB0.some(x => x[0] === k) ? 'planejar' : k === 'votar' && !RO ? 'lugares' : k;
  let D = null, M = {}, pend = {}, uid = '', aba = 'inicio', filtro = '', leg = '', nf = '', soLeg = false, tema = '', msg = '', enviando = false;
  let abertura = true, animaCartoes = false, diaAtual = '', dirDia = 1; const posicoes = new Map();
  const horaLondres = () => { try { const p = new Intl.DateTimeFormat('pt-BR', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()); const g = k => (p.find(x => x.type === k) || {}).value || '00'; return { h: +g('hour'), texto: g('hour') + ':' + g('minute') }; } catch (e) { const d = new Date(); return { h: d.getHours(), texto: p2(d.getHours()) + ':' + p2(d.getMinutes()) }; } };
  const periodoLondres = () => { const h = horaLondres().h; return h >= 19 || h < 6 ? 'noite' : h >= 12 ? 'tarde' : 'manha'; };
  const aplicaTema = () => { let pref = ''; try { pref = localStorage.getItem('londres_tema') || ''; } catch (e) { /* sem guardar */ } const escuro = pref ? pref === 'escuro' : periodoLondres() === 'noite'; document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro'; document.documentElement.dataset.hora = periodoLondres(); const b = $('temaBtn'); if (b) { b.textContent = escuro ? 'Dia' : 'Noite'; b.setAttribute('aria-label', escuro ? 'Usar modo dia' : 'Usar modo noite'); b.setAttribute('aria-pressed', String(escuro)); } };
  aplicaTema(); setInterval(aplicaTema, 60000);
  const aberto = new Set();

  // ---------- Cópia no aparelho e banco ----------
  const CV = LK && LK.daUrl(); // aberta por um link de acesso
  const SR = window.SemRede, F = SR.fila({ sb, le: () => ({ uid, M, pend }) }); let em = 0;
  const guarda = () => { try { localStorage.setItem(CH, JSON.stringify({ uid, D, M, pend, base: F.base(), em })); } catch (e) { /* sem espaço */ } }, st = t => { $('st').textContent = t; };
  async function envia() {
    if (!Object.keys(pend).length) return; if (navigator.onLine === false) { RV.caiu(); return; }
    try { const r = await F.envia(); if (!r) return; guarda(); if (r.mudou) desenha(); st('Salvo no celular e no computador.'); RV.ok(); }
    catch (e) { guarda(); st('Sem conexão. Ficou salvo neste aparelho e sobe depois.'); RV.caiu(); }
  }
  const salva = (id, v) => { if (RO) return; M[id] = v; pend[id] = Date.now() + Math.random(); guarda(); desenha(); envia(); };
  async function baixa() {
    const t0 = Date.now(), { data, error } = await sb.from('central_docs').select('id,dados').or('id.eq.londres,id.eq.cf_londres,id.like.lo_*,id.like.fila_*'); if (error) throw error;
    if (D && !data.some(x => x.id === 'londres')) throw new Error('sessao'); // sem a conta, o banco responde vazio: nunca apagar a cópia por isso
    const n = {}; for (const x of data) if (x.id === 'londres') D = x.dados; else n[x.id] = x.dados; M = F.recebe(n, t0); em = Date.now(); guarda();
  }

  // ---------- Contas ----------
  const cfg = () => M.lo_cfg || {}, de = () => cfg().de || D.de, ate = () => cfg().ate || D.ate, desl = () => dif(D.de, de()), move = d => soma(d, desl());
  const nDias = () => dif(de(), ate()) + 1, dias = () => Array.from({ length: nDias() }, (_, i) => soma(de(), i));
  const ok = () => (M.lo_ok || {}).f || {}, marca = id => { const f = { ...ok() }; if (f[id]) delete f[id]; else f[id] = hj(); salva('lo_ok', { f, at: hj() }); };
  const itens = () => D.prep.flatMap(([k, n, d, l]) => l.map(x => ({ id: x[0], t: x[1], x: x[2], u: x[3], ut: x[4], fase: n, d: k === 'agora' ? d : move(d) }))), prox = () => itens().find(x => !ok()[x.id]);
  // Lugares que chegam dos posts salvos (lo_novos). Entram junto dos outros, sem tocar no roteiro nem nas marcas.
  const nome0 = t => String(t || '').normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toLowerCase(), HORA = { manha: 'm', tarde: 't', noite: 'n' };
  const chegaram = () => { const tem = new Set(D.lug.map(x => nome0(x.n))), vai1 = de(), fim = ate(); return ((M.lo_novos || {}).l || []).filter(x => x && !x.tirar && !tem.has(nome0(x.nome))).map(x => {
    const id = 'n-' + x.id; if (/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(x.foto || '')) FT[id] = [x.foto_autor || 'autor no link', x.foto_licenca || '', x.foto_pagina || x.foto, x.foto]; else if (FT[id] && FT[id][3]) delete FT[id];
    return { id, n: x.nome, b: x.regiao, x: x.texto, t: x.aviso || '', u: x.fonte, p: +x.preco || 0, r: x.reservar ? 1 : 0, lat: x.lat, lon: x.lon, det: { e: x.endereco, h: x.horario, s: x.site, k: x.dicas }, d: x.dia && x.dia >= vai1 && x.dia <= fim ? soma(x.dia, -desl()) : '', h: HORA[x.hora] || '', novo: x.em || '' }; }); };
  // Preço corrigido por uma IA (lo_det.l[id].p) vale no lugar do antigo, na ficha e na conta
  const LG = () => { if (RO) return D.lug; const c = chegaram(), P = (M.lo_det || {}).l || {}, l = c.length ? [...D.lug, ...c.filter(x => !lug(x).fora)] : D.lug; return l.some(x => P[x.id] && P[x.id].p != null) ? l.map(x => P[x.id] && P[x.id].p != null ? { ...x, p: P[x.id].p } : x) : l; };
  const lug = x => ((M.lo_lug || {}).f || {})[x.id] || {}, diaDe = x => { const v = lug(x).d; return v === undefined ? (x.d ? move(x.d) : '') : v; }, poeLug = (x, v) => salva('lo_lug', { f: { ...((M.lo_lug || {}).f || {}), [x.id]: { ...lug(x), ...v } }, at: hj() });
  const foi = x => !!lug(x).ok, doDia = d => LG().filter(x => diaDe(x) === d), cofre = () => M.cf_londres || {}, tem = () => cofre().tem || 0;
  // lo_ord guarda a ordem escolhida para um dia: [[id, período]]. Sem ela, vale manhã, tarde e fim do dia.
  const kOrd = d => soma(d, -desl()), ordem = d => ((M.lo_ord || {}).f || {})[kOrd(d)], poeOrdem = o => { const f = { ...((M.lo_ord || {}).f || {}) }; for (const d in o) if (o[d]) f[kOrd(d)] = o[d]; else delete f[kOrd(d)]; salva('lo_ord', { f, at: hj() }); };
  const noDia = d => { const o = new Map((ordem(d) || []).map(([id, k], i) => [id, { k, i }])), l = doDia(d).map(y => o.has(y.id) ? { ...y, h: o.get(y.id).k } : y), i = y => o.has(y.id) ? o.get(y.id).i : 99; return PER.flatMap(([k]) => l.filter(y => (y.h || '') === k).sort((a, b) => i(a) - i(b))); }, detDe = x => { const a = { ...(x.det || {}) }, b = ((M.lo_det || {}).l || {})[x.id] || {}; for (const k in b) a[k] = b[k]; return a; };
  // Cada gasto vira uma linha com dia e tipo (londres-dinheiro.js). O total é a soma das linhas, e todos os gráficos saem delas.
  const pagos = () => D.pago || LG().filter(x => diaDe(x)).map(x => ({ id: x.id, n: x.n, p: x.p, d: diaDe(x) }));
  function conta(troca) {
    const o = D.orc, c = { hotel: 1, comida: 0, noitesE: o.noitesE, cambio: D.cambio.v, voo: o.voo, sal: 0, extra: 0, ...(M.lo_orc || {}), ...troca }, ds = dias(), noites = Math.max(1, ds.length - 1), nE = Math.min(c.noitesE, noites), dE = D.edim || LG().filter(x => x.b === 'edim').map(diaDe).filter(Boolean).sort()[0] || '';
    const l = window.LondresDinheiro.itens({ dias: ds, nE, dE, c, o, atr: pagos() });
    return { c, o, l, nE, nL: noites - nE, dias: ds, tot: window.LondresDinheiro.soma(l) };
  }
  const cambio = () => (M.lo_orc || {}).cambio || D.cambio.v;
  const progresso = () => { const a = itens(), son = sonhos(), t = conta().tot; return { preparar: [a.filter(x => ok()[x.id]).length, a.length, 'feitas'], sonhos: [son.filter(x => x.ok).length, son.length, 'realizados'], dinheiro: [Math.min(10, Math.floor(tem() / t * 10)), 10, '', rs(tem()) + ' de ' + rs(t)], seguranca: [D.mala.filter((_, i) => ok()['m' + i]).length, D.mala.length, 'itens na mala'] }; };
  function sonhos() { const o = {}; D.son.forEach(([id, t, q, p, c, a]) => { o[id] = { id, t, q, p, c, a }; }); Object.keys(M).filter(k => k.startsWith('lo_so_') && M[k]).forEach(k => { const id = k.slice(6); o[id] = { id, a: 'novo', ...o[id], ...M[k] }; }); return Object.values(o).filter(x => !x.del); }

  // ---------- Fotos ----------
  const comReserva = (n, id) => { n.addEventListener('error', () => { const x = LG().find(y => y.id === id); if (x) n.replaceWith(h('span.sf', { 'aria-hidden': 'true' }, x.n[0])); }); return n; };
  // Lugar sem foto própria mostra a foto da região, com o aviso no texto alternativo e no selo do card
  const REG = { edim: 'roy', city: 'sky', sout: 'spa', west: 'ben', kens: 'vam', bloo: 'bri', soho: 'nat', mayf: 'dau', fora: 'gre' };
  const daRegiao = id => { if (FT[id]) return ''; const x = LG().find(y => y.id === id); return x ? REGF[x.b] || 'ben' : ''; };
  const foto = (id, alt, cl) => { const k = FT[id] ? id : daRegiao(id); return FT[k] ? comReserva(h('img' + (cl ? '.' + cl : ''), { src: FT[k][3] || '/assets/img/londres/' + k + '.webp', alt: k !== id && alt ? 'Foto da região, não do lugar' : alt || '', loading: cl === 'cf' ? 'eager' : 'lazy', decoding: 'async', width: 960, height: 640 }), id) : null; };
  const fora = (u, t2, cl) => h('a' + (cl ? '.' + cl : ''), { href: u, target: '_blank', rel: 'noopener' }, t2), noMaps = x => x.lat ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(x.n.replace(/, por fora|Chá no |Chá da tarde no | no pôr do sol|Trilha do /g, '') + ', ' + (x.b === 'edim' ? 'Edinburgh' : 'London')) : '';
  const creditos = () => h('details.cred', { id: 'dtC' }, h('summary', null, 'De quem são as fotos'), h('ul', null, LG().filter(x => FT[x.id]).map(x => h('li', null, x.n + ': ' + FT[x.id][0] + ', ', fora(FT[x.id][2], FT[x.id][1] + ', Wikimedia Commons')))), h('p.g', null, 'Estações e trajetos: dados abertos da TfL, a empresa de transporte de Londres.'));

  // A foto é um botão: toca e ela cresce com o detalhe do lugar (londres-ficha.js)
  const botaoFoto = (x, p) => h('button.bf', { type: 'button', id: 'f' + p + x.id, 'aria-label': 'Ver detalhes de ' + x.n, click: e => FI.abre(x.id, e.currentTarget) }, foto(x.id, '') || h('span.sf', { 'aria-hidden': 'true' }, x.n[0]));
  const MV = window.LondresMovimento, calmo = MV.calmo;
  $('temaBtn').addEventListener('click', () => { const escuro = document.documentElement.dataset.tema !== 'escuro'; try { localStorage.setItem('londres_tema', escuro ? 'escuro' : 'claro'); } catch (e) { /* sem guardar */ } aplicaTema(); });
  const fundoMapa = (m, el) => { const G = window.L; m.attributionControl.setPrefix(''); m.attributionControl.getContainer().replaceChildren('© ', h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, 'OpenStreetMap')); const til = G.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }); til.on('tileerror', () => el.classList.add('semrede')); til.on('tileload', () => el.classList.remove('semrede')); til.addTo(m); };
  // Vantagem, desvantagem e para quem é (lo_bal). Sem balanço ou sem foto própria, o card ainda tem imagem: a da região, avisada no texto
  const balDe = id => ((M.lo_bal || {}).l || {})[id] || {}, REGF = { edim: 'roy', city: 'sky', sout: 'spa', west: 'ben', kens: 'vam', bloo: 'bri', soho: 'nat', mayf: 'dau', fora: 'gre' };
  const FI = window.LondresFicha.cria({ bal: x => balDe(x.id), h, bt, fora, foto, br, sem, diaDe: x => diaDe(x), noDia: d => noDia(d), todos: () => LG(), det: x => detDe(x), via: () => (M.lo_det || {}).via, em: () => (M.lo_det || {}).at || hj(), preco: x => preco(x), noMaps, regiao: x => (D.bairros.find(b => b[0] === x.b) || ['', ''])[1], ro: () => !!RO, muda: (x, v) => poeLug(x, v), foi: x => foi(x), dias: () => dias(), leaflet: () => carregaMapa(), fundo: fundoMapa, calmo, temFoto: x => !!FT[x.id] });

  const NV = window.LondresNovidades.cria({ bal: id => balDe('e-' + id), foto: (id, alt) => foto(id, alt), cred: k => FT[k], h, bt, fora, br, sem, dif, hj, M: () => M, salva, dias: () => dias(), datas: () => !!D.de, ro: () => !!RO, vai: k => vai(k), redesenha: () => desenha() });

  // ---------- O dia: caminho e chuva (londres-dia.js) ----------
  const DI = window.LondresDia, PQ = { m: 'de manhã', t: 'à tarde', n: 'no fim do dia' }; let TP = DI.guardada(), pedeT = 0, feito = null;
  const minutos = (a, b) => { const v = (M.lo_det || {}).via || {}, i = a.id + '>' + b.id, t = window.LondresFicha.trajeto(a, b, v[i] ? v : { [i]: v[b.id + '>' + a.id] }); return t ? (t.fora ? 600 : t.min) : 20; };
  const tempo = (d, edim) => (TP && TP.l[edim ? 1 : 0] || {})[d], ehEdim = d => { const l = doDia(d); return l.filter(x => x.b === 'edim').length * 2 > l.length; };
  const chega = () => D.de && dias().some(d => d >= hj() && dif(hj(), d) < DI.DIAS);
  const leTempo = () => { if (!chega() || navigator.onLine === false || Date.now() - pedeT < 6e5) return; pedeT = Date.now(); DI.previsao().then(x => { const n = !TP || TP.em !== x.em; TP = x; if (n && /^(inicio|roteiro)$/.test(aba)) desenha(); }, () => { /* sem internet: fica a última previsão */ }); };
  const linhaTempo = d => { const q = d >= hj() && tempo(d, ehEdim(d)); if (!q) return null; const c = ['m', 't', 'n'].filter(k => DI.chove(q[k])); return h('p.tp' + (c.length ? '.ch' : ''), null, h('b', null, c.length ? 'Chuva ' + c.map(k => PQ[k]).join(' e ') + ', ' + Math.max(...c.map(k => q[k].p)) + '% de chance.' : 'Sem chuva forte prevista.'), ' De ' + q.min + ' a ' + q.max + ' °C.'); };
  function troca({ x, k, y, d2 }, d) {
    const era = { lug: [x, y].map(z => [z.id, lug(z).d]), ord: { [d]: ordem(d), ...(d2 && { [d2]: ordem(d2) }) } }, par = l => l.map(z => [z.id, z.h || '']), o = { [d]: par(noDia(d)).map(z => z[0] === x.id ? [y.id, k] : z) }; if (d2) o[d2] = par(noDia(d2)).map(z => z[0] === y.id ? [x.id, z[1]] : z);
    const f = { ...((M.lo_lug || {}).f || {}) }; f[y.id] = { ...f[y.id], d }; f[x.id] = { ...f[x.id], d: d2 || '' }; feito = { d, era, t: y.n + ' entrou no lugar de ' + x.n + (d2 ? ', que foi para ' + br(d2) : ', que ficou sem dia') + '. ' }; salva('lo_lug', { f, at: hj() }); poeOrdem(o);
  }
  const desfaz = () => { const { era } = feito, f = { ...((M.lo_lug || {}).f || {}) }; era.lug.forEach(([id, d]) => { f[id] = { ...f[id] }; if (d === undefined) delete f[id].d; else f[id].d = d; }); feito = null; salva('lo_lug', { f, at: hj() }); poeOrdem(era.ord); };
  function chuva(d, id) {
    if (RO || d < hj()) return null; const t = DI.trocas(d, { dias: dias(), noDia, semDia: () => LG().filter(x => !diaDe(x)), min: minutos, det: detDe, foi, fechado: FI.fechado, hoje: hj(), tempo: (q, x, k) => (tempo(q, x.b === 'edim') || {})[k] });
    return [feito && feito.d === d && h('p.aj', { role: 'status' }, feito.t, bt('Desfazer', desfaz, 'lk', { id: 'aD' + id })),
      t.length > 0 && h('ul.aj', null, t.map(z => h('li', null, h('p', null, h('b', null, z.x.n), ' é ao ar livre e a chuva deve vir ' + PQ[z.k] + '. ', z.y ? 'Dá para trocar por ' + z.y.n + (z.d2 ? ', que está em ' + br(z.d2) + '.' : ', que está sem dia.') : z.reserva ? 'Tem hora certa: leve capa.' : 'Nada coberto da lista encaixa aqui. Leve capa.'), z.y && bt('Trocar', () => troca(z, d), 'p', { id: 'aT' + id + z.x.id, 'aria-label': 'Trocar ' + z.x.n + ' por ' + z.y.n }))))];
  }
  function caminho(d, id) {
    if (RO || d < hj()) return null; const l = noDia(d), tot = DI.total(l, minutos), o = DI.ordena(l, { min: minutos, det: detDe, preso: foi });
    return [l.length > 1 && tot < 600 && h('p.cm', null, h('span', null, 'Entre os lugares: cerca de ' + tot + ' min.'), o.ganho ? bt('Ordenar pelo caminho, ' + o.ganho + ' min a menos', () => { feito = null; poeOrdem({ [d]: o.l.map(z => [z.id, z.h || '']) }); }, 'q', { id: 'aO' + id }) : l.length > 2 && !ordem(d) && h('span.g', null, 'Já está na ordem que anda menos.'), ordem(d) && !(feito && feito.d === d) && bt('Voltar à ordem de antes', () => poeOrdem({ [d]: null }), 'lk', { id: 'aV' + id }))];
  }

  // ---------- Voto de cada um (londres-voto.js) ----------
  // O dono vota em lo_vot. Os votos de fora chegam pelos links e ganham uma cópia em lo_vtl, para abrir sem internet.
  let VT = {}, faltaV = {}, relogio = 0; const chV = 'londres_votos_' + (CV || '').slice(0, 8);
  async function mandaVotos() { for (const [id, v] of Object.entries(faltaV)) { try { const { data, error } = await sb.rpc('votar_link', { p_chave: CV, p_lugar: id, p_voto: v }); if (error) throw error; if (!data) { st('Este link não aceita mais votos. Peça outro a quem mandou.'); return; } if (faltaV[id] === v) delete faltaV[id]; } catch (e) { st('Sem conexão. O voto está guardado e vai depois.'); break; } } try { localStorage.setItem(chV, JSON.stringify(faltaV)); } catch (e) { /* sem espaço */ } if (!Object.keys(faltaV).length) st('Voto guardado.'); }
  function vota(id, v) {
    if (RO) { VT = { ...VT }; if (v) VT[id] = v; else delete VT[id]; faltaV[id] = v; try { localStorage.setItem(chV, JSON.stringify(faltaV)); } catch (e) { /* sem espaço */ } desenha(); clearTimeout(relogio); relogio = setTimeout(mandaVotos, 400); return; }
    const f = { ...((M.lo_vot || {}).f || {}) }; if (v) f[id] = v; else delete f[id]; salva('lo_vot', { f, at: hj() }); clearTimeout(relogio); relogio = setTimeout(() => DL.atualiza(), 5000);
  }
  function chegouVoto() { const v = !RO && DL.votos(); if (!v) return; const l = {}; [...v].sort((a, b) => a.id < b.id ? -1 : 1).forEach(x => { l[x.id] = { f: x.f, nome: x.nome }; }); if (JSON.stringify(l) !== JSON.stringify((M.lo_vtl || {}).l || {})) salva('lo_vtl', { l, at: hj() }); }
  const VO = window.LondresVoto.cria({ h, bt, foto, br, todos: () => LG(), eu: () => RO ? VT : (M.lo_vot || {}).f || {}, outros: () => RO ? [{ nome: 'Quem mandou o link', f: (M.lo_vot || {}).f || {} }] : Object.values((M.lo_vtl || {}).l || {}), vota, preco: x => preco(x), regiao: x => (D.bairros.find(b => b[0] === x.b) || ['', ''])[1], diaDe: x => diaDe(x), foi: x => foi(x), abre: (id, o) => FI.abre(id, o), ro: () => !!RO, muda: () => desenha(), links: () => vai('links'), tem: () => RO ? RO.includes('roteiro') : true, tira: x => poeLug(x, { d: '' }) });
  const votar = () => [topo('Votar', 'O que cada um quer ver', 'Um lugar por vez. O voto do outro só aparece depois do seu.'), VO.tela(), !RO && h('p', null, bt('Voltar para Lugares', () => vai('lugares'), 'lk', { id: 'vtV' }))];

  // ---------- Início ----------
  const TX = { votar: 'Marque o que você quer ver', roteiro: 'O que fazer em cada dia', lugares: 'Mapa e fotos', dicas: 'O que quem já foi ensina', eventos: 'O que só acontece nesses dias', planejar: 'Tarefas, dinheiro, mala e sonhos' };
  const evDe = d => [...(D.ev || []), ...((M.lo_ev || {}).l || [])].filter(e => e[0] === d).concat(NV.noDia(d));
  const PER = [['m', 'Manhã'], ['t', 'Tarde'], ['n', 'Fim do dia'], ['', 'Quando der']];
  const cartaoDia = (d, cheio) => { const x = (D.dias || {})[soma(d, -desl())] || ['', ''], ev = ve('eventos') ? evDe(d) : [], fixo = ev.filter(e => !(D.ev || []).includes(e) || !D.evop), op = ev.filter(e => !fixo.includes(e)), l = noDia(d);
    const um = y => h('li' + (foi(y) ? '.fez' : ''), null, botaoFoto(y, (cheio ? 'h' : 'r')), h('div', null, RO ? h('b', null, y.n) : h('label', null, h('input', { type: 'checkbox', id: 'fo' + (cheio ? 'h' : '') + y.id, checked: foi(y), change: () => poeLug(y, { ok: !foi(y) }) }), h('b', null, y.n)), h('p', null, y.x), FI.fechado(y, d) && h('small.fecha', null, 'Fecha neste dia da semana. '), (y.r > 0 || y.p > 0) && h('small', null, [y.r > 0 && 'Precisa reservar', y.p > 0 && lib(y.p)].filter(Boolean).join('. ')), (t => t && h('small.tj', null, t[0].toUpperCase() + t.slice(1)))(FI.linha(y))));
    return h('article.dia' + (d === hj() ? '.hoje' : '') + (d === diaAtual ? '.atual' : ''), { id: 'd' + d }, h('div.dd', null, h('b', null, d.slice(8)), h('span', null, sem(d))), h('div', null, h('h3', null, x[0] || 'Dia livre'), x[1] && h('p', null, x[1]), linhaTempo(d), chuva(d, (cheio ? 'h' : '') + d),
      fixo.map(e => h('p.ev', null, h('b', null, (e[1] ? e[1] + ', ' : '') + e[2]), ' ' + e[3] + ' ', e[4] && fora(e[4], 'Ver evento'))),
      PER.map(([k, nome]) => { const q = l.filter(y => (y.h || '') === k); return q.length > 0 && h('section.per', null, h('h4', null, nome), h('ul.pd', null, q.map(um))); }), caminho(d, (cheio ? 'h' : '') + d),
      l.length > 1 && l.every(y => y.lat) && h('p', null, fora('https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=' + l[l.length - 1].lat + ',' + l[l.length - 1].lon + '&origin=' + l[0].lat + ',' + l[0].lon + (l.length > 2 ? '&waypoints=' + l.slice(1, -1).map(y => y.lat + ',' + y.lon).join('%7C') : ''), 'Abrir a rota deste dia no Google Maps')),
      op.length > 0 && h('p.g', null, 'Se sobrar tempo: ', op.map((e, i) => [i > 0 && ', ', e[4] ? fora(e[4], e[2]) : e[2]]), '.'))); };
  const capa = (t1, t2, t3, ex) => { const per = periodoLondres(), saud = (per === 'noite' ? 'Boa noite' : per === 'tarde' ? 'Boa tarde' : 'Bom dia') + ' em Londres, ' + horaLondres().texto + '.'; return h('header.capa.h-' + per + (abertura ? '.abre' : ''), null, foto('tow', '', 'cf'), h('i.luz', { 'aria-hidden': 'true' }), h('div.ct', null, h('p.saud', null, saud), t1 && h('p', null, t1), h('h1', { id: 'tit', tabindex: '-1' }, t2), t3 && h('p', null, t3), ex)); };
  const portas = () => h('section', null, h('h2', null, 'Para onde ir'), h('div.portas', null, AB().slice(1).map(([k, nome], i) => h('button.porta.l-' + k + (abertura ? '.abre' : ''), { type: 'button', id: 'ir' + k, style: '--i:' + i, click: () => vai(k) }, foto({ votar: 'spa', roteiro: 'eye', lugares: 'ben', dicas: 'bor', eventos: 'hor', planejar: 'buc' }[k], ''), h('span', null, h('b', null, nome), h('small', null, TX[k]))))));
  function inicio() {
    if (RO && !D.de) return [capa('', 'Londres', 'Lugares, mapa e dicas para a viagem.'), portas()];
    const f = dif(hj(), de()), la = f <= 0 && hj() <= ate(), tit = f > 0 ? 'Faltam ' + f + (f === 1 ? ' dia' : ' dias') + ' para Londres' : la ? 'Dia ' + (1 - f) + ' em viagem' : 'Que viagem', quando = br(de()) + ' a ' + br(ate()) + ', ' + nDias() + ' dias';
    if (RO) return [capa(quando, tit, ''), la && ve('roteiro') && cartaoDia(hj(), true), portas()];
    const a = itens(), n = a.filter(x => ok()[x.id]).length, pct = n / a.length, x = prox(), g = progresso();
    return [capa(quando, tit, '', h('div.pr', null, h('div.prb', { role: 'img', 'aria-label': n + ' de ' + a.length + ' tarefas prontas' }, h('i', { style: '--w:' + pct })), h('p', null, n + ' de ' + a.length + ' tarefas prontas'))),
      la && cartaoDia(hj(), true),
      x && h('section.uma', null, h('h2', null, 'Se for fazer uma coisa só'), h('p.ut', null, x.t), h('p', null, x.x), h('div.row', null, bt('Já fiz', () => marca(x.id), 'p', { id: 'umaF' }), x.u && h('a.b', { href: x.u, ...(x.u[0] === '#' ? {} : { target: '_blank', rel: 'noopener' }) }, x.ut))),
      NV.aviso(), D.aviso && !ok().lic && h('p.aviso', null, D.aviso), portas(),
      h('p', { style: 'margin-top:20px' }, bt('Compartilhar por link', () => vai('links'), 'p', { id: 'irL' })),
      h('section', null, h('h2', null, 'Como está o preparo'), h('div.linhas', null, SUB0.slice(0, 4).map(([k, nome]) => { const [q, t2, un, txt] = g[k]; return h('button.linha.l-planejar', { type: 'button', id: 'pr' + k, click: () => vai(k) }, h('span.ln', null, icone(k), h('b', null, nome)), h('span.tr', { 'aria-hidden': 'true' }, Array.from({ length: t2 }, (_, i2) => h('i' + (i2 < q ? '.f' : '')))), h('span.lq', null, txt || q + ' de ' + t2 + ' ' + un)); }))),
      h('section', null, h('details', { id: 'dtD' }, h('summary', null, 'Mudar as datas'), h('form.duas', { id: 'fdat' }, h('p', null, h('label', { for: 'dde' }, 'Primeiro dia'), h('input', { type: 'date', id: 'dde', value: de(), required: true })), h('p', null, h('label', { for: 'dat' }, 'Último dia'), h('input', { type: 'date', id: 'dat', value: ate(), required: true })), h('button', null, 'Salvar datas')), h('p.g', null, 'O roteiro, os prazos e a conta mudam junto. Os eventos ficam na data deles.')), D.nota && h('p.g', null, D.nota)),
      h('p', null, h('a', { href: '/central/' }, 'Voltar para a Minha Central'))];
  }
  function roteiro() {
    const l = dias(), semDia = LG().filter(x => !diaDe(x)).length;
    if (!l.includes(diaAtual)) diaAtual = l.includes(hj()) ? hj() : l[0];
    const ix = l.indexOf(diaAtual), prog = l.length > 1 ? ix / (l.length - 1) : 1;
    const irDia = (d, foco) => { const j = l.indexOf(d); if (j < 0) return; dirDia = j >= ix ? 1 : -1; diaAtual = d; desenha(); const alvo = $('d' + d), faixa = $('faixaDias'); if (alvo) alvo.scrollIntoView({ behavior: calmo() ? 'auto' : 'smooth', block: 'start' }); if (faixa) { const b = $('fd' + d); if (b) faixa.scrollTo({ left: b.offsetLeft - faixa.clientWidth / 2 + b.clientWidth / 2, behavior: calmo() ? 'auto' : 'smooth' }); if (foco && b) b.focus({ preventScroll: true }); } };
    const faixa = h('div.faixa-wrap', { style: MV.estilo('dia', { '--w': prog, '--vira': 1 }) }, h('div.faixa-topo', null, bt('Anterior', () => irDia(l[ix - 1], true), 'q', { id: 'diaAnt', disabled: ix === 0 }), h('p', { role: 'status' }, 'Dia ' + (ix + 1) + ' de ' + l.length + ', ' + br(diaAtual) + ', ' + sem(diaAtual)), bt('Próximo', () => irDia(l[ix + 1], true), 'q', { id: 'diaProx', disabled: ix === l.length - 1 })), h('div.faixa-dias', { id: 'faixaDias', role: 'group', 'aria-label': 'Dias da viagem' }, l.map(d => bt(br(d), () => irDia(d), 'fdia', { id: 'fd' + d, 'aria-current': d === diaAtual ? 'date' : null, 'aria-label': br(d) + ', ' + sem(d) }))), h('div.prog-viagem', { role: 'img', 'aria-label': 'Progresso da viagem: dia ' + (ix + 1) + ' de ' + l.length }, h('i')), h('span.bus', { 'aria-hidden': 'true' }, onibus())); requestAnimationFrame(() => { const w = $('faixaDias'); if (w) MV.desliza(w.parentElement, 'dia', { '--w': prog, '--vira': dirDia }); });
    return [topo('Roteiro', 'Um dia de cada vez', nDias() + ' dias, de ' + br(de()) + ' a ' + br(ate()) + '. Toque na foto para ver mapa, preço e como chegar.'), h('p.g', null, TP && chega() ? ['Previsão de ' + br(iso(new Date(TP.em))) + ': ', fora('https://open-meteo.com/', 'Open-Meteo'), '.'] : hj() <= ate() ? 'A previsão do tempo aparece aqui 7 dias antes, com troca pronta para dia de chuva.' : ''), faixa, h('div.dias', { 'data-dir': String(dirDia) }, l.map(d => cartaoDia(d))), !RO && semDia > 0 && h('p', null, semDia + ' lugares ainda sem dia. ', bt('Escolher na lista', () => { filtro = ''; leg = 'sem'; soLeg = true; animaCartoes = true; vai('lugares'); }, 'lk', { id: 'mS' }))];
  }

  // ---------- Sonhos ----------
  const fotoDe = id => { const v = M['lo_ft_' + id]; return v && /^data:image\/jpeg;base64,/.test(v.img || '') ? v.img : ''; };
  function telaSonhos() {
    const L = sonhos(), feitos = L.filter(x => x.ok).length;
    return [topo('Sonhos', 'O que faria esta viagem valer', feitos ? feitos + ' de ' + L.length + ' realizados.' : 'Cada sonho tem um próximo passo. Sem passo, é só vontade.'),
      h('div.sonhos', null, L.map((x, i) => { const f = fotoDe(x.id), muda = v => salva('lo_so_' + x.id, { ...(M['lo_so_' + x.id] || {}), ...v, at: hj() }), arq = h('input', { type: 'file', accept: 'image/*', id: 'ft' + x.id, hidden: true, change: async e => { const a = e.target.files[0]; if (!a) return; try { const img = await window.CentralCenas.reduz(a); salva('lo_ft_' + x.id, { img, at: hj() }); } catch (er) { st('Não consegui usar essa foto. Tente outra.'); } } });
        return h('article.so1' + (x.ok ? '.ok' : ''), { style: '--g:' + [-1.200, .8, -.5, 1.100][i % 4] + 'deg' }, h('div.ft', null, f ? h('img', { src: f, alt: '' }) : foto({ castelo: 'edc', livraria: 'dau', museu: 'nhm', potter: 'pot' }[x.id], '') || cena(x.a), x.ok && h('span.carimbo', null, 'Vivido')), h('h3', null, x.t), x.p && h('p', null, h('b', null, 'Próximo passo: '), x.p), h('p.g', null, x.c ? 'Custa ' + rs(x.c * cambio()) + ' por pessoa' : 'Sem custo definido'),
          !RO && h('div.row', null, bt(x.ok ? 'Desfazer' : 'Marcar como realizado', () => { muda({ ok: !x.ok }); if (!x.ok) festa(); }, x.ok ? 'q' : '', { id: 'sr' + x.id }), bt(f ? 'Trocar foto' : 'Pôr foto', () => arq.click(), 'q', { id: 'sf' + x.id }), bt('Tirar', () => { muda({ del: true }); msg = x.id; desenha(); }, 'lk', { id: 'sx' + x.id, 'aria-label': 'Tirar ' + x.t }), arq)); })),
      msg && h('p', { role: 'status' }, 'Sonho retirado. ', bt('Trazer de volta', () => { const k = 'lo_so_' + msg; msg = ''; salva(k, { ...M[k], del: false, at: hj() }); }, 'lk', { id: 'svolta' })),
      h('form.novo', { id: 'fso' }, h('h2', null, 'Pôr um sonho'), h('p', null, h('label', { for: 'soT' }, 'O que você quer viver lá'), h('input', { type: 'text', id: 'soT', maxlength: 80, autocomplete: 'off' })), h('p', null, h('label', { for: 'soP' }, 'Primeiro passo, pequeno'), h('input', { type: 'text', id: 'soP', maxlength: 100, autocomplete: 'off' })), h('p', null, h('label', { for: 'soC' }, 'Quanto custa, em libras (se souber)'), h('input', { type: 'text', id: 'soC', inputmode: 'decimal', autocomplete: 'off' })), h('button', null, 'Guardar sonho'))];
  }

  // ---------- Preparar ----------
  function preparar() {
    const a = itens(), n = a.filter(x => ok()[x.id]).length, px = prox();
    return [topo('Preparar', 'Do passaporte ao embarque', n + ' de ' + a.length + ' prontas. Siga a linha de cima para baixo.'),
      h('ol.trilho', null, D.prep.map(([k, nome, d, l]) => { const q = l.filter(x => ok()[x[0]]).length, dd = k === 'agora' ? '' : move(d), cheia = q === l.length, vez = px && l.some(x => x[0] === px.id);
        return h('li' + (cheia ? '.ok' : vez ? '.vez' : ''), null, h('h2', null, nome), h('p.g', null, cheia ? 'Pronto' : (dd ? 'Até ' + br(dd) + '. ' : '') + q + ' de ' + l.length + (dd && dd < hj() ? '. Passou da data' : '')), l.map(x => h('div.it' + (ok()[x[0]] ? '.fez' : ''), null, h('label', null, h('input', { type: 'checkbox', id: 'p' + x[0], checked: !!ok()[x[0]], change: () => marca(x[0]) }), h('span', null, h('b', null, x[1]), x[2])), x[3] && h('a', { href: x[3], ...(x[3][0] === '#' ? {} : { target: '_blank', rel: 'noopener' }) }, x[4])))); }))];
  }

  // ---------- Lugares: mapa de verdade (Leaflet com OpenStreetMap) ----------
  let mapaEl = null, mapa = null, camada = null, chaveMapa = '', leaf = null;
  const carregaMapa = () => leaf || (leaf = new Promise((ok2, no) => { if (window.L) return ok2(); const e = h('script', { src: '/assets/js/vendor/leaflet.js' }); e.onload = ok2; e.onerror = () => { leaf = null; no(new Error('mapa')); }; document.head.append(e); }));
  const passa = x => !filtro || (filtro === 'novo' ? !!x.novo : filtro[0] === 'd' ? diaDe(x) === filtro.slice(1) : x.b === filtro.slice(1));
  // Legenda que filtra, como no Power BI: o grupo tocado fica em destaque e o resto, sombreado, no mapa e na lista
  const grupo = x => foi(x) ? 'foi' : diaDe(x) ? 'tem' : 'sem', GRU = [['tem', 'com dia marcado'], ['sem', 'sem dia'], ['foi', 'já fomos']], marcas = new Map();
  // Mouse no cartão levanta o pino, e no pino acende o cartão.
  const liga = (id, sim) => { const q = marcas.get(id), e = q && q.m.getElement(), c = $('l' + id); if (e) { e.classList.toggle('sobe', sim); q.m.setZIndexOffset(sim ? 900 : fosco(q.x) ? -900 : 0); } if (c) c.classList.toggle('aceso', sim); };
  // Filtros pela nota do Google (lo_nota). Sem nota conferida, o lugar fica de fora do filtro
  const nota = id => ((M.lo_nota || {}).l || {})[id], NOTAS = [['45', '4,5 ou mais', n => n[0] >= 4.5], ['47', '4,7 ou mais', n => n[0] >= 4.7], ['48', '4,8 ou mais', n => n[0] >= 4.8], ['calmo', 'pouco badalado', n => n[0] >= 4.6 && n[1] <= 5000]];
  const temNota = (k, x) => !!nota(x.id) && NOTAS.find(f => f[0] === k)[2](nota(x.id)), fosco = x => (!!leg && grupo(x) !== leg) || (!!nf && !temNota(nf, x));
  const sombreia = () => marcas.forEach(({ m, x }) => { const e = m.getElement(), so = fosco(x); if (e) e.classList.toggle('apaga', !!so); m.setZIndexOffset(so ? -900 : 0); });
  function pintaMapa() {
    const L = LG().filter(x => x.lat && passa(x) && (filtro ? true : x.b !== 'edim' && x.id !== 'pot')), k = filtro + '|' + L.map(x => x.id + (foi(x) ? 1 : 0) + diaDe(x)).join();
    if (!mapaEl) mapaEl = h('div.mapa', { id: 'mapa', role: 'region', 'aria-label': 'Mapa dos lugares. A lista abaixo tem os mesmos lugares.' });
    if (k === chaveMapa) return; chaveMapa = k;
    carregaMapa().then(() => {
      const G = window.L; if (!mapaEl.isConnected) { chaveMapa = ''; return; }
      if (!mapa) { mapa = G.map(mapaEl, { scrollWheelZoom: false }); fundoMapa(mapa, mapaEl); camada = G.layerGroup().addTo(mapa); }
      camada.clearLayers(); marcas.clear();
      L.forEach(x => { const f = foto(x.id, ''), ic = h('span.pin' + (foi(x) ? '.foi' : diaDe(x) ? '.tem' : ''), null, f || h('b', null, x.n[0])); const m = G.marker([x.lat, x.lon], { icon: G.divIcon({ html: ic, className: 'pino', iconSize: [40, 40], iconAnchor: [20, 20], popupAnchor: [0, -20] }), title: x.n, alt: x.n }); m.bindPopup(h('div.pop', null, foto(x.id, ''), h('b', null, x.n), h('p', null, diaDe(x) ? 'Dia ' + br(diaDe(x)) : preco(x)), bt('Ver detalhes', () => FI.abre(x.id), 'lk'))); m.addTo(camada); marcas.set(x.id, { m, x }); m.on('mouseover', () => liga(x.id, true)); m.on('mouseout', () => liga(x.id, false)); }); sombreia();
      const perto = filtro ? L : L.filter(x => Math.hypot(x.lat - 51.508, (x.lon + .125) * .62) < .035);
      if (L.length) mapa.fitBounds(G.latLngBounds((perto.length ? perto : L).map(x => [x.lat, x.lon])).pad(.06), { maxZoom: 15, animate: false }); mapa.invalidateSize();
    }).catch(() => { chaveMapa = ''; mapaEl.classList.add('semrede'); });
  }
  const lib = v => '£' + (v % 1 ? v.toFixed(2).replace('.', ',') : v), preco = x => x.p ? lib(x.p) + ', ' + rs(x.p * cambio()) + ' por pessoa' : /preço a confirmar/i.test(x.t) ? 'Preço a confirmar' : 'Grátis';
  function lugares() {
    const L = LG().filter(passa), novos = RO ? [] : chegaram(), saiu = novos.filter(x => lug(x).fora), op = (v, t2) => h('option', { value: v, selected: filtro === v }, t2), comDia = RO ? !!D.de : true, tem = {}; L.forEach(x => { tem[grupo(x)] = (tem[grupo(x)] || 0) + 1; }); if (!comDia) leg = ''; const fora2 = fosco, V = (leg || nf) && soLeg ? L.filter(x => !fora2(x)) : L; pintaMapa(); sombreia();
    let ordemCartao = 0; const um = x => { const d = diaDe(x), ab = e => FI.abre(x.id, $('fl' + x.id) || e.currentTarget); return h('article.lu' + (foi(x) ? '.fez' : '') + (fora2(x) ? '.apaga' : '') + (animaCartoes ? '.entra' : ''), { id: 'l' + x.id, style: '--i:' + Math.min(ordemCartao++, 11), pointerenter: e => e.pointerType === 'mouse' && liga(x.id, true), pointerleave: e => e.pointerType === 'mouse' && liga(x.id, false) }, h('div.lf', null, botaoFoto(x, 'l'), (t => t && h('span.lr', null, t))(daRegiao(x.id) ? 'Foto da região' : (window.LondresFotosRua || []).includes(x.id) ? 'Foto da rua' : ''), (t => t && h('span.lv', { 'aria-hidden': 'true' }, t[0].toUpperCase() + t.slice(1)))(FI.metro(x))), h('div.lt', null, h('h3', null, h('button.ln2', { type: 'button', click: ab }, x.n)), h('p', null, x.x), (n => n && h('p.nt', null, h('b', null, n[0].toFixed(1).replace('.', ',')), ' no Google, ' + n[1].toLocaleString('pt-BR') + ' avaliações'))(nota(x.id)), (b => (b.v || b.c) && h('ul.bal', null, b.v && h('li.pro', null, h('span.so', null, 'A favor: '), b.v), b.c && h('li.con', null, h('span.so', null, 'Contra: '), b.c)))(balDe(x.id)), h('p.pc', null, h('b', null, preco(x)), d ? '. Dia ' + br(d) + ', ' + sem(d) : RO ? '' : '. Ainda sem dia'), FI.fechado(x, d) && h('p.fecha', null, 'Fecha neste dia da semana.'), x.novo && h('p.g', null, 'Chegou dos seus salvos em ' + br(x.novo) + '.'))); };
    return [topo('Lugares', 'Onde ir', LG().length + ' lugares. Toque em um para ver mapa, preço, transporte e dicas.'),
      !RO && h('p', null, bt('Votar no que queremos ver', () => vai('votar'), 'p', { id: 'irV' })),
      h('p.sel', null, h('label', { for: 'fil' }, 'Mostrar'), h('select', { id: 'fil', change: e => { filtro = e.target.value; animaCartoes = true; desenha(); } }, op('', 'Londres inteira'), h('optgroup', { label: 'Por região' }, D.bairros.map(([k, n]) => op('b' + k, n))), novos.length > saiu.length && op('novo', 'Chegaram dos salvos'), comDia && h('optgroup', { label: 'Por dia' }, dias().filter(d => doDia(d).length).map(d => op('d' + d, br(d) + ', ' + sem(d)))))),
      mapaEl, h('p.semr.g', null, 'O mapa precisa de internet. A lista abaixo funciona sem.'), comDia && h('div.leg', { role: 'group', 'aria-label': 'Filtrar por situação' }, GRU.map(([k, n]) => h('button', { type: 'button', id: 'lg' + k, 'aria-pressed': String(leg === k), disabled: !tem[k] && leg !== k, click: () => { leg = leg === k ? '' : k; if (!leg && !nf) soLeg = false; animaCartoes = true; desenha(); } }, h('i.' + k), n + ' ', h('b', null, tem[k] || 0)))),
      M.lo_nota && h('div.leg.ntf', { role: 'group', 'aria-label': 'Filtrar pela nota do Google' }, h('span', null, 'Nota no Google'), NOTAS.map(([k, n]) => h('button', { type: 'button', id: 'nf' + k, 'aria-pressed': String(nf === k), click: () => { nf = nf === k ? '' : k; if (!leg && !nf) soLeg = false; animaCartoes = true; desenha(); } }, n, h('b', null, String(L.filter(x => temNota(k, x)).length))))),
      nf === 'calmo' && h('p.g', null, 'Pouco badalado: nota de 4,6 para cima com até 5 mil avaliações. Fila e segurança da rua não foram medidas.'),
      h('p.legm', { role: 'status' }, leg || nf ? [L.filter(x => !fosco(x)).length + ' de ' + L.length + ' lugares em destaque. ', bt(soLeg ? 'Mostrar os outros sombreados' : 'Esconder os outros', () => { soLeg = !soLeg; animaCartoes = true; desenha(); }, 'lk', { id: 'lgS' }), ' ', bt('Limpar filtro', () => { const volta = nf ? 'nf' + nf : 'lg' + leg; leg = nf = ''; soLeg = false; animaCartoes = true; desenha(); $(volta).focus({ preventScroll: true }); }, 'lk', { id: 'lgX' })] : 'Toque em um filtro para destacar no mapa e na lista.'),
      D.bairros.filter(([k]) => V.some(x => x.b === k)).map(([k, n]) => [n, V.filter(x => x.b === k).sort((a, b) => fora2(a) - fora2(b))]).sort((a, b) => fora2(a[1][0]) - fora2(b[1][0])).map(([n, l]) => h('section', null, h('h2', null, n), h('div.lus', null, l.map(um)))), !RO && entrada(novos.length - saiu.length, saiu), D.fon && h('p.g', null, D.fon), M.lo_nota && h('p.g', null, 'Notas do Google Maps lidas em ' + br(M.lo_nota.at) + '. Elas mudam com o tempo.'), creditos()];
  }

  // ---------- Lugares que chegam dos salvos ----------
  // O código aparece uma vez só. No banco fica o resumo dele, que não serve para entrar em lugar nenhum.
  let ent, codigoNovo = '', erroEnt = '';
  const leEnt = () => { if (ent !== undefined || navigator.onLine === false) return; ent = null; sb.from('central_entradas').select('criado_em,usado_em,vezes').eq('tipo', 'londres').maybeSingle().then(({ data }) => { ent = data || false; if (aba === 'lugares') desenha(); }); };
  async function criaCodigo() {
    const b = crypto.getRandomValues(new Uint8Array(32)), c = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), r = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(c)))].map(x => x.toString(16).padStart(2, '0')).join('');
    const x = await sb.from('central_entradas').delete().eq('tipo', 'londres'), y = x.error ? x : await sb.from('central_entradas').insert({ user_id: uid, tipo: 'londres', resumo: r });
    erroEnt = y.error ? 'Não consegui criar. Confira a internet e tente de novo.' : ''; codigoNovo = y.error ? '' : c; ent = y.error ? undefined : { vezes: 0 }; desenha();
  }
  function entrada(n, saiu) {
    leEnt(); const lig = ent && ent.vezes > 0;
    return h('details.entra', { id: 'dtN' }, h('summary', null, 'Receber lugares do Instagram e do TikTok'), h('p', null, lig ? 'Ligado. Última entrega em ' + br(iso(new Date(ent.usado_em))) + '. ' + (n === 1 ? '1 lugar chegou.' : n + ' lugares chegaram.') : 'Os lugares dos seus posts salvos entram aqui sozinhos. Falta ligar uma vez.'),
      codigoNovo ? [h('p', null, h('b', null, 'Copie agora: o código só aparece esta vez.')), h('p.cod', { id: 'codN' }, codigoNovo), h('div.row', null, bt('Copiar código', () => navigator.clipboard.writeText(codigoNovo).then(() => st('Código copiado.'), () => st('Não consegui copiar. Selecione e copie.')), 'p', { id: 'cpN' }), h('a.b', { href: D.gh || 'https://github.com', target: '_blank', rel: 'noopener' }, 'Abrir o GitHub')), h('p.g', null, 'No GitHub, em Name escreva LONDRES_CODIGO. Em Secret, cole o código. Toque em Add secret.')]
        : h('div.row', null, bt(ent ? 'Trocar o código' : 'Criar código', criaCodigo, ent ? 'q' : 'p', { id: 'crN' })), erroEnt && h('p', { role: 'alert' }, erroEnt), ent && !codigoNovo && h('p.g', null, 'O mesmo código atualiza a Central. Trocar desliga o anterior nos dois.'),
      saiu.length > 0 && h('p', null, saiu.length + (saiu.length === 1 ? ' lugar retirado. ' : ' lugares retirados. '), bt('Trazer de volta', () => { const f = { ...((M.lo_lug || {}).f || {}) }; saiu.forEach(x => { f[x.id] = { ...f[x.id], fora: false }; }); salva('lo_lug', { f, at: hj() }); }, 'lk', { id: 'vtN' })));
  }

  // ---------- Dicas ----------
  function dicas() {
    const L = (D.dicas || []).filter(x => !tema || x[0] === tema), n = (D.dicas || []).reduce((a, x) => a + x[2].length, 0);
    return [topo('Dicas', 'O que quem já foi ensina', n + ' dicas de vídeos e posts, cada uma com a fonte.'),
      h('div.fil.rol', { role: 'group', 'aria-label': 'Assunto' }, [['', 'Todas'], ...(D.dicas || []).map(x => [x[0], x[1]])].map(([k, t2]) => bt(t2, () => { tema = k; desenha(); }, 'q', { id: 'tm' + k, 'aria-pressed': String(tema === k) }))),
      L.map(([k, t2, l]) => h('section', null, h('h2', null, t2), h('div.dcs', null, l.map(x => h('article.dc', null, h('h3', null, x[0]), h('p', null, x[1]), h('p.g', null, fora(x[3], x[2]))))))), h('p.g', null, 'Preços de 2026, ditos nos vídeos e posts. Confira no site oficial antes de pagar.')];
  }

  // ---------- Eventos ----------
  function eventos() {
    const meus = (M.lo_ev || {}).l || [], linha = (q, t2, x, u, ex) => h('li', null, h('b.eq', null, q), h('div', null, h('h3', null, t2), x && h('p', null, x), h('p.lkz', null, u && fora(u, 'Abrir a página'), ex)));
    const nv = NV.eventos(), tec = nv.pop(), dados = [D.quando && h('p.g', null, D.quando), NV.tec(tec),
      h('section', null, h('h2', null, 'Nos dias da viagem'), h('ul.evs', null, [...(D.ev || []), ...meus].sort((a, b) => a[0] < b[0] ? -1 : 1).map(e => linha(br(e[0]), e[2], (e[1] ? e[1] + '. ' : '') + e[3], e[4], !RO && meus.includes(e) && bt('Tirar', () => salva('lo_ev', { l: meus.filter(y => y !== e), at: hj() }), 'lk', { 'aria-label': 'Tirar ' + e[2] }))))),
      !RO && h('details', { id: 'dtE' }, h('summary', null, 'Achei um evento, quero guardar'), h('form.duas', { id: 'fev' }, h('p', null, h('label', { for: 'evT' }, 'Nome'), h('input', { type: 'text', id: 'evT', maxlength: 90, autocomplete: 'off' })), h('p', null, h('label', { for: 'evD' }, 'Dia'), h('input', { type: 'date', id: 'evD' })), h('p', null, h('label', { for: 'evU' }, 'Link'), h('input', { type: 'text', id: 'evU', maxlength: 300, inputmode: 'url', autocomplete: 'off', placeholder: 'https://' })), h('button', null, 'Guardar evento'))),
      D.perto && h('section', null, h('h2', null, 'Logo antes, logo depois ou pago'), h('ul.evs', null, D.perto.map(e => linha(e[0], e[1], e[2], e[3])))),
      D.onl && D.onl.some(e => e[0] >= hj()) && h('section', null, h('h2', null, 'Online, para já conhecer gente'), h('ul.evs', null, D.onl.filter(e => e[0] >= hj()).map(e => linha(br(e[0]), e[2], e[1] + ', horário de Brasília. ' + e[3], e[4])))),
      (D.plat || []).map(([t2, l]) => h('section', null, h('h2', null, t2), h('ul.pls', null, l.map(x => h('li', null, fora(x[2], x[0]), h('span', null, x[1]))))))];
    return [topo('Eventos', 'O que só acontece nesses dias', 'Exposição, show e jogo que têm data. Escolha, e entra no roteiro.'), nv, h('details.nv-t', { id: 'dtT' }, h('summary', null, 'Dados e IA, se sobrar tempo'), dados)];
  }
  const melhorias = () => [topo('Melhorias', 'Este site nunca está pronto', 'Qualquer IA pode propor. O visual só muda depois que você vê a prévia e diz sim.'), NV.melhorias()];

  // ---------- Links de acesso ----------
  // Só entra no link o que foi escolhido, sem nome de pessoa, sem empresa e sem o cofre.
  const PARTES = [['votar', 'Votar no que quer ver', 'A pessoa marca o que quer. É a única coisa que ela muda'], ['roteiro', 'Roteiro', 'Mostra as datas da viagem'], ['lugares', 'Lugares e mapa'], ['dicas', 'Dicas'], ['eventos', 'Eventos'], ['preparar', 'Tarefas', 'Mostra as datas da viagem'], ['dinheiro', 'Dinheiro', 'Mostra quanto custa, não quanto você guardou'], ['sonhos', 'Sonhos', 'Com as fotos que você pôs'], ['seguranca', 'Segurança e mala', 'Sem o endereço do hotel']];
  // As palavras que não podem sair ficam no banco (londres.link), porque este arquivo é público. Sem a lista, nada é compartilhado.
  const barra = () => { if (!D.link || !D.link.fora) throw new Error('sem a lista do que não pode sair'); return new RegExp(D.link.fora, 'i'); };
  let PROIB = null; const limpa = v => typeof v === 'string' ? (PROIB.test(v) ? '' : (D.link.troca || []).reduce((s, [a, b]) => s.replace(new RegExp(a, 'g'), b), v)) : Array.isArray(v) ? v.map(limpa) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, limpa(x)])) : v;
  function monta(P) {
    PROIB = barra();
    const tem2 = k => P.includes(k), datas = tem2('roteiro') || tem2('preparar') || tem2('dinheiro'), d = { cambio: D.cambio, bairros: D.bairros, fon: D.fon, lug: [] }, m = {};
    if (datas) { d.de = de(); d.ate = ate(); }
    if (tem2('lugares') || tem2('roteiro') || tem2('votar')) d.lug = LG().map(({ novo, ...x }) => ({ ...x, ft: FT[x.id] && FT[x.id][3] ? FT[x.id] : undefined, d: tem2('roteiro') ? diaDe(x) : '' }));
    if (tem2('roteiro')) { d.dias = Object.fromEntries(Object.entries(D.dias || {}).map(([k, v]) => [move(k), v])); const f = {}; LG().forEach(x => { if (foi(x)) f[x.id] = { ok: true }; }); m.lo_lug = { f }; if (M.lo_ord) m.lo_ord = { f: Object.fromEntries(Object.entries(M.lo_ord.f || {}).map(([k, v]) => [move(k), v])) }; }
    if (tem2('votar')) m.lo_vot = { f: (M.lo_vot || {}).f || {} };
    if (d.lug.length && M.lo_det) { const l = {}; d.lug.forEach(x => { const y = detDe(x); if (Object.keys(y).length) l[x.id] = y; delete x.det; }); m.lo_det = { at: M.lo_det.at, l, via: tem2('roteiro') ? M.lo_det.via : {} }; }
    if (tem2('dicas')) d.dicas = D.dicas; if (tem2('eventos')) { ['ev', 'evop', 'perto', 'onl', 'plat', 'quando'].forEach(k => { d[k] = D[k]; }); m.lo_ev = M.lo_ev; Object.assign(m, NV.paraLink(tem2('roteiro'))); }
    if (tem2('preparar')) { const v = x => !PROIB.test(x[1] + ' ' + x[2]); d.prep = D.prep.map(([k, n, q, l]) => [k, n, k === 'agora' ? q : move(q), l.filter(v)]); const o = ok(), ids = d.prep.flatMap(x => x[3].map(y => y[0])); m.lo_ok = { f: Object.fromEntries(ids.filter(k => o[k]).map(k => [k, 1])) }; }
    if (tem2('dinheiro')) { d.orc = { ...D.orc, meta: 0, red: '' }; const { sal, ...o } = M.lo_orc || {}; m.lo_orc = o; d.edim = LG().filter(x => x.b === 'edim').map(diaDe).filter(Boolean).sort()[0] || ''; if (!d.lug.length || !tem2('roteiro')) d.pago = LG().filter(x => diaDe(x) && x.p).map(x => ({ p: x.p, d: diaDe(x) })); }
    if (tem2('sonhos')) { d.son = D.son; Object.keys(M).filter(k => /^lo_(so|ft)_/.test(k) && M[k]).forEach(k => { m[k] = M[k]; }); }
    if (tem2('seguranca')) ['tel', 'sau', 'gol', 'fra', 'mala', 'clima'].forEach(k => { d[k] = D[k]; });
    // Depois dos eventos: antes deles, o balanço dos eventos ficava de fora do link
    if (M.lo_bal) { const ids = new Set([...(d.lug || []).map(x => x.id), ...(((m.lo_evn || {}).l) || []).map(e => 'e-' + e.id)]); m.lo_bal = { l: Object.fromEntries(Object.entries(M.lo_bal.l || {}).filter(([k]) => ids.has(k))) }; }
    if (M.lo_nota) { const ids = new Set((d.lug || []).map(x => x.id)); m.lo_nota = { at: M.lo_nota.at, l: Object.fromEntries(Object.entries(M.lo_nota.l || {}).filter(([k]) => ids.has(k))) }; }
    return JSON.parse(JSON.stringify({ D: limpa(d), M: limpa(m) }));
  }
  const DL = LK && LK.dono({ sb, tipo: 'londres', partes: PARTES, padrao: ['lugares', 'dicas', 'eventos'], monta, h, bt, muda: () => { chegouVoto(); if (aba === 'links') desenha(); } });
  const links = () => [topo('Compartilhar', 'Mostre só o que quiser', 'Esta página não aparece em busca nem no seu site. Só abre com a sua senha ou com um link que você mandar.'), DL.painel()];

  // ---------- Dinheiro ----------
  const poeOrc = v => salva('lo_orc', { ...(M.lo_orc || {}), ...v, at: hj() });
  const DN = window.LondresDinheiro.cria({ h, bt, fora, foto, rs, br, sem, conta, ro: () => !!RO, tem, det: () => D.orc.det || {}, lib: v => lib(v), poe: poeOrc, redesenha: () => desenha(), abre: (id, o) => FI.abre(id, o), largura: () => ($('app') || document.body).clientWidth,
    lugares: () => D.pago ? D.pago : LG().map(x => ({ id: x.id, n: x.n, p: x.p, d: diaDe(x), semPreco: preco(x) === 'Preço a confirmar' })) });
  let larg = innerWidth; addEventListener('resize', () => { if (innerWidth !== larg) { larg = innerWidth; if (aba === 'dinheiro' && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) desenha(); } });
  function dinheiro() {
    const { c, nE, nL, tot } = conta(), t = tem(), fal = Math.max(0, tot - t), lim = soma(de(), -20), ms = Math.max(1, (+lim.slice(0, 4) - +hj().slice(0, 4)) * 12 + +lim.slice(5, 7) - +hj().slice(5, 7)), G = (M.lo_gas || {}).l || [], gt = G.reduce((a, x) => a + x.v, 0), o = D.orc;
    const cp = (id, nome, v) => h('p', null, h('label', { for: id }, nome), h('input', { type: 'text', id, inputmode: 'decimal', autocomplete: 'off', value: v ? String(v).replace('.', ',') : '' }));
    return [topo('Dinheiro', rs(tot) + ' por pessoa', nDias() + ' dias, com libra a R$ ' + String(c.cambio).replace('.', ',') + '. Quase tudo ainda é estimativa.'),
      D.orc.red && tot > o.meta && h('p.aviso', null, o.red + ' Do jeito que está, passa ' + rs(tot - o.meta) + ' dessa meta.'), DN.tela(),
      !RO && h('section', null, h('h2', null, 'Ajustar os números'), h('fieldset', null, h('legend', null, 'Noites em Edimburgo'), h('div.fil', null, ['Nenhuma', '1', '2', '3'].map((x, i) => bt(x, () => poeOrc({ noitesE: i }), 'q', { id: 'ne' + i, 'aria-pressed': String(nE === i) })))), h('p.g', null, nL + ' noites em Londres.'),
        h('form', { id: 'forc' }, h('div.duas', null, cp('oV', 'Voo, em reais', c.voo), cp('oC', 'Libra, em reais', c.cambio), cp('oX', 'Eventos e compras (R$)', c.extra), cp('oS', 'Dias sem salário (R$)', c.sal)), h('button', null, 'Refazer a conta')), h('p.g', null, o.obs)),
      !RO && h('section.guar', null, h('h2', null, 'Quanto já guardou'), h('p.big', null, rs(t)), h('div.barra', { role: 'img', 'aria-label': Math.round(Math.min(1, t / tot) * 100) + '% guardado' }, h('i', { style: '--w:' + Math.min(1, t / tot) })), h('p', null, fal ? ['Faltam ' + rs(fal) + '. São ', h('b', null, rs(fal / ms) + ' por mês'), ' até ' + lim.slice(5, 7) + '/' + lim.slice(0, 4) + '.'] : 'Viagem paga.'), h('form.l', { id: 'fcof' }, h('input', { type: 'text', id: 'cof', inputmode: 'decimal', autocomplete: 'off', placeholder: 'Quanto guardou agora', 'aria-label': 'Quanto guardou agora, em reais' }), h('button', null, 'Guardei')), h('p.g', null, 'É o mesmo cofre da Central. É só uma conta: não movimenta dinheiro.')),
      !RO && h('section', null, h('h2', null, 'Gastos na viagem'), h('form.l.gf', { id: 'fgas' }, h('input', { type: 'text', id: 'gv', inputmode: 'decimal', autocomplete: 'off', placeholder: 'Libras', 'aria-label': 'Valor em libras' }), h('select', { id: 'gc', 'aria-label': 'Com o quê' }, ['Comida', 'Transporte', 'Passeio', 'Compras', 'Outro'].map(x => h('option', null, x))), h('button', null, 'Anotar')),
        G.length ? [h('p', null, h('b', null, '£' + gt.toFixed(2).replace('.', ',')), ' até agora, ' + rs(gt * c.cambio) + '.'), h('ul.gl', null, G.slice(-12).reverse().map(x => h('li', null, h('span', null, br(x.d) + ', ' + x.c), h('b', null, '£' + x.v.toFixed(2).replace('.', ',')), bt('Apagar', () => salva('lo_gas', { l: G.filter(y => y !== x), at: hj() }), 'lk', { 'aria-label': 'Apagar gasto de ' + x.c }))))] : h('p.g', null, 'Lá, anote cada gasto na hora. Leva cinco segundos e funciona sem internet.')), h('p.g', null, D.fon)];
  }

  // ---------- Segurança ----------
  function seguranca() {
    const hotel = (M.lo_hot || {}).t || '', n = D.mala.filter((_, i) => ok()['m' + i]).length;
    return [topo('Segurança', 'Se algo der errado, comece aqui', 'Toque no número para ligar. Depois da primeira visita, a tela abre sem internet.'),
      h('div.tels', null, D.tel.map(([v, t, x, u], i) => h('a.tel' + (i ? '' : '.sos'), { href: 'tel:' + u }, h('b', null, v), h('span', null, t), h('small', null, x)))),
      !RO && h('section', null, h('h2', null, 'Endereço do hotel'), h('form', { id: 'fhot' }, h('label', { for: 'hot' }, 'Para mostrar ao motorista ou na imigração'), h('textarea', { id: 'hot', rows: 2, maxlength: 300, value: hotel }), h('button', null, 'Salvar endereço')), h('p.g', null, 'Não escreva aqui número de passaporte, cartão ou senha.')),
      h('div.dupla', null, h('section', null, h('h2', null, 'Saúde'), h('dl', null, D.sau.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b))))), h('section', null, h('h2', null, 'Golpes e armadilhas'), h('dl', null, D.gol.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))))),
      !RO && h('section', null, h('h2', null, 'Não entendeu o que a pessoa disse?'), h('p', null, 'Peça para repetir e deixe o seu aplicativo de reuniões escrever em inglês. Você lê na tela.'), h('p', null, h('b', { lang: 'en' }, 'Sorry, could you say that again? My phone will write it down.')), h('p', null, h('a.b', { href: '/reunioes/', id: 'reuL' }, 'Abrir o Reuniões')), h('p.g', null, 'Avise antes de gravar. Teste aqui no Brasil, com e sem internet, antes de depender dele lá.')),
      h('section', null, h('h2', null, 'Frases para uma hora difícil'), h('ul.fra', null, D.fra.map(([e, p]) => h('li', null, h('div', null, h('b', { lang: 'en' }, e), h('span', null, p)), 'speechSynthesis' in window && bt('Ouvir', () => { const u = new SpeechSynthesisUtterance(e); u.lang = 'en-GB'; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); }, 'q', { 'aria-label': 'Ouvir: ' + e }))))),
      h('section', null, h('h2', null, 'Mala'), h('p', null, n + ' de ' + D.mala.length + ' na mala. ' + D.clima.map(x => x[0] + ': ' + x[1]).join('. ') + '.'), h('div.mala', null, D.mala.map((x, i) => h('label', null, h('input', { type: 'checkbox', id: 'pm' + i, checked: !!ok()['m' + i], change: () => marca('m' + i) }), h('span', null, x)))))];
  }

  // ---------- Montagem ----------
  const subs = () => mae(aba) === 'planejar' && SUB().length > 1 && h('div.fil.rol', { role: 'group', 'aria-label': 'Partes do planejamento' }, SUB().map(([k, n]) => bt(n, () => vai(k), 'q', { id: 'sb' + k, 'aria-pressed': String(aba === k) })));
  const topo = (n, t, x) => [h('header.topo', null, h('p', null, n), h('h1', { id: 'tit', tabindex: '-1' }, t), h('p', null, x)), subs()];
  const TELA = { votar, inicio, roteiro, lugares, dicas, eventos, sonhos: telaSonhos, preparar, dinheiro, seguranca, melhorias, links };
  function festa() { if (calmo()) return; const f = h('div.festa', { 'aria-hidden': 'true' }, Array.from({ length: 28 }, (_, i) => h('i', { style: '--x:' + (i * 37 % 100) + 'vw;--t:' + (i % 7) * .08 + 's;--r:' + i * 47 + 'deg;background:' + ['#f28c28', '#c22f35', '#2458b8', '#ffd08a'][i % 4] }))); document.body.append(f); setTimeout(() => f.remove(), 2600); }
  function marcaNav() { const nav = $('nav'), atual = nav && nav.querySelector('[aria-current]'), ind = nav && nav.querySelector('.nav-ind'); if (!atual || !ind) return; ind.classList.add('on'); MV.desliza(ind, 'nav', { '--x': atual.offsetLeft + 'px', '--w': atual.offsetWidth, '--cor-ind': getComputedStyle(atual).getPropertyValue('--cor') }); }
  addEventListener('resize', () => requestAnimationFrame(marcaNav));
  function desenha() {
    if (!D) return; const f = document.activeElement, id = f && f.id, y = scrollY, val = {}; document.querySelectorAll('#app input[type=text],#app textarea').forEach(e => { if (e.id && e.value !== e.defaultValue) val[e.id] = e.value; }); const ab = [...document.querySelectorAll('#app details[open]')].map(e => e.id);
    $('app').className = 't-' + mae(aba) + (RO ? ' ro' : ''); $('app').replaceChildren(...TELA[aba]().flat(9).filter(x => x != null && x !== false)); if (aba === 'inicio') abertura = false; if (aba === 'lugares') animaCartoes = false;
    for (const k in val) if ($(k)) $(k).value = val[k]; ab.forEach(k => { if ($(k)) $(k).open = true; });
    if (RO) { document.querySelectorAll('#app form').forEach(e => e.remove()); document.querySelectorAll('#app input').forEach(e => { e.disabled = true; }); }
    if (aba === 'lugares') pintaMapa(); if (aba === 'inicio' || aba === 'roteiro') leTempo();
    $('nav').replaceChildren(h('i.nav-ind', { 'aria-hidden': 'true', style: MV.estilo('nav') || null }), ...AB().map(([k, n]) => h('button.l-' + k, { type: 'button', id: 'n' + k, 'data-aba': k, 'aria-current': mae(aba) === k ? 'page' : null, click: () => vai(k) }, icone(k), h('span', null, n)))); requestAnimationFrame(marcaNav);
    FI.refaz(); if (id && $(id)) $(id).focus({ preventScroll: true }); scrollTo(0, y);
  }
  let voltando = false; try { history.scrollRestoration = 'manual'; } catch (e) { /* navegador antigo */ }
  function vai(k) { if (k === 'planejar') k = (SUB()[0] || [])[0]; if (!TELA[k] || (RO && k !== 'inicio' && !RO.includes(k))) return; const era = aba, pos = q => AB().findIndex(x => x[0] === mae(q)), ida = pos(k) >= pos(aba); posicoes.set(era, { y: scrollY, filtro, leg, nf, soLeg }); aba = k; msg = ''; const volta = voltando ? posicoes.get(k) : null; if (volta) { filtro = volta.filtro; leg = volta.leg; nf = volta.nf; soLeg = volta.soLeg; } try { if (RO) { if (!voltando && k !== era) history.pushState({ k }, ''); } else if (!voltando && k !== era) history.pushState(null, '', '#' + k); else history.replaceState(null, '', '#' + k); } catch (e) { /* nada */ } const f = () => { desenha(); scrollTo(0, volta ? volta.y : 0); }; document.documentElement.dataset.ida = ida ? '1' : '0'; if (mae(k) !== mae(era)) MV.troca(mae(k), f); else if (document.startViewTransition && !calmo()) document.startViewTransition(f); else f(); }
  document.addEventListener('submit', e => {
    e.preventDefault(); const id = e.target.id, v = i => $(i).value.trim(), zera = (...l) => l.forEach(i => { $(i).value = $(i).defaultValue = ''; });
    if (id === 'login') return void entrar(e.target); if (id === 'mfa') return void codigo(e.target);
    if (id === 'fdat') { const a = v('dde'), b = v('dat'), n = a && b ? dif(a, b) : -1; if (n < 1 || n > 40) { st('Confira as datas: o último dia precisa vir depois do primeiro, em até 40 dias.'); return; } $('dtD').open = false; salva('lo_cfg', { de: a, ate: b, at: hj() }); }
    if (id === 'fso') { const t = v('soT'); if (!t) { $('soT').focus(); return; } const x = { t, p: v('soP'), c: num(v('soC')), at: hj() }; zera('soT', 'soP', 'soC'); salva('lo_so_' + Date.now(), x); }
    if (id === 'forc') { const c = conta().c, x = { voo: num(v('oV')) || c.voo, cambio: num(v('oC')) || c.cambio, extra: num(v('oX')), sal: num(v('oS')) }; ['oV', 'oC', 'oX', 'oS'].forEach(i => { $(i).defaultValue = $(i).value; }); salva('lo_orc', { ...(M.lo_orc || {}), ...x, at: hj() }); }
    if (id === 'fcof') { const x = num(v('cof')); if (!x) { $('cof').focus(); return; } zera('cof'); const c = cofre(); salva('cf_londres', { ...c, tem: (c.tem || 0) + x, l: [...(c.l || []), { d: hj(), v: x }].slice(-200), at: hj() }); if (tem() >= conta().tot) festa(); }
    if (id === 'fgas') { const x = num(v('gv')); if (!x) { $('gv').focus(); return; } const c = $('gc').value; zera('gv'); salva('lo_gas', { l: [...((M.lo_gas || {}).l || []), { d: hj(), v: x, c }].slice(-400), at: hj() }); }
    if (id === 'fev') { const t = v('evT'), d = v('evD'), u = v('evU'); if (!t || !d) { st('Preencha o nome e o dia.'); $(t ? 'evD' : 'evT').focus(); return; } if (u && !/^https:\/\//.test(u)) { st('O link precisa começar com https://'); $('evU').focus(); return; } zera('evT', 'evD', 'evU'); $('dtE').open = false; salva('lo_ev', { l: [...((M.lo_ev || {}).l || []), [d, '', t, '', u]].slice(-60), at: hj() }); }
    if (id === 'fpm') { const t = v('pmT'); if (!t) { $('pmT').focus(); return; } zera('pmT'); salva('fila_' + Date.now(), { t: t.slice(0, 600), site: 'londres', st: 'novo', at: hj() }); st('Está na fila.'); }
    if (id === 'fhot') { const t = v('hot'); $('hot').defaultValue = $('hot').value; salva('lo_hot', { t, at: hj() }); }
  });

  // ---------- Entrada ----------
  const tela = k => { if (k === 'app') document.title = 'Londres'; ['boot', 'login', 'mfa', 'app'].forEach(x => { $(x).hidden = x !== k; }); $('nav').hidden = k !== 'app'; };
  const copia = () => { try { return JSON.parse(localStorage.getItem(CH) || 'null'); } catch (e) { return null; } };
  const usa = c => { uid = c.uid; D = c.D; M = c.M || {}; pend = c.pend || {}; em = c.em || 0; F.abre(c); tela('app'); desenha(); };
  async function abre(sessao) {
    try { const { data: n } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (n && n.nextLevel === 'aal2' && n.currentLevel !== 'aal2') { tela('mfa'); $('cod').focus(); return true; } } catch (e) { /* sem internet: segue com a cópia */ }
    if (!(D && uid === sessao.user.id)) { const c = copia(); uid = sessao.user.id; if (c && c.uid === uid && c.D) usa(c); else { D = null; M = {}; pend = {}; em = 0; } }
    try { await baixa(); if (!D) { tela('login'); $('loginErr').textContent = 'Esta conta não tem acesso a esta página.'; return true; } tela('app'); desenha(); st('Sincronizado.'); ligada = true; await envia(); DL.atualiza(); guardaFotos(); return !Object.keys(pend).length; }
    catch (e) { semConexao(); return false; }
  }
  let ligada = false;
  // As fotos ficam no aparelho do dono, para abrir no avião e no metrô
  const guardaFotos = () => { if ('serviceWorker' in navigator && !(navigator.connection && navigator.connection.saveData)) navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage({ fotos: Object.keys(FT).filter(k => !FT[k][3]).map(k => '/assets/img/londres/' + k + '.webp') }), () => { /* sem cópia das telas */ }); };
  function semConexao() { if (D) st('Sem conexão. Mostrando a cópia deste aparelho.'); else { tela('boot'); $('boot').textContent = SR.SEM; } RV.caiu(); }
  const RV = CV ? { caiu() {}, ok() {}, tenta() {} } : SR.vigia({ n: () => F.n(), em: () => em, pronto: () => ligada, tenta: async () => { const s2 = await SR.sessao(sb); if (!s2) { D = null; tela('login'); return false; } if (!ligada) { if (!(await abre(s2))) throw new Error('rede'); return; } const r = await F.envia(); if (r) guarda(); await baixa(); desenha(); st('Sincronizado.'); } });
  async function entrar(f) { const b = f.querySelector('button'), er = $('loginErr'); er.textContent = ''; b.disabled = true; const { data, error } = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('se').value }); b.disabled = false; if (error || !data.session) { er.textContent = window.SemRede.erroLogin(error); return; } $('se').value = ''; abre(data.session); }
  async function codigo(f) {
    const b = f.querySelector('button'), er = $('mfaErr'), code = $('cod').value.replace(/\D/g, ''); er.textContent = ''; if (code.length !== 6) { er.textContent = 'Digite os 6 números do app.'; return; } b.disabled = true;
    const { data } = await sb.auth.mfa.listFactors(), fa = data && data.totp && data.totp[0], { error } = fa ? await sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code }) : { error: true }; b.disabled = false;
    if (error) { er.textContent = 'Código inválido ou vencido. Tente o próximo.'; return; } $('cod').value = ''; const { data: q } = await sb.auth.getSession(); if (q.session) abre(q.session);
  }
  const h0 = location.hash.slice(1); if (TELA[h0]) aba = h0; else if (h0 === 'planejar') aba = 'preparar';
  addEventListener('popstate', e => { if (FI.aberta()) { FI.fecha(); history.pushState(RO ? { k: aba } : null, '', RO ? undefined : '#' + aba); return; } const k = RO ? (e.state && e.state.k) || 'inicio' : location.hash.slice(1) || 'inicio'; if (D && k !== aba) { voltando = true; vai(k); voltando = false; } });
  let ult = Date.now(); document.addEventListener('visibilitychange', () => { if (RO || document.visibilityState !== 'visible' || !D || Date.now() - ult < 15000) return; ult = Date.now(); RV.tenta(); });
  SR.liga('/londres/sw.js', '/londres/');
  // Aberta por um link de acesso: não olha login nem cópia do aparelho, só o que o link traz
  if (CV) LK.abre(sb, CV).then(r => { if (!r || r.tipo !== 'londres') { tela('boot'); $('boot').textContent = 'Este link não está mais ativo. Peça outro a quem mandou.'; $('boot').classList.add('fim'); return; } RO = r.partes; D = r.dados.D; M = r.dados.M || {}; VT = r.votos || {}; if (RO.includes('votar')) { try { faltaV = JSON.parse(localStorage.getItem(chV) || '{}') || {}; } catch (e) { faltaV = {}; } for (const k in faltaV) if (faltaV[k]) VT[k] = faltaV[k]; else delete VT[k]; if (Object.keys(faltaV).length) mandaVotos(); addEventListener('online', mandaVotos); } (D.lug || []).forEach(x => { if (x.ft && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(x.ft[3] || '')) FT[x.id] = x.ft; }); aba = 'inicio'; tela('app'); desenha(); }, () => { tela('boot'); $('boot').textContent = 'Não consegui abrir. Confira a internet e tente de novo.'; });
  else {
    // Abre na hora com a última cópia e atualiza por trás. Sem internet, fica na cópia.
    const eu = SR.dono(), c = eu && copia(); if (c && c.uid === eu && c.D) { usa(c); st('Atualizando...'); } if (eu && navigator.onLine === false) semConexao();
    SR.sessao(sb).then(x => { if (x) abre(x); else { D = null; tela('login'); } }, semConexao);
  }
})();
