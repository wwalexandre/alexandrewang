// O ciclo: acha o problema, muda uma coisa, espera 7 dias, fica se melhorou e volta se não.
import assert from 'node:assert'; import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../assets/js/central-ciclo.js');
const R = (faz, tot, rap = 0, ent = 0, dias = 7) => ({ faz, tot, tela: {}, rap: { hoje: rap }, ent: { hoje: ent }, dias: Object.fromEntries(Array.from({ length: dias }, (_, i) => [i, 1])) });
const U = o => ({ hoje: '2027-01-10', primeiro: '2026-12-24', semana: R(300, 9000), mudancas: [], ajuste: { atlas: true }, metas: [], meta: 'bd', feitas: 0, venceram: 0, feitasEm: () => 0, resumo: () => R(300, 9000), ...o });
let g = C.roda(U()); assert.equal(g.ajuste.foco, 1); assert.equal(g.ajuste.atlas, true); assert.equal(g['me_2027-01-10'].regra, 'foco'); assert.equal(g['me_2027-01-10'].g, 'bd');
assert.equal(C.roda(U({ semana: R(300, 9000, 0, 0, 2) })), null, 'com 2 dias não muda nada');
const at = { id: 'me_2027-01-10', ...g['me_2027-01-10'] }, aj = g.ajuste, seg = (antes, depois) => (de => (de < '2027-01-10' ? R(...antes) : R(...depois)));
assert.equal(C.roda(U({ hoje: '2027-01-16', mudancas: [at], ajuste: aj })), null, 'antes de 7 dias não decide');
g = C.roda(U({ hoje: '2027-01-17', mudancas: [at], ajuste: aj, resumo: seg([600, 9000], [4200, 9000]) })); assert.equal(g[at.id].res, 'ficou'); assert.equal(g.ajuste, undefined);
g = C.roda(U({ hoje: '2027-01-17', mudancas: [at], ajuste: aj, resumo: seg([4200, 9000], [2100, 9000]) })); assert.equal(g[at.id].res, 'voltou'); assert.deepEqual(g.ajuste, { atlas: true }, 'só tira o que ela ligou');
assert.equal(C.roda(U({ hoje: '2027-01-17', mudancas: [at], ajuste: aj, resumo: seg([600, 900], [0, 0, 0, 0, 1]) })), null, 'uso baixo espera');
assert.equal(C.roda(U({ hoje: '2027-01-24', mudancas: [at], ajuste: aj, resumo: seg([600, 900], [0, 0, 0, 0, 1]) }))[at.id].res, 'voltou');
const velha = { id: 'me_2026-12-24', t: 'x', por: 'y', ini: '2026-12-24', med: 'faz' }; assert.equal(C.roda(U({ hoje: '2026-12-31', mudancas: [velha] }))[velha.id].res, 'neutro');
const fim = { ...at, res: 'voltou', fim: '2027-01-17' }; assert.equal(C.roda(U({ hoje: '2027-01-17', mudancas: [fim] })), null, 'espera um dia'); g = C.roda(U({ hoje: '2027-01-18', mudancas: [fim], semana: R(300, 9000, 30, 60) })); assert.equal(g['me_2027-01-18'].regra, 'barra', 'não repete a regra');
const b = { id: 'z', ini: '2027-01-10', med: 'rap', t: '', ch: 'barra' }; assert.equal(C.veredito(b, U({ hoje: '2027-01-17', resumo: seg([1, 1, 30, 60], [1, 1, 10, 60]) })).res, 'ficou', 'menos é melhor');
console.log('Ciclo: tudo certo.');
