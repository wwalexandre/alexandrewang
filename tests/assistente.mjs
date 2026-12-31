// Testa o assistente privado sem internet e sem gastar: banco e IA são simulados.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const f = createRequire(import.meta.url)('../api/assistente.js');
const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(Date.now()), gid = 'ia_' + hoje.slice(0, 7);
let docs, ia, pedidos, custo;
const base = () => ({
  conteudo: { dias: [{ d: hoje, n: 'x', t: [['Treinar SQL', 'sql'], ['Consulta com o cardiologista', ''], ['Escrever 5 consultas SQL', '']] }], metas: [{ id: 'a', n: 'Meta A', m: 'provas', de: 0, ate: 3, por: 'MOTIVO SECRETO', q: ['Passo do trimestre'] }], cartoes: [['c1', 'fazendo', 'A', 'Cartão um']], livres: [], marcos: [], melhorar: [['Título', 'EVIDENCIA SECRETA', 'Dica']], futuro: [['Dinheiro', 'PATRIMONIO SECRETO']] },
  agenda_copia: { em: hoje, ev: [{ d: hoje, f: hoje, h: '09:00', a: '10:00', t: 'Exame de sangue' }, { d: hoje, f: hoje, h: '11:00', a: '12:00', t: 'Reunião' }] }
});
globalThis.fetch = async (u, o = {}) => {
  u = String(u); pedidos.push({ u, o });
  const r = (s, b) => ({ ok: s < 400, status: s, json: async () => b, text: async () => JSON.stringify(b) });
  if (u.includes('openrouter')) return r(ia.status || 200, ia.body || { choices: [{ message: { content: ia.t } }], usage: custo });
  if (o.method === 'POST') { const b = JSON.parse(o.body); docs[b.id] = b.dados; return r(201, {}); }
  return r(200, Object.entries(docs).map(([id, dados]) => ({ id, dados })));
};
const pede = async (body, cab = { authorization: 'Bearer aa.bb.cc' }, metodo = 'POST') => {
  pedidos = []; const s = { h: {} }; const res = { setHeader: (k, v) => { s.h[k] = v; }, status: n => { s.n = n; return res; }, json: b => { s.b = b; return s; } };
  await f({ method: metodo, headers: cab, body }, res); return s;
};
const chamouIA = () => pedidos.filter(p => p.u.includes('openrouter'));
console.error = () => {};
process.env.OPENROUTER_API_KEY_CENTRAL = 'chave-de-teste'; docs = base(); custo = { cost: 0 }; ia = { t: 'Comece pelo SQL \u2014 agora.\nACAO: Fazer 5 consultas' };

