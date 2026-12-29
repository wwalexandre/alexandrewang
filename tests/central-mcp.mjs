// Conexão de leitura da Central: sem chave não entra, chave errada não entra, e só existe a ferramenta de ler.
import { createRequire } from 'node:module';
import assert from 'node:assert';
const api = createRequire(import.meta.url)('../api/central-mcp.js');
const BOA = 'a'.repeat(43);
globalThis.fetch = async (u, o) => ({ ok: true, json: async () => (JSON.parse(o.body).p_chave === BOA ? { dia: '2026-01-01', folga: null, tarefas: [{ tarefa: 'x', feita: false }] } : { erro: 'chave' }) });
async function chama(metodo, corpo, chave) {
  const r = { code: 0, h: {}, b: null, setHeader(k, v) { this.h[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.b = b; return this; }, end() { return this; } };
  await api({ method: metodo, body: corpo, headers: chave ? { authorization: 'Bearer ' + chave } : {} }, r); return r;
}
const p = (method, params) => ({ jsonrpc: '2.0', id: 1, method, params });
assert.equal((await chama('GET')).code, 405);
assert.equal((await chama('POST', p('tools/list'))).code, 401);
assert.equal((await chama('POST', p('tools/list'), 'b'.repeat(43))).code, 401);
assert.equal((await chama('POST', p('tools/call', { name: 'tarefas_de_hoje' }), 'b'.repeat(43))).code, 401);
assert.equal((await chama('POST', p('initialize', {}), BOA)).b.result.serverInfo.name, 'central');
assert.deepEqual((await chama('POST', p('tools/list'), BOA)).b.result.tools.map(t => t.name), ['tarefas_de_hoje']);
assert.match((await chama('POST', p('tools/call', { name: 'tarefas_de_hoje' }), BOA)).b.result.content[0].text, /"tarefa":"x"/);
assert.equal((await chama('POST', p('tools/call', { name: 'apagar' }), BOA)).b.error.code, -32602);
console.log('Conexão da Central: tudo certo.');
