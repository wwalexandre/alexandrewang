// A conta dos cofres, com números inventados. node tests/cofres.mjs
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../assets/js/central-cofres.js');
assert.equal(C.num('1.500,50'), 1500.5); assert.equal(C.num('14.642'), 14642); assert.equal(C.num('R$ 300'), 300); assert.equal(C.num('12.5'), 12.5); assert.equal(C.num(''), 0); assert.equal(C.num('abc'), 0);
assert.equal(C.meses('2026-12-26', '2027-06-28'), 6); assert.equal(C.meses('2026-12-26', '2026-12-28'), 1); assert.equal(C.meses('2027-03-01', '2027-01-28'), 1);
assert.equal(C.conta({ alvo: 6000, tem: 0, ate: '2027-06-28' }, '2026-12-26').mes, 1000);
assert.equal(C.conta({ alvo: 6000, tem: 7000, ate: '2027-06-28' }, '2026-12-26').mes, 0); assert.equal(C.conta({ alvo: 6000 }, '2026-12-26').mes, 0); assert.equal(C.conta({}, '2026-12-26').p, 0);
const D = { cofres: [{ id: 'a', n: 'Viagem', alvo: 600, ate: '2027-06-28' }] };
assert.equal(C.lista(D, {}).length, 1); assert.equal(C.lista(D, { cf_a: { tem: 100 } })[0].alvo, 600); assert.equal(C.lista(D, { cf_a: { del: true } }).length, 0); assert.equal(C.lista(D, { cf_1: { n: 'Outro', alvo: 100 } }).length, 2);
console.log('cofres ok');
