// Sem internet: junção de mudanças feitas em dois aparelhos, fila e lista de telas guardadas. Rodar: node tests/semrede.mjs
import assert from 'node:assert';
import { readFileSync as le, existsSync } from 'node:fs';
import vm from 'node:vm';
vm.runInThisContext(le('assets/js/semrede.js', 'utf8'));
const { junta: j, fila, manda } = globalThis.SemRede;
// Marcações em lugares diferentes: as duas ficam
assert.deepEqual(j({ f: { a: 1 } }, { f: { a: 1, b: 1 } }, { f: { a: 1, c: 1 } }, true), { f: { a: 1, b: 1, c: 1 } });
// Desmarcar em um aparelho não ressuscita
assert.deepEqual(j({ f: { a: 1, b: 1 } }, { f: { b: 1 } }, { f: { a: 1, b: 1, c: 1 } }, true), { f: { b: 1, c: 1 } });
// Mesmo campo nos dois: vale o último
assert.equal(j({ t: 'x' }, { t: 'meu' }, { t: 'dele' }, true).t, 'meu'); assert.equal(j({ t: 'x' }, { t: 'meu' }, { t: 'dele' }, false).t, 'dele');
// Só um lado mudou
assert.deepEqual(j({ a: 1 }, { a: 1 }, { a: 2 }, true), { a: 2 }); assert.deepEqual(j({ a: 1 }, { a: 3 }, { a: 1 }, false), { a: 3 });
// Listas: soma o que entrou, tira o que saiu, e a ordem das chaves não conta
assert.equal(j([{ t: 'a', o: 1 }], [{ t: 'a', o: 1 }, { t: 'b' }], [{ o: 1, t: 'a' }, { t: 'c' }], true).length, 3);
assert.deepEqual(j(['a'], ['a', 'b'], ['a', 'c', 'd'], true), ['a', 'c', 'd', 'b']); assert.deepEqual(j(['a', 'b'], ['b'], ['a', 'b', 'c'], true), ['b', 'c']);
assert.deepEqual(j([{ t: 1, ok: false }, { t: 2, ok: false }], [{ t: 1, ok: true }, { t: 2, ok: false }], [{ t: 1, ok: false }, { t: 2, ok: true }], true), [{ t: 1, ok: true }, { t: 2, ok: true }], 'passos marcados em aparelhos diferentes');
// Contadores do dia somam
assert.deepEqual(j({ n: 2, t: { x: [2, 1] } }, { n: 5, t: { x: [5, 3] } }, { n: 4, t: { x: [4, 1] } }, true, true), { n: 7, t: { x: [7, 3] } });

// Banco de mentira
const banco = {}; let cai = false;
const sb = { from: () => ({ select: () => ({ in: async (_, ids) => (cai ? { error: new Error('rede') } : { data: ids.filter(i => banco[i]).map(i => ({ id: i, ...JSON.parse(JSON.stringify(banco[i])) })) }) }), upsert: async l => { if (cai) return { error: new Error('rede') }; l.forEach(x => { banco[x.id] = { dados: JSON.parse(JSON.stringify(x.dados)), atualizado_em: x.atualizado_em }; }); return {}; } }) };
const p = { uid: 'u', M: {}, pend: {} }, F = fila({ sb, le: () => p });
const poe = (id, v) => { p.M[id] = v; p.pend[id] = Date.now() + Math.random(); };
banco.a = { dados: { f: { x: 1 } }, atualizado_em: new Date(0).toISOString() };
p.M = F.recebe({ a: { f: { x: 1 } } }, Date.now());
cai = true; poe('a', { f: { x: 1, cel: 1 } }); poe('novo', { t: 'n' });
await assert.rejects(F.envia()); assert.equal(F.n(), 2, 'sem internet, nada se perde');
// A página fecha e abre de novo sem internet
const c = JSON.parse(JSON.stringify({ M: p.M, pend: p.pend, base: F.base() })); const F2 = fila({ sb, le: () => p }); p.M = c.M; p.pend = c.pend; F2.abre(c);
// Enquanto isso, o computador marcou outra coisa no mesmo lugar
banco.a = { dados: { f: { x: 1, pc: 1 } }, atualizado_em: new Date().toISOString() };
// Uma leitura no meio do caminho não pode virar a base do que ainda não subiu
cai = false; p.M = F2.recebe({ a: { f: { x: 1, pc: 1 } } }, Date.now());
assert.deepEqual(p.M.a, { f: { x: 1, cel: 1 } });
const r = await F2.envia(); assert.deepEqual(r, { n: 2, mudou: true });
assert.deepEqual(banco.a.dados, { f: { x: 1, pc: 1, cel: 1 } }, 'as duas marcações ficam'); assert.deepEqual(p.M.a, banco.a.dados); assert.deepEqual(banco.novo.dados, { t: 'n' }); assert.equal(F2.n(), 0);
// Leitura pedida antes do envio não desfaz o que acabou de subir
poe('a', { f: { x: 1, pc: 1, cel: 1, z: 1 } }); const t0 = Date.now() - 5; await F2.envia(); p.M = F2.recebe({ a: { f: { x: 1 } } }, t0); assert.equal(p.M.a.f.z, 1);
assert.equal(typeof manda, 'function');

// Tudo o que cada página usa está na lista guardada, e nada da lista falta no disco
for (const [pasta, pags] of [['central', ['index.html', 'tv.html']], ['dados', ['index.html']], ['ingles', ['index.html']], ['londres', ['index.html']], ['treinos', ['index.html']]]) {
  let l = null; vm.runInNewContext(le(pasta + '/sw.js', 'utf8'), { importScripts() {}, self: { guardaTelas: (_, x) => { l = x; } } });
  const usa = pags.flatMap(x => [...le(pasta + '/' + x, 'utf8').matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css|png|webmanifest))"/g)].map(m => m[1]));
  for (const u of usa) if (!/analytics|_vercel/.test(u)) assert.ok(l.includes(u), pasta + '/sw.js não guarda ' + u);
  for (const u of l) assert.ok(existsSync(u.slice(1)), pasta + '/sw.js pede um arquivo que não existe: ' + u);
}
console.log('Sem internet: tudo certo.');
