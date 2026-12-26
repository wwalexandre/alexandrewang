// Fila: o que atrasou, o que não tem data e o balanço da semana. Lógica de planejamento de produção aplicada à rotina.
// Arquivo público e sem dado pessoal.
(function (raiz) {
  'use strict';
  // Quanto entrou e quanto saiu entre duas datas. Entrada: o que ele criou. Saída: feito ou descartado.
  function balanco(M, a, b, iso) {
    const dentro = d => d >= a && d <= b; let e = 0, f = 0, x = 0;
    for (const [k, v] of Object.entries(M)) { if (!v) continue; const m = /^(?:tn_|c_n)(\d{12,})$/.exec(k); if (m && !v.virou && dentro(iso(new Date(+m[1])))) e++;
      if (!v.at || !dentro(v.at)) continue; if (/^(\d{4}-\d\d-\d\d|x)_\d+$/.test(k)) { if (v.ok) f++; else if (v.skip) x++; } else if (/^c_/.test(k)) { if (v.del && !v.virou) x++; else if (v.col === 'feito') f++; } }
    return { e, f, x, saldo: e - f - x };
  }
  const idade = (id, v, hoje, o) => { const m = /(\d{12,})$/.exec(id), d = m ? o.iso(new Date(+m[1])) : v.at; return d ? Math.max(0, Math.round((o.dt(hoje) - o.dt(d)) / 864e5)) : null; };
  let volta = null;
  function tela(o, T, passa) {
    const { h, bt, M, hoje, soma, br, dura, iso, salva, desenha, det } = o, R = raiz.CentralRola, TETO = R ? R.TETO : 150;
    const faz = (txt, l) => { volta = { txt, l: l.map(([k]) => [k, M[k]]) }; o.poe(l); };
    const min10 = t => 'Primeiros 10 minutos: ' + t.replace(/\s*\([^)]*\)\s*$/, '') + ' (10 min)';
    // Carga dos próximos 7 dias contra o tempo que existe
    let cab = 0, car = 0; for (let i = 0; i < 7; i++) { const d = soma(hoje, i); if (!o.parado(d)) cab += Math.min(TETO, o.livre(d)); } o.todas().forEach(x => { if (!x.livre && !o.fora(x.id) && x.d >= hoje && x.d <= soma(hoje, 6)) car += x.min || 30; });
    const pc = cab ? car / cab : 0, s0 = soma(hoje, -((o.dt(hoje).getDay() + 6) % 7)), B = balanco(M, s0, hoje, iso), A = balanco(M, soma(s0, -7), soma(s0, -1), iso);
    const mv = x => (M[o.chave(x)] || {}).mv || 0, atr = T.filter(x => !x.livre && !o.fora(x.id) && x.d < hoje), adi = T.filter(x => !x.livre && !o.fora(x.id) && x.d >= hoje && mv(x) >= 2);
    const cs = o.cartoes().filter(c => ['semana', 'ideias', 'espera'].includes(c.col) && passa({ t: c.t + ' ' + (c.a || '') })), sem = cs.filter(c => c.col !== 'espera').sort((a, b) => (a.col === b.col ? (idade(b.id, b, hoje, o) || 0) - (idade(a.id, a, hoje, o) || 0) : a.col === 'semana' ? -1 : 1)), esp = cs.filter(c => c.col === 'espera');
    const nova = (t, d) => ['tn_' + (Date.now() + Math.floor(Math.random() * 99)), { t, d, g: '', at: hoje, virou: true }];
    const dia = (id, f) => { const i = h('input', { type: 'date', id, min: hoje, max: '2027-12-31', 'aria-label': 'Dar uma data' }); i.addEventListener('change', () => { if (/^\d{4}-\d\d-\d\d$/.test(i.value) && i.value >= hoje) f(i.value); }); return h('label.fld', null, 'Dar uma data ', i); };
    const saiCartao = c => ['c_' + c.id.replace(/^c_/, ''), { t: c.t, a: c.a || '', col: c.col, del: true, virou: true, at: hoje }];
    const opcA = x => h('div.row', null, bt('Já fiz', () => faz('Marcada como feita.', [[x.id, { ok: true, at: hoje }]]), '', { id: 'fa1' + x.id }), bt('Só 10 minutos hoje', () => faz('Virou uma versão de 10 minutos para hoje.', [[x.id, { ok: false, skip: true, at: hoje }], nova(min10(x.t), hoje)]), 'q', { id: 'fa2' + x.id }), dia('fa3' + x.id, d => faz('Foi para ' + br(d) + '.', [[o.chave(x), { ...M[o.chave(x)], d, mv: 0, at: hoje }]])), bt('Desistir', () => faz('Tirada da fila.', [[x.id, { ok: false, skip: true, at: hoje }]]), 'lk', { id: 'fa4' + x.id }));
    const opcC = c => h('div.row', null, bt('Só 10 minutos hoje', () => faz('Virou uma versão de 10 minutos para hoje.', [saiCartao(c), nova(min10(c.t), hoje)]), '', { id: 'fc1' + c.id }), dia('fc2' + c.id, d => faz('Entrou no plano em ' + br(d) + '.', [saiCartao(c), nova(c.t, d)])), c.col !== 'espera' && bt('Passar para alguém', () => faz('Foi para Esperando.', [[c.id, { t: c.t, a: c.a || '', col: 'espera', at: hoje }]]), 'q', { id: 'fc3' + c.id }), bt('Desistir', () => faz('Tirada da fila.', [[c.id, { t: c.t, a: c.a || '', col: c.col, del: true, at: hoje }]]), 'lk', { id: 'fc4' + c.id }));
    const li = (id, t, sub, op, abre) => h('li', null, h('div', null, h('b', null, t), sub && h('small', null, sub)), abre ? op() : det('fi' + id, 'Decidir', op()));
    const haC = c => { const n = idade(c.id, c, hoje, o); return [c.a, n == null ? '' : n === 0 ? 'entrou hoje' : 'há ' + n + (n === 1 ? ' dia' : ' dias')].filter(Boolean).join(', '); };
    const cresce = B.saldo > 0 && A.saldo > 0;
    return h('div.fila', null, h('section.fcap', null, h('h2', null, car ? (pc > 1 ? 'Não cabe: tire ' + dura(Math.round((car - cab) / 5) * 5) : pc > .8 ? 'Semana no limite' : 'Ainda cabe ' + dura(Math.round((cab - car) / 5) * 5)) : 'Semana sem carga'), h('div.fbar' + (pc > 1 ? '.cheia' : ''), { role: 'img', 'aria-label': Math.round(pc * 100) + '% do tempo dos próximos 7 dias ocupado' }, h('i', { style: '--w:' + Math.min(1, pc) })), h('p.g', null, dura(car) + ' no plano para ' + dura(Math.round(cab / 5) * 5) + ' de tempo nos próximos 7 dias. O limite é ' + dura(TETO) + ' por dia.')),
      h('section.fbal', null, h('div', null, h('b', null, String(B.e)), h('span', null, 'entraram')), h('div', null, h('b', null, String(B.f)), h('span', null, 'feitas')), h('div', null, h('b', null, String(B.x)), h('span', null, 'descartadas')), h('p', null, h('b', null, B.saldo > 0 ? 'A fila cresceu ' + B.saldo + ' nesta semana.' : B.saldo < 0 ? 'A fila diminuiu ' + -B.saldo + ' nesta semana.' : 'A fila ficou igual nesta semana.'), cresce ? ' É a segunda semana seguida. Escolha uma para descartar hoje.' : ' Descartar conta como decisão.')),
      volta && h('p.fvolta', { role: 'status' }, volta.txt + ' ', bt('Desfazer', () => { const l = volta.l; volta = null; o.poe(l.map(([k, v]) => [k, v !== undefined ? v : k.startsWith('tn_') ? { del: true, at: hoje } : { ok: false, at: hoje }])); }, 'lk', { id: 'fvolta' })),
      h('section', null, h('h2', null, 'Atrasadas'), h('p.g', null, 'Uma vez por dia, a Central passa cada uma para um dia com tempo. Adiada três vezes, ela para e espera a sua decisão.'), atr.length + adi.length ? h('ul', null, atr.map((x, i) => li(x.id, x.tt, 'Era de ' + br(x.d) + (x.min ? ', ' + dura(x.min) : ''), () => opcA(x), !i)), adi.map((x, i) => li(x.id, x.tt, 'Adiada ' + mv(x) + ' vezes, agora em ' + br(x.d), () => opcA(x), !atr.length && !i))) : h('p', null, 'Nada atrasado.')),
      h('section', null, h('h2', null, 'Sem data'), h('p.g', null, 'Aceito, mas ainda fora do plano. Só entra quando sobra tempo.'), sem.length ? [h('ul', null, sem.slice(0, 5).map((c, i) => li(c.id, c.t, haC(c), () => opcC(c), !i))), sem.length > 5 && det('fimais', 'Ver as outras ' + (sem.length - 5), h('ul', null, sem.slice(5).map(c => li(c.id, c.t, haC(c), () => opcC(c)))))] : h('p', null, 'Nenhum pedido solto.')),
      esp.length > 0 && h('section', null, h('h2', null, 'Esperando outra pessoa'), h('ul', null, esp.map(c => li(c.id, c.t, haC(c), () => opcC(c))))));
  }
  const C = { balanco, tela };
  if (typeof module === 'object' && module.exports) module.exports = C; else raiz.CentralFila = C;
})(typeof window === 'undefined' ? globalThis : window);
