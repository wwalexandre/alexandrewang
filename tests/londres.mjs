// Contas do dia e do voto em Londres, com lugares inventados. node tests/londres.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const R = createRequire(import.meta.url), D = R('../assets/js/londres-dia.js'), V = R('../assets/js/londres-voto.js');
const p = (id, x, h, o = {}) => ({ id, n: id, x, h, ...o }), min = (a, b) => Math.abs(a.x - b.x), det = x => ({ per: x.per, ar: x.ar }), ids = l => l.map(y => y.id).join('');
const ord = (l, preso = () => false) => D.ordena(l, { min, det, preso });
// Dentro do período, põe na ordem que anda menos
let l = [p('a', 0, 'm'), p('b', 30, 'm'), p('c', 10, 'm')], r = ord(l);
assert.equal(ids(r.l), 'acb'); assert.equal(r.ganho, 20); assert.equal(r.depois, 30);
// Sem "per", ninguém muda de período; com "per", pode, e o ritmo do dia continua o mesmo
l = [p('a', 0, 'm'), p('b', 50, 'm'), p('c', 5, 't'), p('d', 55, 't')]; assert.deepEqual([ord(l).antes, ord(l).depois, ord(l).l.map(x => x.h).join('')], [145, 105, 'mmtt']);
r = ord(l.map(x => ({ ...x, per: 'mt' }))); assert.equal(r.depois, 55); assert.deepEqual(r.l.map(x => x.h), ['m', 'm', 't', 't']);
// Reserva não troca de período, visitado não sai do lugar, e ganho pequeno não vale a mudança
r = ord([p('a', 0, 'm', { per: 'mt' }), p('b', 50, 'm', { per: 'mt', r: 1 }), p('c', 5, 't', { per: 'mt' }), p('d', 55, 't', { per: 'mt' })]); assert.ok(['m'].includes(r.l.find(x => x.id === 'b').h));
assert.equal(ids(ord([p('a', 0, 'm'), p('b', 30, 'm'), p('c', 10, 'm')], x => x.id === 'b').l), 'abc');
assert.equal(ord([p('a', 0, 'm'), p('b', 6, 'm'), p('c', 4, 'm')]).ganho, 0);
// Previsão: só conta chuva com chance e volume
assert.equal(D.chove({ p: 90, mm: .2 }), false); assert.equal(D.chove({ p: 60, mm: 2 }), true); assert.equal(D.chove(undefined), false);
const hr = [...Array(24)].map((_, i) => '2030-01-01T' + String(i).padStart(2, '0') + ':00'), q = R('../api/tempo.js').resume({ daily: { time: ['2030-01-01'], temperature_2m_max: [20.6], temperature_2m_min: [11] }, hourly: { time: hr, precipitation: hr.map((_, i) => i === 14 ? 3 : 0), precipitation_probability: hr.map((_, i) => i === 14 ? 80 : 5) } });
assert.deepEqual(q['2030-01-01'], { max: 21, min: 11, m: { p: 5, mm: 0 }, t: { p: 80, mm: 3 }, n: { p: 5, mm: 0 } });
// Troca: parque na chuva por museu de dia seco. Nunca reservado, visitado, fechado, nem para outro dia de chuva
const base = { 1: [p('parque', 0, 't', { ar: 1, per: 'mt' })], 2: [p('museu', 2, 't', { ar: 0, per: 'mt' })] };
const A = (o = {}) => ({ dias: ['1', '2'], noDia: d => base[d], semDia: () => [], min, det, foi: () => false, fechado: () => false, hoje: '1', tempo: d => d === '1' ? { p: 80, mm: 3 } : { p: 0, mm: 0 }, ...o });
assert.deepEqual(D.trocas('1', A()).map(t => [t.x.id, t.y.id, t.d2]), [['parque', 'museu', '2']]);
assert.equal(D.trocas('2', A()).length, 0);
for (const o of [{ foi: x => x.id === 'museu' }, { fechado: (x, d) => x.id === 'museu' && d === '1' }, { tempo: () => ({ p: 80, mm: 3 }) }, { hoje: '3' }]) assert.equal((D.trocas('1', A(o))[0] || {}).y || null, null);
assert.deepEqual(D.trocas('1', A({ noDia: d => d === '1' ? base[1] : [], semDia: () => [p('galeria', 1, 't', { ar: 0 })] })).map(t => [t.y.id, t.d2]), [['galeria', '']]);
assert.deepEqual(D.trocas('1', A({ det: x => ({ ...det(x), fx: x.id === 'parque' ? 1 : 0 }) })).map(t => [t.y, t.reserva]), [[null, true]]);
assert.deepEqual([D.arLivre({ n: 'Museu X' }, () => ({})), D.arLivre({ n: 'Mirante Y' }, () => ({})), D.arLivre({ n: 'Casa Z' }, () => ({}))], [0, 1, -1]);
// Voto: só aparece onde os dois votaram
const g = V.junta(['a', 'b', 'c', 'd', 'e'].map(id => ({ id })), { a: 'quero', b: 'quero', c: 'nao', d: 'quero' }, [{ nome: 'Ana', f: { a: 'quero', b: 'nao', c: 'nao', e: 'quero' } }]);
assert.deepEqual([g.todos, g.div, g.nenhum].map(x => x.map(y => y.x.id).join('')), ['a', 'b', 'c']);
assert.equal(V.frase(g.div[0].l), 'Você quer, Ana não.');
assert.equal(V.frase([{ nome: 'Você', v: 'nao' }, { nome: 'Ana', v: 'quero' }]), 'Ana quer, você não.');
// Arrastar pouco não é voto, e cada área tem a sua transição
const M = R('../assets/js/londres-movimento.js');
assert.deepEqual([0, 40, -95, 96, -96].map(M.voto), ['', '', '', 'quero', 'nao']); assert.equal(M.giro(9999), 9);
const T = ['roteiro', 'lugares', 'dicas', 'eventos', 'planejar'].map(k => M.TROCA[k][0]); assert.equal(new Set(T).size, 5);
console.log('Londres: tudo certo.');