let s = await pede({ pergunta: 'O que faço agora' }, {}); assert.equal(s.n, 401); assert.equal(pedidos.length, 0);
s = await pede({ pergunta: 'oi oi' }, undefined, 'GET'); assert.equal(s.n, 405);
docs = {}; s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.n, 403); assert.equal(chamouIA().length, 0);
docs = base(); s = await pede({ pergunta: 'x' }); assert.equal(s.n, 400);
s = await pede({ pergunta: 'y'.repeat(5), lixo: 'z' }, { authorization: 'Bearer aa.bb.cc', 'content-length': '999999' }); assert.equal(s.n, 413);
s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.n, 200);
assert.equal(s.b.acao, 'Fazer 5 consultas'); assert.ok(!/ACAO|\u2014/.test(s.b.resposta)); assert.equal(s.b.modo, 'rapido'); assert.equal(docs[gid].usd, 0); assert.equal(docs[gid].n, 1); assert.equal(s.h['Cache-Control'], 'no-store');
const p = JSON.parse(chamouIA()[0].o.body), tudo = JSON.stringify(p);
assert.deepEqual([p.provider.zdr, p.provider.data_collection], [true, 'deny']); assert.deepEqual(p.provider.max_price, { prompt: 0, completion: 0 }); assert.ok(p.models.every(x => x.endsWith(':free')));
for (const x of ['SECRETO', 'SECRETA', 'cardiologista', 'Exame de sangue', 'chave-de-teste']) assert.ok(!tudo.includes(x), 'vazou ' + x);
assert.ok(tudo.includes('Compromisso pessoal') && tudo.includes('Treinar SQL') && tudo.includes('5 consultas SQL') && tudo.includes('Reunião'));
for (const x of ['carta', 'codigo', 'agenda,', 'id.eq.agenda']) assert.ok(!pedidos[0].u.includes(x), 'leu ' + x);
s = await pede({ pergunta: 'Devo aceitar outro projeto?' }); assert.equal(s.b.modo, 'fundo');
s = await pede({ pergunta: 'Devo aceitar outro projeto?', modo: 'rapido' }); assert.equal(s.b.modo, 'rapido');
s = await pede({ pergunta: 'O que faço agora', modo: 'constructor' }); assert.equal(s.b.modo, 'rapido');
docs.ia_config = { rapido: ['pago/modelo-1', 'ruim modelo', 'gratis/x:free'] }; await pede({ pergunta: 'O que faço agora' }); assert.deepEqual(JSON.parse(chamouIA()[0].o.body).models, ['gratis/x:free']);
custo = { cost: 0.06 }; await pede({ pergunta: 'O que faço agora' }); s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.b.erro, 'teto'); assert.equal(chamouIA().length, 0); custo = undefined;
docs[gid] = { usd: 5, n: 1, dia: hoje }; s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.b.erro, 'teto'); assert.equal(chamouIA().length, 0);
docs[gid] = { usd: 0, n: 45, dia: hoje }; s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.b.erro, 'dia'); assert.equal(chamouIA().length, 0);
docs = base(); ia = { status: 402, body: { error: { code: 402 } } }; s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.b.erro, 'credito');
docs = base(); ia = { status: 429, body: { error: { code: 429, message: 'Rate limit exceeded: free-models-per-day', metadata: { headers: { 'X-RateLimit-Reset': String(Date.now() + 36e5) } } } } }; s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.b.erro, 'cota'); assert.ok(s.b.volta > Date.now());
docs = base(); ia = { status: 429, body: { error: { code: 429 } } }; s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.b.erro, 'cheio');
{ const velho = globalThis.fetch, foi = []; process.env.CLOUDFLARE_ACCOUNT_ID = 'a'.repeat(32); process.env.CLOUDFLARE_AI_TOKEN = 't'.repeat(40); let bom = true;
  globalThis.fetch = (u, o) => { if (!String(u).includes('api.cloudflare.com')) return velho(u, o); foi.push(JSON.parse(o.body)); return Promise.resolve(new Response(JSON.stringify(bom ? { choices: [{ message: { content: 'Comece pela tarefa mais curta.' } }] } : {}), { status: bom ? 200 : 500 })); };
  docs = base(); s = await pede({ pergunta: 'O que faço agora' }); assert.match(s.b.resposta, /tarefa mais curta/); assert.equal(foi.length, 1); assert.match(foi[0].messages[0].content, /DADOS:/);
  bom = false; docs = base(); s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.b.erro, 'cheio'); globalThis.fetch = velho; delete process.env.CLOUDFLARE_ACCOUNT_ID; delete process.env.CLOUDFLARE_AI_TOKEN; }
// Atividade mudada, tirada e criada por ele, e o passo a passo, chegam ao assistente
docs = base(); ia = { t: 'ok' }; docs.conteudo.guias = [['Treinar SQL', { pq: 'PORQUE DO GUIA', ps: ['PASSO UM'], fim: 'FIM DO GUIA' }]]; docs['ed_' + hoje + '_2'] = { del: true }; docs.tn_1 = { t: 'Atividade nova', d: hoje };
await pede({ pergunta: 'O que faço agora' }); { const x = chamouIA()[0].o.body; for (const y of ['PORQUE DO GUIA', 'PASSO UM', 'FIM DO GUIA', 'Atividade nova']) assert.ok(x.includes(y), y); assert.ok(!x.includes('5 consultas SQL')); }
delete process.env.OPENROUTER_API_KEY_CENTRAL; process.env.OPENROUTER_API_KEY = 'chave-do-bot'; s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.n, 200); delete process.env.OPENROUTER_API_KEY; s = await pede({ pergunta: 'O que faço agora' }); assert.equal(s.b.erro, 'desligado'); assert.equal(chamouIA().length, 0);
console.log('Assistente: tudo certo.');
