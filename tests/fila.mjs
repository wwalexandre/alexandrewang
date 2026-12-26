// Contas da Fila e dos botões de assunto. Rodar: node tests/fila.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert';
const r = createRequire(import.meta.url), F = r('../assets/js/central-fila.js'), A = r('../assets/js/central-assuntos.js');
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), ts = (a, m, d) => new Date(a, m - 1, d, 12).getTime();
const M = { ['tn_' + ts(2027, 1, 5)]: { t: 'x', at: '2027-01-05' }, ['tn_' + ts(2027, 1, 6)]: { t: 'y', virou: true, at: '2027-01-06' }, ['c_n' + ts(2027, 1, 5)]: { t: 'z', col: 'ideias', at: '2027-01-05' }, '2027-01-05_0': { ok: true, at: '2027-01-05' }, '2027-01-04_1': { ok: false, skip: true, at: '2027-01-06' }, '2027-01-05_t': { ok: true, at: '2027-01-05' }, c_c1: { col: 'ideias', del: true, virou: true, at: '2027-01-06' }, c_c2: { col: 'ideias', del: true, at: '2027-01-06' } };
assert.deepEqual(F.balanco(M, '2027-01-04', '2027-01-10', iso), { e: 2, f: 1, x: 2, saldo: -1 }, 'o que virou versão menor não conta como entrada nem como descarte');
const D = { assuntos: [{ id: 'a', n: 'A', re: 'sql' }, { id: 'b', n: 'B', ks: ['k'] }, { id: 'c', n: 'C', re: '(' }] };
assert.deepEqual(A.ids(D, { t: 'Aula de SQL', k: 'k' }), ['a', 'b']); assert.deepEqual(A.ids(D, { t: 'Aula de SQL', as: ['b'] }), ['b'], 'a escolha dele vale mais que a palavra');
assert.ok(A.passa(D, new Set(), { t: 'nada' })); assert.ok(!A.passa(D, new Set(['a']), { t: 'nada' })); assert.ok(A.passa(D, new Set(['_ag']), { t: 'nada', c: 'fixo' }));
console.log('Fila e assuntos: tudo certo.');
