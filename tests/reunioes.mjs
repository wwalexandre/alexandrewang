// node tests/reunioes.mjs : contas de /reunioes, a função api/reuniao.js e o servidor api/mcp.js, sem rede.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const req = createRequire(import.meta.url), T = req('../assets/js/reunioes-texto.js'), R = req('../api/reuniao.js'), MCP = req('../api/mcp.js');
let n = 0; const t = async (nome, f) => { try { await f(); n++; } catch (e) { console.log('FALHA', nome, '\n ', e.message); process.exitCode = 1; } };
const ID = '11111111-1111-4111-8111-111111111111', JWT = 'Bearer aaa.bbb.ccc', K = 'k'.repeat(43);
const chama = async (f, op) => { const r = { h: {}, setHeader(k, v) { this.h[k] = v; }, status(s) { this.s = s; return this; }, json(j) { this.j = j; return this; }, end() { return this; } }; await f({ method: 'POST', headers: {}, ...op }, r); return r; };
const saiu = []; let texto = '';
Object.assign(process.env, { GEMINI_API_KEY: 'g', OPENROUTER_API_KEY: 'o', DEEPGRAM_API_KEY: 'd' }); delete process.env.OPENROUTER_API_KEY_CENTRAL;
globalThis.fetch = async (u, o = {}) => {
  u = String(u); saiu.push({ u, b: o.body }); const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  if (u.includes('/rpc/mcp_reunioes')) { const b = JSON.parse(o.body); return J(b.p_chave !== K ? { erro: 'chave' } : b.p_acao === 'oi' ? { ok: true } : { recebi: b.p_args }); }
  if (u.includes('.supabase.co')) return o.headers.Authorization === JWT ? J([{ inicio: '2026-12-27T15:00:00Z', notas: '', nomes: {}, falas: [{ n: 1, p: '0', t: 1, d: 2, x: 'Uma conversa comprida o bastante para virar resumo.' }] }]) : J({}, 401);
  if (u.includes('/audio/transcriptions')) return J({ text: 'Um dois tres. Um dois tres.' });
  if (u.includes('/v1beta/files/')) return J({ state: 'ACTIVE' });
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
await t('api: estado não mostra chave', async () => assert.deepEqual((await P({ acao: 'estado' })).j, { google: true, deepgram: true, reserva: true }));
await t('api: áudio só de endereço do Google', async () => assert.equal((await P({ acao: 'transcrever', id: ID, uri: 'https://generativelanguage.googleapis.com.mal.example/v1beta/files/abcd', mime: 'audio/webm' })).s, 400));
// Fila de serviços: cada um tem a sua vez, e a troca de um para o outro nunca custa dinheiro
const URI = 'https://generativelanguage.googleapis.com/v1beta/files/abcd';
await t('fila: os três modelos do Google, e nenhum fora da lista', async () => {
  const usou = []; for (const via of [0, 1, 2]) { saiu.length = 0; assert.equal((await P({ acao: 'transcrever', id: ID, uri: URI, mime: 'audio/webm', via })).s, 200); usou.push(/models\/([^:]+)/.exec(saiu.find(x => x.u.includes(':generateContent')).u)[1]); }
  assert.equal(new Set(usou).size, 3); assert.equal((await P({ acao: 'transcrever', id: ID, uri: URI, mime: 'audio/webm', via: 3 })).s, 400);
});
const CRUA = (corpo, h = {}, q = {}) => chama(R, { headers: { authorization: JWT, 'content-type': 'application/octet-stream', ...h }, query: { acao: 'reserva', id: ID, mime: 'audio/webm', dur: '20', ...q }, body: corpo });
await t('reserva: só modelo gratuito do OpenRouter, com sessão e tamanho certo', async () => {
  saiu.length = 0; const r = await CRUA(Buffer.alloc(900)); assert.equal(r.s, 200); assert.deepEqual(r.j.falas.map(f => f.t), [0, 9.6]); const p = JSON.parse(saiu.find(x => x.u.includes('/audio/transcriptions')).b); assert.match(p.model, /:free$/);
  assert.equal((await CRUA(Buffer.alloc(900), { authorization: 'Bearer x.y.z' })).s, 401); assert.equal((await CRUA(Buffer.alloc(900), { 'content-length': '5000000' })).s, 413); assert.equal((await CRUA(Buffer.alloc(900), {}, { mime: 'text/html' })).s, 400); assert.equal((await CRUA('x'.repeat(900))).s, 400);
});
texto = JSON.stringify({ resumo: 'Resumo.' });
await t('resumo reserva: só modelos gratuitos e preço máximo zero', async () => {
  saiu.length = 0; assert.equal((await P({ acao: 'resumir', id: ID, via: 'livre', vocab: ['Plannera'] })).s, 200); assert.ok(!saiu.some(x => x.u.includes('googleapis')));
  const p = JSON.parse(saiu.find(x => x.u.includes('openrouter')).b); assert.ok(p.models.every(m => m.endsWith(':free'))); assert.deepEqual(p.provider.max_price, { prompt: 0, completion: 0 }); assert.ok(p.messages[0].content.includes('Plannera'));
});
await t('segunda escuta: número, nome e troca sem semelhança não passam', () => {
  const V = ['Plannera', 'S&OP'], o = [['aqui da Planera', 'Planera', 'Plannera', true], ['acabou pressionando contas', 'pressionando', 'prestando', true], ['falta do pano de compra', 'do pano', 'do plano', true],
    ['meta de 40', 'de 40', 'de 14', false], ['Olha, Marcos, isso', 'Marcos', 'Marco', false], ['a Zeta pediu', 'a Zeta', 'a Beta', false], ['na Alfa foi', 'Alfa', 'Alba', false], ['o shelf life curto', 'shelf life', 'shelf-life', false], ['no sop de hoje', 'sop', 'S&OP', true], ['a chegada do navio', 'navio', 'na semana', false]];
  for (const [l, de, para, certo] of o) assert.equal(R.podeTrocar(l, de, para, V), certo, de + ' > ' + para);
});
await t('segunda escuta: a resposta do modelo passa pelas travas', async () => {
  texto = JSON.stringify([{ linha: 0, de: 'comprida', para: 'cumprida' }, { linha: 0, de: 'não existe', para: 'x' }, { linha: 9, de: 'Uma', para: 'Duma' }, { linha: 0, de: 'bastante', para: '20 reais' }]);
  assert.deepEqual((await P({ acao: 'revisar', id: ID, uri: URI, mime: 'audio/webm', parte: 1 })).j.trocas, [{ i: 0, de: 'comprida', para: 'cumprida' }]);
});
await t('correção aplica na parte certa e desfaz', () => { const l = [{ n: 1, p: '0', t: 0, x: 'a casa' }, { n: 2, p: '0', t: 9, x: 'a casa' }], d = T.troca(l, 2, [{ i: 0, de: 'casa', para: 'caixa' }]); assert.equal(d[0].x, 'a casa'); assert.equal(d[1].x, 'a caixa'); assert.deepEqual(T.desfaz(d, 1, 0), l); });
await t('hora depois do fim do áudio é corrigida', () => { const l = T.ajusta([{ t: 0, d: 5 }, { t: 200, d: 5 }], 100); assert.ok(l[1].t < 100 && l[1].t > 95); const c = [{ t: 9, d: 1 }]; assert.equal(T.ajusta(c, 100), c); });
await t('texto corrido vira falas, com quem falou', () => assert.deepEqual(R.falasTexto('[00:03] Pessoa 1: Oi.\n[00:05] Tudo bem?\nlixo\n[01:00:02] Pessoa 2: Sim.').map(f => f.p + f.t + f.x), ['13Oi.', '15Tudo bem?', '23602Sim.']));

const X = (method, params, id = 1, k = K) => chama(MCP, { headers: { authorization: 'Bearer ' + k }, body: { jsonrpc: '2.0', ...(id === null ? {} : { id }), method, params } });
await t('mcp: sem chave e chave errada', async () => { assert.equal((await chama(MCP, { body: {} })).s, 401); assert.equal((await X('tools/list', {}, 1, 'x'.repeat(43))).s, 401); assert.equal((await chama(MCP, { method: 'GET' })).s, 405); });
await t('mcp: só leitura', async () => { const l = (await X('tools/list')).j.result.tools; assert.equal(l.length, 3); assert.ok(l.every(f => f.annotations.readOnlyHint && !('acao' in f))); });
await t('mcp: argumento desconhecido não passa', async () => assert.deepEqual(JSON.parse((await X('tools/call', { name: 'buscar_reunioes', arguments: { texto: 'a b', p_chave: 'z', limite: 3 } })).j.result.content[0].text).recebi, { texto: 'a b', limite: '3' }));
await t('mcp: aviso sem resposta e método desconhecido', async () => { assert.equal((await X('notifications/initialized', {}, null)).s, 202); assert.equal((await X('apagar')).j.error.code, -32601); });
console.log(n + ' verificações certas em Reuniões.');
