// Contas de Meu progresso, com dados inventados. node tests/progresso.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const P = createRequire(import.meta.url)('../assets/js/central-progresso.js');
const h = '2027-03-10', S = (...l) => new Set(l);
// Dia ativo sem detalhe conta 1; dia vazio fica em zero; a escala nunca exagera um dia só
assert.deepEqual(P.alturas(['a', 'b', 'c'], [{ d: 'a' }, { d: 'a' }], S('a', 'b')), [.5, .25, 0]);
const l = [{ d: '2027-03-08', h: 2, ok: true }, { d: '2027-03-09', h: 1 }, { d: h, h: 1 }, { d: '2027-03-12', h: 3, fora: true }, { d: '2027-03-13', h: 4, ok: true }];
assert.deepEqual(P.horas(l, h), { tot: 11, feito: 6, passou: 4, frente: 1, pedia: 3 });
// Os riscos sempre fecham o total e nenhuma parte que existe some
for (const [v, n] of [[[0.5, 0, 22.9], 80], [[1, 1, 1], 44], [[0, 0, 5], 44], [[0.1, 0.1, 30], 44]]) { const r = P.reparte(v, n); assert.equal(r.reduce((a, b) => a + b), n); v.forEach((x, i) => assert.equal(x > 0, r[i] > 0)); }
assert.match(P.frase(h, S(h, '2027-03-09', '2027-03-07')), /São 2 dias seguidos/);
assert.match(P.frase(h, S(h, '2027-03-05')), /voltou depois de 4 dias/);
assert.equal(P.frase(h, S(h)), 'Hoje já conta.');
assert.match(P.frase(h, S('2027-03-09')), /^Ontem contou/);
assert.match(P.frase(h, S('2027-03-01', '2027-03-04')), /^Nada marcado desde 4 de mar/);
assert.match(P.frase(h, S()), /primeira coisa/);
assert.equal(P.soma('2027-02-28', 1), '2027-03-01');
console.log('progresso ok');
