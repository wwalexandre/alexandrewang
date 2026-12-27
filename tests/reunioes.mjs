// node tests/reunioes.mjs : contas de /reunioes, a função api/reuniao.js e o servidor api/mcp.js, sem rede.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const req = createRequire(import.meta.url), T = req('../assets/js/reunioes-texto.js'), R = req('../api/reuniao.js'), MCP = req('../api/mcp.js');
let n = 0; const t = async (nome, f) => { try { await f(); n++; } catch (e) { console.log('FALHA', nome, '\n ', e.message); process.exitCode = 1; } };
const ID = '11111111-1111-4111-8111-111111111111', JWT = 'Bearer aaa.bbb.ccc', K = 'k'.repeat(43);
const chama = async (f, op) => { const r = { h: {}, setHeader(k, v) { this.h[k] = v; }, status(s) { this.s = s; return this; }, json(j) { this.j = j; return this; }, end() { return this; } }; await f({ method: 'POST', headers: {}, ...op }, r); return r; };
const saiu = []; let tipo = 'pessoal', texto = '';
Object.assign(process.env, { GEMINI_API_KEY: 'g', OPENROUTER_API_KEY: 'o', DEEPGRAM_API_KEY: 'd' }); delete process.env.OPENROUTER_API_KEY_CENTRAL;
globalThis.fetch = async (u, o = {}) => {
  u = String(u); saiu.push({ u, b: o.body }); const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  if (u.includes('/rpc/mcp_reunioes')) { const b = JSON.parse(o.body); return J(b.p_chave !== K ? { erro: 'chave' } : b.p_acao === 'oi' ? { ok: true } : { recebi: b.p_args }); }
  if (u.includes('.supabase.co')) return o.headers.Authorization === JWT ? J([{ tipo, inicio: '2026-12-27T15:00:00Z', notas: '', nomes: {}, falas: [{ n: 1, p: '0', t: 1, d: 2, x: 'Uma conversa comprida o bastante para virar resumo.' }] }]) : J({}, 401);
  if (u.includes('openrouter')) return J({ choices: [{ message: { content: texto } }] }); if (u.includes('deepgram')) return J({ access_token: 'curto' });
  return J({ candidates: [{ content: { parts: [{ text: texto }] } }], name: 'tk' });
};
const m = { titulo: 'Teste', inicio: '2026-12-27T15:00:00Z', duracao_s: 60, nomes: { '1-0': 'Ana', '2-1': 'Ana' }, falas: [{ n: 1, p: '0', t: 0, d: 5, x: 'Oi.' }, { n: 1, p: '1', t: 6, d: 4, x: 'Olá.' }, { n: 2, p: '1', t: 780, d: 5, x: 'Voltei.' }] };

await t('relógio', () => assert.deepEqual([0, 65, 3661].map(T.relogio), ['0:00', '1:05', '1:01:01']));
await t('mesma pessoa em duas partes vira uma faixa', () => { const f = T.faixas(m); assert.equal(f.l.length, 2); assert.equal(f.l[0].quem, 'Ana'); });
await t('sem nome, diz a parte em vez de fingir', () => assert.equal(T.rotulos({ falas: m.falas })['2-1'], 'Pessoa 1, parte 2'));
await t('refazer uma parte não duplica', () => assert.equal(T.encaixa(T.encaixa([], 2, 780, [{ p: '0', t: 1, d: 1, x: 'a' }]), 2, 780, [{ p: '0', t: 1, d: 1, x: 'b' }]).map(f => f.t + f.x).join(), '781b'));
await t('agenda: em curso ou em 15 min', () => { const ev = [{ t: 'A', d: '2026-12-27', f: '2026-12-27', h: '10:00', a: '11:00' }]; assert.equal(T.agora(ev, '2026-12-27', '09:50').t, 'A'); assert.equal(T.agora(ev, '2026-12-27', '09:30'), null); });
await t('link da agenda usa o dia do prazo', () => assert.match(T.agenda({ o: 'X', ate: '2026-12-31' }, m), /dates=20261231%2F20270101/));
await t('resumo: só o formato certo entra', () => { const r = R.confere('```json\n' + JSON.stringify({ resumo: 'Ok <1-0> \u2014 fim', acoes: [{ o: 'Fazer', ate: 'sexta' }, { quem: 'x' }], nomes: { '<1-0>': 'Ana', '9-9': 'Zé', '1-1': 'Pessoa 2' } }) + '\n```', m); assert.deepEqual(r.nomes, { '1-0': 'Ana' }); assert.equal(r.resumo.acoes.length, 1); assert.equal(r.resumo.acoes[0].ate, ''); assert.ok(!/\u2014|<1-0>/.test(r.resumo.resumo)); });
await t('resumo: campos com acento entram', () => { const r = R.confere(JSON.stringify({ título: 'Até já', resumo: 'Ok', decisões: ['Sim'], ações: [{ o: 'Fazer', até: '2026-12-31' }], nomes: { '1-0': 'Zé' } }), m); assert.equal(r.resumo.titulo, 'Até já'); assert.equal(r.resumo.decisoes[0], 'Sim'); assert.equal(r.resumo.acoes[0].ate, '2026-12-31'); assert.equal(r.nomes['1-0'], 'Zé'); });
await t('texto sem acento é percebido', () => { assert.equal(R.acentuado('A reuniao comecou com a apresentacao. '.repeat(12)), false); assert.equal(R.acentuado('A reunião começou com a apresentação. '.repeat(12)), true); });

