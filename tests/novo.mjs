// Confere as regras da tela Atualizações: o que é novo, o que atrasou e o que está ao vivo.
import { createRequire } from 'node:module'; import assert from 'node:assert';
const N = createRequire(import.meta.url)('../assets/js/central-novo.js');
const M = { agenda_copia: { em: '2027-03-01' }, atlas: { em: '2027-02-20' }, novidades: { f: [{ k: 'agenda', n: 'A', lim: 2 }, { k: 'agenda2', n: 'B', em: '2027-02-01', parada: 1 }, { k: 'linkedin', n: 'L', em: '2027-02-20', lim: 10 }, { k: 'x', n: 'X' }, { k: 'atlas', n: 'T', lim: 5 }], l: [{ em: '2027-03-01T08:00', s: 'plano', t: 'um' }, { em: '2027-03-02T08:00', s: 'site', t: 'dois' }, { em: 'errado', t: 'tres' }, { em: '2027-03-01T09:00', t: '' }] } };
const st = (d, v) => N.fontes(M, d, v).map(x => x.st).join();
assert.equal(st('2027-03-02'), 'ok,parada,ok,nunca,atras');
assert.equal(st('2027-03-04'), 'atras,parada,atras,nunca,atras');
assert.equal(st('2027-03-04', { n: 1 }), 'ok,parada,atras,nunca,atras');
assert.equal(st('2027-03-04', { n: 2 }), 'ok,ok,atras,nunca,atras');
assert.deepEqual(N.lista(M).map(x => x.t), ['dois', 'um']);
assert.equal(N.novas(M).length, 2); assert.equal(N.novas({ ...M, nv_visto: { em: '2027-03-01T08:00' } }).length, 1); assert.equal(N.novas({}).length, 0);
assert.equal(N.quando('2027-03-02T08:00', '2027-03-02'), 'hoje, 08:00'); assert.equal(N.quando('2027-02-28', '2027-03-01'), 'ontem'); assert.equal(N.quando('2026-12-31T23:59', '2027-01-02'), '31/12, 23:59');
console.log('ok: atualizações');
