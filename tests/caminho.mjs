// Conta do caminho: paradas em ordem, previsão só com 3 feitas, e atraso avisado.
import assert from 'node:assert'; import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../assets/js/central-caminho.js'), br = d => d.slice(8) + '/' + d.slice(5, 7);
const g = { n: 'Obj', mt: 'Meta até dezembro de 2027', q: ['a', 'b', 'c', 'd'], prazo: [['2027-01-23', 'Prova'], ['2027-01-11', 'Início']] }, T = (d, ok, em) => ({ id: d, d, ok, em }), h = '2026-12-27';
assert.deepEqual(C.paradas(g, h).map(x => x.d), ['2027-01-11', '2027-01-23', '2027-03-31', '2027-06-30', '2027-09-30', '2027-12-31']);
assert.equal(C.paradas(g, '2027-12-31').length, 1);
let c = C.conta(g, [T('2026-12-26', true, '2026-12-26'), T('2026-12-29'), T('2027-01-05'), T('2027-02-01')], h);
assert.deepEqual([c.fez, c.tot, c.falta, c.st, c.plano, c.chega], [1, 3, 2, 'semdado', '2027-01-05', null]);
const feitas = ['2026-12-21', '2026-12-24', '2026-12-26'].map(d => T(d, true, d));
c = C.conta(g, [...feitas, T('2026-12-29'), T('2027-01-05')], h); assert.equal(c.st, 'ok'); assert.equal(c.chega, '2027-01-01');
c = C.conta(g, [...feitas, ...Array.from({ length: 12 }, () => T('2027-01-05'))], h); assert.equal(c.st, 'tarde'); assert.match(C.frase(c, br), /chegaria 13 dias depois.*6 atividades por semana/);
assert.equal(C.conta(g, feitas, h).st, 'pronto'); assert.match(C.frase(C.conta(g, [], h), br), /ainda não tem atividade/); assert.equal(C.leva(g, '2027-01-12', h).t, 'Prova'); assert.equal(C.leva(null, h, h), null);
console.log('Caminho: tudo certo.');
