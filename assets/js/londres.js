// Site da viagem (/londres). Página privada, com o mesmo login da Central.
// Este arquivo é público e não tem data, valor nem nome: tudo vem de central_docs, que só abre para o dono logado (RLS).
// Todo texto entra como texto, nunca como HTML.
(function () {
  'use strict';
  const sb = window.supabase.createClient('https://apezjjrpvlglaawvhqoo.supabase.co', 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', { auth: { persistSession: true, autoRefreshToken: true } });
  const $ = i => document.getElementById(i), { s, ponte, cena, icone, mapa } = window.LondresArte;
  const h = (t, p, ...c) => { const [tag, ...cl] = t.split('.'), n = document.createElement(tag); if (cl.length) n.className = cl.join(' '); for (const [k, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (k === 'click' || k === 'change') n.addEventListener(k, v); else if (k === 'value' || k === 'checked') n[k] = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...c.flat(9).filter(x => x != null && x !== false)); return n; };
  const bt = (t, f, cl, p) => h('button' + (cl ? '.' + cl : ''), { type: 'button', click: f, ...p }, t);
  const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), dt = x => { const [a, b, c] = x.split('-'); return new Date(+a, b - 1, +c); };
  const soma = (x, n) => { const d = dt(x); d.setDate(d.getDate() + n); return iso(d); }, dif = (a, b) => Math.round((dt(b) - dt(a)) / 864e5), br = x => x.slice(8) + '/' + x.slice(5, 7), hj = () => iso(new Date());
  const SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], sem = x => SEM[dt(x).getDay()];
  const rs = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR'), num = t => { const x = String(t || '').trim(), n = parseFloat(x.includes(',') ? x.replace(/\./g, '').replace(',', '.') : x.replace(/\.(?=\d{3}(\D|$))/g, '')); return n > 0 && n < 1e7 ? n : 0; };
  const AB = [['inicio', 'Início'], ['sonhos', 'Sonhos'], ['preparar', 'Preparar'], ['lugares', 'Lugares'], ['dinheiro', 'Dinheiro'], ['seguranca', 'Segurança']], CH = 'londres_v1';
  let D = null, M = {}, pend = {}, uid = '', aba = 'inicio', bairro = '', modo = 'bairro', msg = '', enviando = false;
  const aberto = new Set();

  // ---------- Cópia no aparelho e banco ----------
  const guarda = () => { try { localStorage.setItem(CH, JSON.stringify({ uid, D, M, pend })); } catch (e) { /* sem espaço */ } }, st = t => { $('st').textContent = t; };
  async function envia() {
    if (enviando || !Object.keys(pend).length) return; enviando = true; const lote = { ...pend }; let error = true;
    try { ({ error } = await sb.from('central_docs').upsert(Object.keys(lote).map(id => ({ user_id: uid, id, dados: M[id], atualizado_em: new Date().toISOString() })), { onConflict: 'user_id,id' })); } catch (e) { /* sem internet */ }
    enviando = false; if (error) { st('Sem conexão. Ficou salvo neste aparelho e sobe depois.'); return; }
    for (const k in lote) if (pend[k] === lote[k]) delete pend[k]; guarda(); st('Salvo no celular e no computador.'); if (Object.keys(pend).length) envia();
  }
  const salva = (id, v) => { M[id] = v; pend[id] = Date.now() + Math.random(); guarda(); desenha(); envia(); };
  async function baixa() {
    const { data, error } = await sb.from('central_docs').select('id,dados').or('id.eq.londres,id.eq.cf_londres,id.like.lo_*'); if (error) throw error;
    const n = {}; for (const x of data) if (x.id === 'londres') D = x.dados; else n[x.id] = x.dados; for (const k in pend) n[k] = M[k]; M = n; guarda();
  }

  // ---------- Contas ----------
  const cfg = () => M.lo_cfg || {}, de = () => cfg().de || D.de, ate = () => cfg().ate || D.ate, desl = () => dif(D.de, de()), move = d => soma(d, desl());
  const nDias = () => dif(de(), ate()) + 1, dias = () => Array.from({ length: nDias() }, (_, i) => soma(de(), i));
  const ok = () => (M.lo_ok || {}).f || {}, marca = id => { const f = { ...ok() }; if (f[id]) delete f[id]; else f[id] = hj(); salva('lo_ok', { f, at: hj() }); };
  const itens = () => D.prep.flatMap(([k, n, d, l]) => l.map(x => ({ id: x[0], t: x[1], x: x[2], u: x[3], ut: x[4], fase: n, d: k === 'agora' ? d : move(d) }))), prox = () => itens().find(x => !ok()[x.id]);
  const lug = x => ((M.lo_lug || {}).f || {})[x.id] || {}, diaDe = x => { const v = lug(x).d; return v === undefined ? (x.d ? move(x.d) : '') : v; }, poeLug = (x, v) => salva('lo_lug', { f: { ...((M.lo_lug || {}).f || {}), [x.id]: { ...lug(x), ...v } }, at: hj() });
  const foi = x => !!lug(x).ok, doDia = d => D.lug.filter(x => diaDe(x) === d), cofre = () => M.cf_londres || {}, tem = () => cofre().tem || 0;
  function conta() {
    const o = D.orc, c = { hotel: 1, comida: 0, noitesE: o.noitesE, cambio: D.cambio.v, voo: o.voo, sal: 0, extra: 0, ...(M.lo_orc || {}) }, noites = Math.max(1, nDias() - 1), nE = Math.min(c.noitesE, noites), nL = noites - nE, H = o.hotel[c.hotel], dL = Math.max(0, nDias() - nE - 1), L = c.cambio;
    const l = [['Voo', c.voo], ['Hotel, ' + noites + ' noites', (nL * H[1] + nE * H[2]) * L / 2], ['Comida, ' + nDias() + ' dias', nDias() * o.comida[c.comida][1] * L], ['Transporte em Londres', (o.aero + dL * o.teto) * L], ['Trem para Edimburgo', nE ? o.trem * L : 0], ['Atrações com dia marcado', D.lug.filter(x => diaDe(x)).reduce((a, x) => a + x.p, 0) * L], ['ETA', o.eta * L], ['eSIM e seguro', o.extra], ['Eventos e compras', c.extra], ['Dias sem salário', c.sal]].filter(x => x[1] > 0);
    return { c, l, nE, nL, tot: l.reduce((a, x) => a + x[1], 0) };
  }
  const progresso = () => { const a = itens(), son = sonhos(), cd = D.lug.filter(x => diaDe(x)), t = conta().tot; return { preparar: [a.filter(x => ok()[x.id]).length, a.length, 'tarefas feitas'], sonhos: [son.filter(x => x.ok).length, son.length, 'realizados'], lugares: [cd.filter(foi).length, cd.length, 'com dia marcado já visitados'], dinheiro: [Math.min(10, Math.floor(tem() / t * 10)), 10, '', rs(tem()) + ' de ' + rs(t)], seguranca: [D.mala.filter((_, i) => ok()['m' + i]).length, D.mala.length, 'itens na mala'] }; };
  function sonhos() { const o = {}; D.son.forEach(([id, t, q, p, c, a]) => { o[id] = { id, t, q, p, c, a }; }); Object.keys(M).filter(k => k.startsWith('lo_so_') && M[k]).forEach(k => { const id = k.slice(6); o[id] = { id, a: 'novo', ...o[id], ...M[k] }; }); return Object.values(o).filter(x => !x.del); }

  // ---------- Início ----------
  const TX = { sonhos: 'O que não pode faltar', preparar: 'Do passaporte ao embarque', lugares: 'Mapa e dia a dia', dinheiro: 'Quanto custa e quanto falta', seguranca: 'Saúde, telefones e mala' };
  const cartaoDia = (d, cheio) => { const x = (D.dias || {})[soma(d, -desl())] || ['', ''], ev = D.ev.filter(e => e[0] === d), l = doDia(d);
    return h('article.dia' + (d === hj() ? '.hoje' : ''), { id: 'd' + d }, h('div.dd', null, h('b', null, d.slice(8)), h('span', null, sem(d))), h('div', null, h('h3', null, x[0] || 'Dia livre'), x[1] && h('p', null, x[1]),
      ev.map(e => h('p.ev', null, h('b', null, (e[1] ? e[1] + ', ' : '') + e[2]), ' ' + e[3] + ' ', h('a', { href: e[4], target: '_blank', rel: 'noopener' }, 'Ver evento'))),
      l.length > 0 && h('ul.ld', null, l.map(y => h('li' + (foi(y) ? '.fez' : ''), null, h('label', null, h('input', { type: 'checkbox', id: 'fo' + (cheio ? 'h' : '') + y.id, checked: foi(y), change: () => poeLug(y, { ok: !foi(y) }) }), h('span', null, y.n)), y.r > 0 && h('small', null, 'Precisa reservar'))))) ); };
  function inicio() {
    const f = dif(hj(), de()), a = itens(), n = a.filter(x => ok()[x.id]).length, pct = n / a.length, x = prox(), g = progresso(), la = f <= 0 && hj() <= ate();
    return [h('header.capa', null, ponte(pct), h('div.ct', null, h('p', null, br(de()) + ' a ' + br(ate()) + ', ' + nDias() + ' dias'), h('h1', { id: 'tit', tabindex: '-1' }, f > 0 ? 'Faltam ' + f + (f === 1 ? ' dia' : ' dias') + ' para Londres' : la ? 'Dia ' + (1 - f) + ' em viagem' : 'Que viagem'), h('p', null, pct < 1 ? 'A ponte baixa conforme vocês se preparam. ' + n + ' de ' + a.length + ' tarefas prontas.' : 'Tudo pronto. Pode atravessar.'))),
      la && cartaoDia(hj(), true),
      x && h('section.uma', null, h('h2', null, 'Se for fazer uma coisa só'), h('p.ut', null, x.t), h('p', null, x.x), h('div.row', null, bt('Já fiz', () => marca(x.id), 'p', { id: 'umaF' }), x.u && h('a.b', { href: x.u, ...(x.u[0] === '#' ? {} : { target: '_blank', rel: 'noopener' }) }, x.ut))),
      D.aviso && !ok().lic && h('p.aviso', null, D.aviso),
      h('p', null, h('a', { href: '/central/' }, 'Voltar para a Minha Central')),
      h('section', null, h('h2', null, 'O mapa da viagem'), h('div.linhas', null, AB.slice(1).map(([k, nome]) => { const [q, t, un, txt] = g[k]; return h('button.linha.l-' + k, { type: 'button', id: 'ir' + k, click: () => vai(k) }, h('span.ln', null, icone(k), h('b', null, nome)), h('span.lx', null, TX[k]), h('span.tr', { 'aria-hidden': 'true' }, Array.from({ length: t }, (_, i) => h('i' + (i < q ? '.f' : '')))), h('span.lq', null, txt || q + ' de ' + t + ' ' + un)); }))),
      h('section', null, h('details', { id: 'dtD' }, h('summary', null, 'Mudar as datas'), h('form.duas', { id: 'fdat' }, h('p', null, h('label', { for: 'dde' }, 'Primeiro dia'), h('input', { type: 'date', id: 'dde', value: de(), required: true })), h('p', null, h('label', { for: 'dat' }, 'Último dia'), h('input', { type: 'date', id: 'dat', value: ate(), required: true })), h('button', null, 'Salvar datas')), h('p.g', null, 'O roteiro, os prazos e a conta mudam junto. Os eventos ficam na data deles.')), D.nota && h('p.g', null, D.nota))];
  }

  // ---------- Sonhos ----------
  const fotoDe = id => { const v = M['lo_ft_' + id]; return v && /^data:image\/jpeg;base64,/.test(v.img || '') ? v.img : ''; };
  function telaSonhos() {
    const L = sonhos(), feitos = L.filter(x => x.ok).length;
    return [topo('Sonhos', 'O que faria esta viagem valer', feitos ? feitos + ' de ' + L.length + ' realizados.' : 'Cada sonho tem um próximo passo. Sem passo, é só vontade.'),
      h('div.sonhos', null, L.map((x, i) => { const f = fotoDe(x.id), muda = v => salva('lo_so_' + x.id, { ...(M['lo_so_' + x.id] || {}), ...v, at: hj() }), arq = h('input', { type: 'file', accept: 'image/*', id: 'ft' + x.id, hidden: true, change: async e => { const a = e.target.files[0]; if (!a) return; try { const img = await window.CentralCenas.reduz(a); salva('lo_ft_' + x.id, { img, at: hj() }); } catch (er) { st('Não consegui usar essa foto. Tente outra.'); } } });
        return h('article.so1' + (x.ok ? '.ok' : ''), { style: '--g:' + [-1.200, .8, -.5, 1.100][i % 4] + 'deg' }, h('div.ft', null, f ? h('img', { src: f, alt: '' }) : cena(x.a), x.ok && h('span.carimbo', null, 'Vivido')), h('h3', null, x.t), x.p && h('p', null, h('b', null, 'Próximo passo: '), x.p), h('p.g', null, x.c ? 'Custa ' + rs(x.c * conta().c.cambio) + ' por pessoa' : 'Sem custo definido'),
          h('div.row', null, bt(x.ok ? 'Desfazer' : 'Marcar como realizado', () => { muda({ ok: !x.ok }); if (!x.ok) festa(); }, x.ok ? 'q' : '', { id: 'sr' + x.id }), bt(f ? 'Trocar foto' : 'Pôr foto', () => arq.click(), 'q', { id: 'sf' + x.id }), bt('Tirar', () => { muda({ del: true }); msg = x.id; desenha(); }, 'lk', { id: 'sx' + x.id, 'aria-label': 'Tirar ' + x.t }), arq)); })),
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

  // ---------- Lugares ----------
  function telaMapa() {
    const nomes = Object.fromEntries(D.bairros), no = D.lug.filter(x => x.lat), P = D.bairros.map(([k, n]) => { const l = no.filter(x => x.b === k); return l.length && k !== 'fora' ? [k, n, l.reduce((a, x) => a + mapa.X(x.lon), 0) / l.length, l.reduce((a, x) => a + mapa.Y(x.lat), 0) / l.length] : null; }).filter(Boolean);
    const pos = { west: [-8, 48, 'middle'], kens: [0, 42, 'middle'], bloo: [0, -46, 'middle'], city: [18, -34, 'middle'], sout: [20, 50, 'middle'], mayf: [-20, -34, 'end'], soho: [-6, -20, 'end'] };
    const g = s('svg', { viewBox: '0 0 ' + mapa.W + ' ' + mapa.H, class: 'mapa', role: 'group', 'aria-label': 'Mapa de Londres com os bairros. Toque em um para ver os lugares.' }, s('path', { d: mapa.rio, class: 'rio' }), s('text', { x: mapa.X(-.196), y: mapa.Y(51.4715), class: 'rt' }, 'Tâmisa'), no.map(x => s('circle', { cx: mapa.X(x.lon), cy: mapa.Y(x.lat), r: bairro === x.b ? 9 : 6, class: 'pt' + (foi(x) ? ' foi' : diaDe(x) ? ' tem' : '') + (bairro && bairro !== x.b ? ' ap' : '') }, s('title', {}, x.n))),
      P.map(([k, n, x, y]) => { const [dx, dy, an] = pos[k] || [0, -20, 'middle'], b = s('g', { class: 'bn' + (bairro === k ? ' on' : ''), role: 'button', tabindex: '0', 'aria-label': n, 'aria-pressed': String(bairro === k) }, s('circle', { cx: x, cy: y, r: 44, class: 'area' }), s('text', { x: x + dx, y: y + dy, 'text-anchor': an }, n.replace(' e King\'s Cross', '').replace(' e Tower Bridge', '').replace(' e Southwark', '').replace(' e Marylebone', '').replace(' e Covent Garden', ''))), f = () => { bairro = bairro === k ? '' : k; modo = 'bairro'; desenha(); }; b.addEventListener('click', f); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); return b; }));
    return [g, h('div.fil.fbai', { role: 'group', 'aria-label': 'Bairro' }, bt('Todos', () => { bairro = ''; desenha(); }, 'q', { id: 'b_', 'aria-pressed': String(!bairro) }), D.bairros.map(([k]) => bt(nomes[k], () => { bairro = k; desenha(); }, 'q', { id: 'b_' + k, 'aria-pressed': String(bairro === k) })))];
  }
  function lugares() {
    const L = D.lug.filter(x => !bairro || x.b === bairro), semDia = D.lug.filter(x => !diaDe(x)).length;
    const um = x => h('article.lu' + (foi(x) ? '.fez' : ''), { id: 'l' + x.id }, h('div', null, h('h3', null, x.n), h('p', null, x.x), h('p.g', null, (x.p ? '£' + String(x.p).replace('.', ',') + ', ' + rs(x.p * conta().c.cambio) + ' por pessoa' : /preço a confirmar/i.test(x.t) ? 'Preço a confirmar' : 'Grátis') + (x.t && !/preço a confirmar/i.test(x.t) ? '. ' + x.t : ''), x.u && [' ', h('a', { href: x.u, target: '_blank', rel: 'noopener' }, 'Ver o post')])), h('p.qd', null, h('label', { for: 's' + x.id }, 'Dia'), h('select', { id: 's' + x.id, change: e => poeLug(x, { d: e.target.value }) }, h('option', { value: '', selected: !diaDe(x) }, 'Sem dia'), dias().map(d => h('option', { value: d, selected: diaDe(x) === d }, br(d) + ', ' + sem(d))))));
    return [topo('Lugares', 'Onde vocês vão', 'Os ' + D.lug.length + ' lugares saíram do plano da viagem e dos posts que você salvou.'), h('div.fil', { role: 'group', 'aria-label': 'Como ver' }, bt('No mapa', () => { modo = 'bairro'; desenha(); }, 'q', { id: 'mB', 'aria-pressed': String(modo === 'bairro') }), bt('Dia a dia', () => { modo = 'dia'; desenha(); }, 'q', { id: 'mD', 'aria-pressed': String(modo === 'dia') })),
      modo === 'dia' ? [h('div.dias', null, dias().map(d => cartaoDia(d))), semDia > 0 && h('p', null, semDia + ' lugares ainda sem dia. ', bt('Escolher no mapa', () => { modo = 'bairro'; bairro = ''; desenha(); }, 'lk', { id: 'mS' }))]
        : [telaMapa(), h('p.leg', null, h('i.tem'), 'com dia marcado ', h('i'), 'sem dia ', h('i.foi'), 'já fomos'), D.bairros.filter(([k]) => L.some(x => x.b === k)).map(([k, n]) => h('section', null, h('h2', null, n), L.filter(x => x.b === k).map(um)))], h('p.g', null, D.fon)];
  }

  // ---------- Dinheiro ----------
  function dinheiro() {
    const { c, l, nE, nL, tot } = conta(), mx = Math.max(...l.map(x => x[1])), t = tem(), fal = Math.max(0, tot - t), lim = soma(de(), -20), ms = Math.max(1, (+lim.slice(0, 4) - +hj().slice(0, 4)) * 12 + +lim.slice(5, 7) - +hj().slice(5, 7)), poe = v => salva('lo_orc', { ...(M.lo_orc || {}), ...v, at: hj() }), G = (M.lo_gas || {}).l || [], gt = G.reduce((a, x) => a + x.v, 0), o = D.orc;
    const esc = (id, nome, op, v, f) => h('fieldset', null, h('legend', null, nome), h('div.fil', null, op.map((x, i) => bt(x, () => f(i), 'q', { id: id + i, 'aria-pressed': String(v === i) }))));
    const cp = (id, nome, v) => h('p', null, h('label', { for: id }, nome), h('input', { type: 'text', id, inputmode: 'decimal', autocomplete: 'off', value: v ? String(v).replace('.', ',') : '' }));
    return [topo('Dinheiro', rs(tot) + ' por pessoa', nDias() + ' dias, com libra a R$ ' + String(c.cambio).replace('.', ',') + '. Mude as escolhas e a conta refaz.'),
      D.orc.red && tot > o.meta && h('p.aviso', null, o.red + ' Do jeito que está, passa ' + rs(tot - o.meta) + ' dessa meta.'),
      h('div.dupla', null, h('section', null, h('h2', null, 'Suas escolhas'), esc('ho', 'Hotel', o.hotel.map(x => x[0]), c.hotel, i => poe({ hotel: i })), esc('co', 'Comida', o.comida.map(x => x[0]), c.comida, i => poe({ comida: i })), esc('ne', 'Noites em Edimburgo', ['Nenhuma', '1', '2', '3'], nE, i => poe({ noitesE: i })), h('p.g', null, nL + ' noites em Londres.'),
        h('form', { id: 'forc' }, h('div.duas', null, cp('oV', 'Voo, em reais', c.voo), cp('oC', 'Libra, em reais', c.cambio), cp('oX', 'Eventos e compras (R$)', c.extra), cp('oS', 'Dias sem salário (R$)', c.sal)), h('button', null, 'Refazer a conta')), h('p.g', null, o.obs)),
      h('section', null, h('h2', null, 'Para onde vai'), h('ul.gas', null, l.map(([n, v]) => h('li', null, h('span', null, n), h('b', null, rs(v)), h('i', { style: '--w:' + v / mx, 'aria-hidden': 'true' })))))),
      h('section.guar', null, h('h2', null, 'Quanto já guardou'), h('p.big', null, rs(t)), h('div.barra', { role: 'img', 'aria-label': Math.round(Math.min(1, t / tot) * 100) + '% guardado' }, h('i', { style: '--w:' + Math.min(1, t / tot) })), h('p', null, fal ? ['Faltam ' + rs(fal) + '. São ', h('b', null, rs(fal / ms) + ' por mês'), ' até ' + lim.slice(5, 7) + '/' + lim.slice(0, 4) + '.'] : 'Viagem paga.'), h('form.l', { id: 'fcof' }, h('input', { type: 'text', id: 'cof', inputmode: 'decimal', autocomplete: 'off', placeholder: 'Quanto guardou agora', 'aria-label': 'Quanto guardou agora, em reais' }), h('button', null, 'Guardei')), h('p.g', null, 'É o mesmo cofre da Central. É só uma conta: não movimenta dinheiro.')),
      h('section', null, h('h2', null, 'Gastos na viagem'), h('form.l.gf', { id: 'fgas' }, h('input', { type: 'text', id: 'gv', inputmode: 'decimal', autocomplete: 'off', placeholder: 'Libras', 'aria-label': 'Valor em libras' }), h('select', { id: 'gc', 'aria-label': 'Com o quê' }, ['Comida', 'Transporte', 'Passeio', 'Compras', 'Outro'].map(x => h('option', null, x))), h('button', null, 'Anotar')),
        G.length ? [h('p', null, h('b', null, '£' + gt.toFixed(2).replace('.', ',')), ' até agora, ' + rs(gt * c.cambio) + '.'), h('ul.gl', null, G.slice(-12).reverse().map(x => h('li', null, h('span', null, br(x.d) + ', ' + x.c), h('b', null, '£' + x.v.toFixed(2).replace('.', ',')), bt('Apagar', () => salva('lo_gas', { l: G.filter(y => y !== x), at: hj() }), 'lk', { 'aria-label': 'Apagar gasto de ' + x.c }))))] : h('p.g', null, 'Lá, anote cada gasto na hora. Leva cinco segundos e funciona sem internet.')), h('p.g', null, D.fon)];
  }

  // ---------- Segurança ----------
  function seguranca() {
    const hotel = (M.lo_hot || {}).t || '', n = D.mala.filter((_, i) => ok()['m' + i]).length;
    return [topo('Segurança', 'Se algo der errado, comece aqui', 'Toque no número para ligar. Depois da primeira visita, a tela abre sem internet.'),
      h('div.tels', null, D.tel.map(([v, t, x, u], i) => h('a.tel' + (i ? '' : '.sos'), { href: 'tel:' + u }, h('b', null, v), h('span', null, t), h('small', null, x)))),
      h('section', null, h('h2', null, 'Endereço do hotel'), h('form', { id: 'fhot' }, h('label', { for: 'hot' }, 'Para mostrar ao motorista ou na imigração'), h('textarea', { id: 'hot', rows: 2, maxlength: 300, value: hotel }), h('button', null, 'Salvar endereço')), h('p.g', null, 'Não escreva aqui número de passaporte, cartão ou senha.')),
      h('div.dupla', null, h('section', null, h('h2', null, 'Saúde'), h('dl', null, D.sau.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b))))), h('section', null, h('h2', null, 'Golpes e armadilhas'), h('dl', null, D.gol.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))))),
      h('section', null, h('h2', null, 'Frases para uma hora difícil'), h('ul.fra', null, D.fra.map(([e, p]) => h('li', null, h('div', null, h('b', { lang: 'en' }, e), h('span', null, p)), 'speechSynthesis' in window && bt('Ouvir', () => { const u = new SpeechSynthesisUtterance(e); u.lang = 'en-GB'; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); }, 'q', { 'aria-label': 'Ouvir: ' + e }))))),
      h('section', null, h('h2', null, 'Mala'), h('p', null, n + ' de ' + D.mala.length + ' na mala. ' + D.clima.map(x => x[0] + ': ' + x[1]).join('. ') + '.'), h('div.mala', null, D.mala.map((x, i) => h('label', null, h('input', { type: 'checkbox', id: 'pm' + i, checked: !!ok()['m' + i], change: () => marca('m' + i) }), h('span', null, x)))))];
  }

  // ---------- Montagem ----------
  const topo = (n, t, x) => h('header.topo', null, h('p', null, n), h('h1', { id: 'tit', tabindex: '-1' }, t), h('p', null, x));
  const TELA = { inicio, sonhos: telaSonhos, preparar, lugares, dinheiro, seguranca }, calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  function festa() { if (calmo()) return; const f = h('div.festa', { 'aria-hidden': 'true' }, Array.from({ length: 28 }, (_, i) => h('i', { style: '--x:' + (i * 37 % 100) + 'vw;--t:' + (i % 7) * .08 + 's;--r:' + i * 47 + 'deg;background:' + ['#f28c28', '#c22f35', '#2458b8', '#ffd08a'][i % 4] }))); document.body.append(f); setTimeout(() => f.remove(), 2600); }
  function desenha() {
    if (!D) return; const f = document.activeElement, id = f && f.id, y = scrollY, val = {}; document.querySelectorAll('#app input[type=text],#app textarea').forEach(e => { if (e.id && e.value !== e.defaultValue) val[e.id] = e.value; }); const ab = [...document.querySelectorAll('#app details[open]')].map(e => e.id);
    $('app').className = 't-' + aba; $('app').replaceChildren(...TELA[aba]().flat(9).filter(x => x != null && x !== false));
    for (const k in val) if ($(k)) $(k).value = val[k]; ab.forEach(k => { if ($(k)) $(k).open = true; });
    $('nav').replaceChildren(...AB.map(([k, n]) => h('button.l-' + k, { type: 'button', id: 'n' + k, 'aria-current': aba === k ? 'page' : null, click: () => vai(k) }, icone(k), h('span', null, n))));
    if (id && $(id)) $(id).focus({ preventScroll: true }); scrollTo(0, y);
  }
  let voltando = false;
  function vai(k) { if (!TELA[k]) return; const era = aba; const ida = AB.findIndex(x => x[0] === k) >= AB.findIndex(x => x[0] === aba); aba = k; msg = ''; try { if (!voltando && k !== era) history.pushState(null, '', '#' + k); else history.replaceState(null, '', '#' + k); } catch (e) { /* nada */ } const f = () => { desenha(); scrollTo(0, 0); }; document.documentElement.dataset.ida = ida ? '1' : '0'; if (document.startViewTransition && !calmo()) document.startViewTransition(f); else f(); }
  document.addEventListener('submit', e => {
    e.preventDefault(); const id = e.target.id, v = i => $(i).value.trim(), zera = (...l) => l.forEach(i => { $(i).value = $(i).defaultValue = ''; });
    if (id === 'login') return void entrar(e.target); if (id === 'mfa') return void codigo(e.target);
    if (id === 'fdat') { const a = v('dde'), b = v('dat'), n = a && b ? dif(a, b) : -1; if (n < 1 || n > 40) { st('Confira as datas: o último dia precisa vir depois do primeiro, em até 40 dias.'); return; } $('dtD').open = false; salva('lo_cfg', { de: a, ate: b, at: hj() }); }
    if (id === 'fso') { const t = v('soT'); if (!t) { $('soT').focus(); return; } const x = { t, p: v('soP'), c: num(v('soC')), at: hj() }; zera('soT', 'soP', 'soC'); salva('lo_so_' + Date.now(), x); }
    if (id === 'forc') { const c = conta().c, x = { voo: num(v('oV')) || c.voo, cambio: num(v('oC')) || c.cambio, extra: num(v('oX')), sal: num(v('oS')) }; ['oV', 'oC', 'oX', 'oS'].forEach(i => { $(i).defaultValue = $(i).value; }); salva('lo_orc', { ...(M.lo_orc || {}), ...x, at: hj() }); }
    if (id === 'fcof') { const x = num(v('cof')); if (!x) { $('cof').focus(); return; } zera('cof'); const c = cofre(); salva('cf_londres', { ...c, tem: (c.tem || 0) + x, l: [...(c.l || []), { d: hj(), v: x }].slice(-200), at: hj() }); if (tem() >= conta().tot) festa(); }
    if (id === 'fgas') { const x = num(v('gv')); if (!x) { $('gv').focus(); return; } const c = $('gc').value; zera('gv'); salva('lo_gas', { l: [...((M.lo_gas || {}).l || []), { d: hj(), v: x, c }].slice(-400), at: hj() }); }
    if (id === 'fhot') { const t = v('hot'); $('hot').defaultValue = $('hot').value; salva('lo_hot', { t, at: hj() }); }
  });

  // ---------- Entrada ----------
  const tela = k => { ['boot', 'login', 'mfa', 'app'].forEach(x => { $(x).hidden = x !== k; }); $('nav').hidden = k !== 'app'; };
  const copia = () => { try { return JSON.parse(localStorage.getItem(CH) || 'null'); } catch (e) { return null; } };
  const usa = c => { uid = c.uid; D = c.D; M = c.M || {}; pend = c.pend || {}; tela('app'); desenha(); };
  async function abre(sessao) {
    try { const { data: n } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (n && n.nextLevel === 'aal2' && n.currentLevel !== 'aal2') { tela('mfa'); $('cod').focus(); return; } } catch (e) { /* sem internet: segue com a cópia */ }
    const c = copia(); uid = sessao.user.id; if (c && c.uid === uid && c.D) usa(c); else { D = null; M = {}; pend = {}; }
    try { await baixa(); if (!D) { tela('login'); $('loginErr').textContent = 'Esta conta não tem acesso a esta página.'; return; } tela('app'); desenha(); st('Sincronizado.'); envia(); }
    catch (e) { if (D) st('Sem conexão. Mostrando a cópia deste aparelho.'); else { tela('boot'); $('boot').textContent = 'Não consegui carregar. Confira a internet e abra de novo.'; } }
  }
  async function entrar(f) { const b = f.querySelector('button'), er = $('loginErr'); er.textContent = ''; b.disabled = true; const { data, error } = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('se').value }); b.disabled = false; if (error || !data.session) { er.textContent = 'E-mail ou senha incorretos.'; return; } $('se').value = ''; abre(data.session); }
  async function codigo(f) {
    const b = f.querySelector('button'), er = $('mfaErr'), code = $('cod').value.replace(/\D/g, ''); er.textContent = ''; if (code.length !== 6) { er.textContent = 'Digite os 6 números do app.'; return; } b.disabled = true;
    const { data } = await sb.auth.mfa.listFactors(), fa = data && data.totp && data.totp[0], { error } = fa ? await sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code }) : { error: true }; b.disabled = false;
    if (error) { er.textContent = 'Código inválido ou vencido. Tente o próximo.'; return; } $('cod').value = ''; const { data: q } = await sb.auth.getSession(); if (q.session) abre(q.session);
  }
  const h0 = location.hash.slice(1); if (TELA[h0]) aba = h0;
  addEventListener('popstate', () => { const k = location.hash.slice(1) || 'inicio'; if (D && k !== aba) { voltando = true; vai(k); voltando = false; } });
  let ult = Date.now(); document.addEventListener('visibilitychange', async () => { if (document.visibilityState !== 'visible' || !D || Date.now() - ult < 15000) return; ult = Date.now(); try { await envia(); await baixa(); desenha(); st('Sincronizado.'); } catch (e) { st('Sem conexão. Mostrando a cópia deste aparelho.'); } });
  addEventListener('online', envia);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/londres/sw.js', { scope: '/londres/' }).catch(() => { /* sem o modo offline, o resto funciona */ });
  // Sem internet, a sessão pode não renovar: vale a cópia que já está neste aparelho
  const semRede = () => { const c = !navigator.onLine && copia(); if (c && c.D) { usa(c); st('Sem conexão. Mostrando a cópia deste aparelho.'); } else tela('login'); };
  sb.auth.getSession().then(({ data }) => { if (data && data.session) abre(data.session); else semRede(); }, semRede);
})();