const P = (b, h = { authorization: JWT }) => chama(R, { headers: h, body: b });
await t('api: GET, sem sessão e sessão falsa', async () => { assert.equal((await chama(R, { method: 'GET' })).s, 405); assert.equal((await P({}, {})).s, 401); assert.equal((await P({ acao: 'resumir', id: ID }, { authorization: 'Bearer x.y.z' })).s, 401); });
await t('api: estado não mostra chave', async () => assert.deepEqual((await P({ acao: 'estado' })).j, { pessoal: true, reservada: true }));
await t('api: áudio só de endereço do Google', async () => assert.equal((await P({ acao: 'transcrever', id: ID, uri: 'https://generativelanguage.googleapis.com.mal.example/v1beta/files/abcd', mime: 'audio/webm' })).s, 400));
tipo = 'reservada'; texto = JSON.stringify({ resumo: 'Resumo.' });
await t('reservada nunca chega ao Google', async () => {
  saiu.length = 0; for (const acao of ['subir', 'transcrever', 'vivo']) assert.equal((await P({ acao, id: ID, mime: 'audio/webm', tamanho: 9000, uri: 'https://generativelanguage.googleapis.com/v1beta/files/abcd' })).s, 403);
  assert.equal((await P({ acao: 'resumir', id: ID })).s, 200); await P({ acao: 'perguntar', id: ID, pergunta: 'O que ficou?' }); assert.equal((await P({ acao: 'reservado', id: ID })).j.token, 'curto');
  assert.ok(!saiu.some(x => x.u.includes('googleapis'))); const p = JSON.parse(saiu.find(x => x.u.includes('openrouter')).b).provider; assert.equal(p.zdr, true); assert.equal(p.data_collection, 'deny'); assert.deepEqual(p.max_price, { prompt: 0, completion: 0 });
});
tipo = 'pessoal';
await t('pessoal não pega token do Deepgram', async () => assert.equal((await P({ acao: 'reservado', id: ID })).s, 400));

const X = (method, params, id = 1, k = K) => chama(MCP, { headers: { authorization: 'Bearer ' + k }, body: { jsonrpc: '2.0', ...(id === null ? {} : { id }), method, params } });
await t('mcp: sem chave e chave errada', async () => { assert.equal((await chama(MCP, { body: {} })).s, 401); assert.equal((await X('tools/list', {}, 1, 'x'.repeat(43))).s, 401); assert.equal((await chama(MCP, { method: 'GET' })).s, 405); });
await t('mcp: só leitura', async () => { const l = (await X('tools/list')).j.result.tools; assert.equal(l.length, 3); assert.ok(l.every(f => f.annotations.readOnlyHint && !('acao' in f))); });
await t('mcp: argumento desconhecido não passa', async () => assert.deepEqual(JSON.parse((await X('tools/call', { name: 'buscar_reunioes', arguments: { texto: 'a b', p_chave: 'z', limite: 3 } })).j.result.content[0].text).recebi, { texto: 'a b', limite: '3' }));
await t('mcp: aviso sem resposta e método desconhecido', async () => { assert.equal((await X('notifications/initialized', {}, null)).s, 202); assert.equal((await X('apagar')).j.error.code, -32601); });
console.log(n + ' verificações certas em Reuniões.');
