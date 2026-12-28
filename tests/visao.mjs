// Contas de Metas e Dinheiro, com números inventados. node tests/visao.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const V = createRequire(import.meta.url)('../assets/js/central-visao.js');
const g = { de: 0, ate: 3 };
assert.deepEqual([0, 121, 243, 364].map(i => V.devia(g, i)), [0, 1, 2, 3]);
// A prova marcada para 23/01 passa a contar nesse dia, e nunca pede mais do que a meta
const p = { de: 0, ate: 3, prazo: [['2027-01-18', 'Curso'], ['2027-01-23', 'Prova A']] };
assert.deepEqual([21, 22, 364].map(i => V.devia(p, i)), [0, 1, 3]);
assert.equal(V.parte(g, 5), 1);
const f = V.fluxo([{ t: 'e', v: 5000 }, { t: 's', v: 1000 }, { t: 's', v: 2000 }, { t: 's', v: 0 }], [{ v: 500 }, { v: 0 }]);
assert.deepEqual([f.te, f.ts, f.tg, f.livre, f.sai.map(x => x.v), f.guarda.length], [5000, 3000, 500, 1500, [2000, 1000], 1]);
assert.equal(V.fluxo([{ t: 'e', v: 100 }, { t: 's', v: 300 }], []).livre, -200);
assert.equal(V.cresce(100, 10, 0, 12), 220);
assert.ok(Math.abs(V.cresce(1000, 0, 10, 12) - 1100) < 0.01);
console.log('visao ok');
