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
  u = String(u); if (u.endsWith('/api/v1/models')) return new Response('{}', { status: 503 }); saiu.push({ u, b: o.body }); const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  if (u.includes('/rpc/mcp_reunioes')) { const b = JSON.parse(o.body); return J(b.p_chave !== K ? { erro: 'chave' } : b.p_acao === 'oi' ? { ok: true } : { recebi: b.p_args }); }
  if (u.includes('/rpc/is_admin')) return o.headers.Authorization === JWT ? J(true) : J({}, 401);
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
await t('api: estado não mostra chave', async () => assert.deepEqual((await P({ acao: 'estado' })).j, { google: true, deepgram: true, assembly: false, reserva: true }));
await t('api: Google fora do ar, o preparo sai pela reserva', async () => {
  const antes = globalThis.fetch, por = []; texto = JSON.stringify({ foco: 'Clareza sobre estoque.', perguntas: [{ p: 'Como você reduz o estoque?', k: 1, dica: 'Diga o número.' }], historias: [], perguntar: ['Qual é a prioridade?'], ideias: [], faltam: [] });
  globalThis.fetch = (u, o) => { por.push(String(u)); return String(u).includes(':generateContent') ? Promise.resolve(new Response('{}', { status: 503 })) : antes(u, o); };
  try { const r = await P({ acao: 'preparar', vaga: { empresa: 'X', cargo: 'Y', idioma: 'pt', texto: '' }, cartas: [{ k: 1, p: 'Como você reduz o estoque?', x: 'Resposta.' }] }); assert.equal(r.s, 200); assert.equal(r.j.perguntas[0].k, 1); assert.equal(por.filter(u => u.includes(':generateContent')).length, 4); assert.ok(!por.some(u => u.includes('gemma-4-26b'))); /* a reserva rápida responde antes do Gemma */ assert.equal(por.filter(u => u.includes('openrouter.ai/api/v1/chat')).length, 1); } finally { globalThis.fetch = antes; }
});
await t('api: modelo da reserva fora do ar, vai para o próximo', async () => {
  const antes = globalThis.fetch, foi = []; texto = JSON.stringify({ foco: 'Clareza.', perguntas: [{ p: 'Como você reduz o estoque?', k: 1, dica: 'Diga o número.' }], historias: [], perguntar: ['Qual é a prioridade?'], ideias: [], faltam: [] });
  globalThis.fetch = (u, o) => { if (!String(u).includes('openrouter')) return antes(u, o); foi.push(...JSON.parse(o.body).models); return foi.length < 3 ? Promise.resolve(new Response(JSON.stringify({ error: { code: 404, message: 'Provider returned error' } }), { status: 404 })) : antes(u, o); };
  try { const r = await P({ acao: 'preparar', via: 'livre', vaga: { empresa: 'X', cargo: 'Y', idioma: 'pt', texto: '' }, cartas: [{ k: 1, p: 'Como você reduz o estoque?', x: 'Resposta.' }] }); assert.equal(r.s, 200); assert.equal(foi.length, 3); assert.equal(new Set(foi).size, 3); assert.ok(foi.every(m => m.endsWith(':free'))); } finally { globalThis.fetch = antes; }
});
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

// Entrevista: cartões inventados, só para o teste
const EN = req('../assets/js/reunioes-entrevista.js');
await t('entrevista: acha a pergunta e ignora vício de fala', () => {
  for (const x of ['A gente fechou o mês bem, né?', 'Eu fiz o painel, tá bom?', 'We shipped it on time, right?', 'Obrigado pelo seu tempo hoje.']) assert.equal(EN.pergunta(x), '', x);
  for (const x of ['Me conta de um projeto que deu errado.', 'So, how do you handle pressure at work?', 'Queria entender como você organiza a semana', 'Tell me about a time you failed.']) assert.ok(EN.pergunta(x), x);
  assert.equal(EN.pergunta('How do you deal with old stock? legal E qual é a sua pretensão salarial?').includes('stock'), false);
});
const CART = [{ k: 1, p: 'Qual é a sua pretensão salarial?', q: 'What are your salary expectations?', v: 'remuneração; último salário', ap: 'Falo a faixa.', pt: ['a', 'b', 'c'], ae: 'I give a range.', en: ['a', 'b', 'c'] }, { k: 2, p: 'Como lidar com estoque obsoleto?', q: 'How do you deal with obsolete inventory?', v: '', ap: 'Eu meço por motivo.', pt: ['a', 'b', 'c'], ae: 'I measure it by reason.', en: ['a', 'b', 'c'] }, { k: 3, p: 'Conte um erro que você cometeu.', q: 'Tell me about a mistake.', v: '', ap: 'Errei e corrigi.', pt: ['a', 'b', 'c'], ae: 'I fixed it.', en: ['a', 'b', 'c'] }];
await t('entrevista: cartão certo nos dois idiomas, e nada quando não há', () => { const ix = EN.indice(CART), m = q => { const x = EN.acha(ix, q, 1)[0]; return x && x.nota >= 0.5 ? x.c.k : 0; }; assert.deepEqual(['E hoje qual seria a sua pretensão salarial?', 'How do you deal with obsolete inventory?', 'Me fala de um erro que você cometeu', 'Você mora em qual bairro?'].map(m), [1, 2, 3, 0]); assert.deepEqual(EN.acha(EN.indice([]), 'oi tudo', 3), []); });
await t('entrevista: idioma e pergunta repetida', () => { assert.equal(EN.idioma('How do you deal with it?'), 'en'); assert.equal(EN.idioma('Como você lida com isso?'), 'pt'); assert.ok(EN.mesma('Qual é a sua pretensão', 'Qual é a sua pretensão salarial?')); assert.ok(!EN.mesma('How do you deal with obsolete inventory?', 'E qual é a sua pretensão salarial?')); });
await t('entrevista: conta o jeito de falar e descobre quem é o candidato', () => {
  const longa = 'então eu fiz o projeto com o time né e a gente reduziu o prazo de 10 para 4 dias '.repeat(5), f = [{ q: 'R', t: 0, d: 3, x: 'Me conta de um projeto seu?' }, { q: 'C', t: 3, d: 60, x: longa }, { q: 'R', t: 63, d: 1, x: 'Uhum.' }, { q: 'C', t: 64, d: 40, x: longa }, { q: 'R', t: 104, d: 6, x: 'Perfeito, e como você organiza a sua semana de trabalho com o time?' }, { q: 'C', t: 110, d: 20, x: longa }];
  const m = EN.mede(f, x => x.q === 'C'); assert.equal(m.respostas, 2); assert.equal(m.longas, 1); assert.equal(m.numero, 2); assert.equal(m.gente, 15); assert.equal(EN.candidato(f, x => x.q), 'C'); assert.equal(EN.mede([], () => true), null);
});
const LC = [{ k: 1, p: 'Qual a sua pretensão?', x: 'Entre 5 e 6 mil.' }, { k: 2, p: 'Conte um erro.' }], PA = { acao: 'ajudar', id: ID, cartas: LC, trecho: 'E qual é a sua pretensão salarial?', idioma: 'pt' };
await t('arquivo na hora: nome que só existe no arquivo não puxa história antiga', () => {
  const F = ['A cobertura do Norvex gel é 18 dias', 'O desvio do Zentro veio de um pedido grande', 'A reunião fecha dia 8'], M = [{ p: 'Como evitar rupturas?', q: 'How do you avoid stockouts?', v: '', ap: 'Meço cobertura.', pt: ['Vejo o desvio.'], ae: '', en: [] }];
  assert.equal(EN.soDoArquivo('Por que a cobertura do Norvex está tão baixa?', F, M), true); assert.equal(EN.soDoArquivo('Como você mede cobertura?', F, M), false);
  assert.deepEqual(EN.doAssunto(F, ['Norvex', 'Zentro'], 'O desvio foi no SKU 4021.'), [F[2]]); assert.equal(EN.doAssunto(F, ['Norvex', 'Zentro'], 'E o Zentro?').length, 2);
});
await t('nome que ninguém citou cai, e o arquivo entrega tudo sobre o nome citado', () => {
  const f = 'O desvio foi no centro de Extrema, disse a Marina.';
  assert.equal(EN.nomeNovo('Podemos usar o estoque de Barueri.', f), true); assert.equal(EN.nomeNovo('Podemos olhar Extrema com a Marina. Qual o prazo?', f), false); assert.equal(EN.nomeNovo('Qual o MAPE do SKU em Extrema?', f), false); assert.equal(EN.nomeNovo('What happens in January if we wait?', f), false);
  const F = ['O estoque do Norvex é 310000', 'O Zentro vende bem', 'O Norvex atrasou 12 dias na importação']; assert.deepEqual(EN.fatosDe('Por que o Norvex caiu?', F, [], ['O Zentro vende bem']), [F[0], F[2], F[1]]);
});
await t('conceitos: toda conta de exemplo fecha, e a pergunta acha o conceito certo', () => {
  const K = req('../assets/js/reunioes-conceitos.js'); for (const x of K.L) for (const e of x.x) assert.equal(K.confere(e).erradas, 0, e);
  assert.equal(K.confere('10 × 5 = 60').erradas, 1); for (const [q, id] of [['Como é que é calculado o MAP?', 'mape'], ['How do you calculate safety stock?', 'seguranca'], ['Qual a diferença entre MAPE e WMAPE?', 'mape+wmape']]) assert.equal(K.acha(q).id, id, q);
  assert.equal(K.acha('Como você calcula o MAPE?').so, true); for (const q of ['Como definir a cobertura para um item importado?', 'Como calcular o MAPE se vendi 100 e previ 80?']) assert.equal(K.acha(q).so, false, q);
  for (const q of ['me mostra o mapa do site', 'Conte sua experiência com MRP']) assert.equal(K.acha(q), null, q);
});
await t('ajudar: contraponto não inventa número nem experiência', async () => {
  const C = { ...PA, pedido: 'contra', trecho: 'A gente decidiu dobrar o estoque do canal para não faltar produto no verão.' };
  texto = JSON.stringify({ abre: 'Antes de dobrar, eu olharia a cobertura de cada cliente.', l: ['O excesso pode vencer no canal.', 'Reduzi 37% assim em outra empresa.', 'Qual cobertura cada cliente tem hoje?'] }); let r = await P(C); assert.equal(r.s, 200); assert.equal(r.j.l.length, 2); assert.equal(r.j.k, undefined);
  texto = JSON.stringify({ abre: 'Eu já fiz isso e deu errado.', l: ['Um risco.'] }); assert.equal((await P(C)).s, 502); assert.equal((await P({ ...C, trecho: 'Oi.' })).s, 400);
});
await t('ajudar: escolhe o cartão, e resposta com número inventado não passa', async () => {
  texto = '{"k":[1,9],"serve":"sim","abre":"Quero 20 mil."}'; assert.deepEqual((await P(PA)).j, { k: [1], serve: 'sim', tipo: 'ela' });
  texto = JSON.stringify({ k: [2], serve: 'perto', abre: 'Eu corrigi um erro no relatório.', l: ['Reduzi 40% do prazo', 'Avisei o time', 'Está no cartão 2'] }); assert.deepEqual((await P(PA)).j, { k: [2], serve: 'nao', tipo: 'ela', abre: 'Eu corrigi um erro no relatório.', l: ['Avisei o time'] });
  assert.equal((await P({ ...PA, trecho: '' })).s, 400); assert.equal((await P({ ...PA, id: 'x' })).s, 400); assert.equal((await P(PA, { authorization: 'Bearer x.y.z' })).s, 401);
});
await t('ajudar: cartões em texto valem igual, e resposta em outro idioma cai', async () => {
  texto = '{"k":"1, 2","serve":"sim"}'; assert.deepEqual((await P(PA)).j, { k: [1, 2], serve: 'sim', tipo: 'ela' }); texto = '{"k":2,"serve":"sim"}'; assert.deepEqual((await P(PA)).j.k, [2]);
  texto = JSON.stringify({ k: [], serve: 'nao', ideia: true, abre: 'Eu faria uma campanha para os produtos.', l: ['Um combo com o campeão', 'Mais prazo para o distribuidor', 'Kit de balcão'] }); assert.equal((await P({ ...PA, trecho: 'How would you sell more?', idioma: 'en' })).s, 502);
});
await t('melhorias: conta em quantas conversas cada ponto apareceu', () => {
  const l = EN.repete([{ nome: 'B', em: '2', r: { treinar: ['Fale menos.', 'Traga número.'], temas: ['curta', 'numero'] } }, { nome: 'C', em: '3', r: { treinar: ['Corte pela metade.'], temas: ['curta'] } }, { nome: 'velha', em: '1', nums: {} }], [{ tema: 'curta', x: 'Seja breve.', de: 'A', em: '0' }]);
  assert.deepEqual(l.map(z => [z.tema, z.onde.length, z.x]), [['curta', 3, 'Corte pela metade.'], ['numero', 1, 'Traga número.']]);
});
await t('avaliar: reunião traz tema de cada ponto e o que estudar', async () => {
  texto = JSON.stringify({ bom: ['Ok.'], treinar: [{ x: 'Feche com dono e data.', tema: 'combinado' }, { x: 'Corte os vícios.', tema: 'xx' }], estudar: [{ t: 'MAPE', x: 'Erro ÷ real: 20 ÷ 100 = 20%.' }, { t: 'Giro', x: '10 ÷ 5 = 9.' }], antes: 'Melhorou.', perguntas: [], cartas: [] });
  const r = await P({ acao: 'avaliar', id: ID, tipo: 'reuniao', eu: 'Ana', codigos: ['1-0'], cartas: LC, antes: ['Antes: fale menos.'] }); assert.equal(r.s, 200); assert.deepEqual(r.j.temas, ['combinado', '']); assert.deepEqual(r.j.estudar.map(x => x.t), ['MAPE']); assert.equal(r.j.antes, 'Melhorou.');
});
await t('conceitos de planejamento: a pergunta acha o conceito nos três idiomas', () => {
  const K = req('../assets/js/reunioes-conceitos.js'), Q = { sit: ['O que é SIT?', 'What is channel stock?', '¿Qué es el inventario en el canal?'], irrestrito: ['O que é forecast irrestrito?', 'What is unconstrained demand?'], netdemand: ['O que é net demand?', '¿Qué es la demanda neta?'], alocacao: ['Como funciona a alocação de produto?'], troca: ['O que é um code switch?'], agelimit: ['Qual a diferença entre shelf life e age limit?'], congelado: ['O que é frozen period?', '¿Qué es el período congelado?'], causaraiz: ['O que é uma RCA?'], licitacao: ['O que é uma licitação?'], cutoff: ['O que é cut-off?'], backorder: ['O que é backorder?'], budget: ['Qual a diferença entre budget e rolling forecast?'], mape: ['Como calcula o MAPE?'] };
  for (const id in Q) for (const q of Q[id]) { const a = K.acha(q, []); assert.ok(a && a.id.split('+').includes(id), q + ' => ' + (a && a.id)); }
});
await t('grafia: conserta o termo que a transcrição erra, e deixa em paz a palavra que existe', () => {
  const T = req('../assets/js/reunioes-texto.js');
  for (const [a, b] of [['o quinax e o forkest do mês', 'o Kinaxis e o forecast do mês'], ['o forcast mudou', 'o forecast mudou'], ['o mape e o baias da família', 'o mape e o Bias da família'], ['reunião de sandop', 'reunião de S&OP'], ['o ciclo do ebp e o demand review', 'o ciclo do IBP e o demand review']]) assert.equal(T.grafia(a), b);
  for (const x of ['as baias do estábulo estão limpas', 'he buys a car', 'Sinop é uma cidade', 'a pressão ebp do paciente', 'o forecast e o Kinaxis', 'no pico do mês', 'force a porta', 'a fortaleza']) assert.equal(T.grafia(x), x);
});
await t('correção do dono: troca em tudo, aprende uma vez só e não estraga o que está certo', () => {
  const T = req('../assets/js/reunioes-texto.js'), P = [['MEI', 'MAPE']], c = T.corrige([{ n: 1, p: '0', t: 0, x: 'O que é MEI? O mei é meio ruim.' }, { n: 1, p: '0', t: 9, x: 'nada' }], P);
  assert.equal(c.falas[0].x, 'O que é MAPE? O MAPE é meio ruim.'); assert.equal(c.n, 2); assert.equal(T.desfaz(c.falas, 0, 0)[0].x, 'O que é MEI? O MAPE é meio ruim.'); assert.equal(c.falas[1].r, undefined);
  assert.equal(T.trocaTexto('OP, S&OP e (op)', [['OP', 'S&OP']]), 'S&OP, S&OP e (S&OP)'); assert.equal(T.trocaTexto('custo $1', [['custo', '$& total']]), '$& total $1');
  const r = T.corrigeResumo({ resumo: 'Sobre MEI', acoes: [{ o: 'ver MEI', feito: true }], termos: [{ t: 'MEI', x: 'empresa' }, { t: 'SKU', x: 'item' }] }, P); assert.deepEqual(r, { resumo: 'Sobre MAPE', acoes: [{ o: 'ver MAPE', feito: true }], termos: [{ t: 'SKU', x: 'item' }] });
  assert.deepEqual(T.poePar([['MEI', 'X'], ['MAPE', 'MEI'], ['a b', 'c']], 'mei', 'MAPE'), [['mei', 'MAPE'], ['a b', 'c']]); assert.ok(!T.podeSempre('que') && !T.podeSempre('é') && T.podeSempre('MEI'));
  assert.deepEqual(T.diferenca('O que é MEI?', 'O que é MAPE?'), ['MEI', 'MAPE']); assert.equal(T.diferenca('um dois três quatro cinco seis', 'outra frase toda bem diferente aqui'), null); assert.equal(T.diferenca('sim claro', 'sim'), null);
  assert.deepEqual(T.suspeitas({ falas: [{ x: 'O MEI e o SKU da OTC' }], resumo: { termos: [{ t: 'MEI', x: '' }] } }, ['SKU']), ['MEI', 'OTC']);
  assert.equal(T.grafia('o MEI do forecast ficou em 20%'), 'o MAPE do forecast ficou em 20%'); for (const x of ['abri um MEI com CNPJ, demanda alta', 'O que é MEI?', 'meio dia de forecast']) assert.equal(T.grafia(x), x);
});
await t('ajudar: conceito traz a conta, e conta errada ou caso inventado sai', async () => {
  const C = { ...PA, trecho: 'Como se calcula o MAPE?', memoria: ['Na Sanofi, eu acompanhava MAPE em Lag 1.'] }, J = { tipo: 'conceito', k: [1], serve: 'sim', abre: 'MAPE é o erro percentual médio.', l: ['Quanto menor, melhor.'], conta: 'erro ÷ real × 100', ex: '20 ÷ 100 = 20%', minha: 1 };
  texto = JSON.stringify(J); let j = (await P(C)).j; assert.equal(j.serve, 'nao'); assert.equal(j.ex, J.ex); assert.equal(j.minha, C.memoria[0]);
  texto = JSON.stringify({ ...J, ex: '20 ÷ 100 = 25%', minha: 'Na Sanofi, eu reduzi o MAPE em 12%.' }); j = (await P(C)).j; assert.equal(j.ex, undefined); assert.equal(j.minha, undefined);
  texto = '{"tipo":"fora","abre":"Nada."}'; assert.deepEqual((await P(PA)).j, { k: [], serve: 'nao', tipo: 'fora' });
});
await t('ajudar: ideia de mercado passa, mas nunca como coisa já feita', async () => {
  texto = JSON.stringify({ k: [], serve: 'nao', ideia: true, abre: 'Eu testaria por canal.', l: ['Combo com um campeão de venda', 'Eu já fiz essa ação antes', 'Subiria 35% a venda'] }); assert.deepEqual((await P({ ...PA, trecho: 'Que promoção você faria?' })).j, { k: [], serve: 'nao', tipo: 'ideia', ideia: true, abre: 'Eu testaria por canal.', l: ['Combo com um campeão de venda'] });
});
await t('preparar: só o dono, e cartão inexistente vira zero', async () => {
  const pr = { acao: 'preparar', cartas: LC, vaga: { empresa: 'Zeta', cargo: 'Analista', idioma: 'pt' } }; texto = JSON.stringify({ foco: ['Clareza.'], perguntas: [{ p: 'Por que a Zeta?', k: 77, dica: 'Seja direto.' }, { p: 'Pretensão?', k: 1, dica: 'Peça 30 mil.' }], historias: [], perguntar: ['Qual é o maior desafio?'], faltam: [] });
  const r = await P(pr); assert.equal(r.s, 200); assert.deepEqual(r.j.perguntas, [{ p: 'Por que a Zeta?', k: 0, dica: 'Seja direto.' }]); assert.equal((await P(pr, { authorization: 'Bearer x.y.z' })).s, 401); assert.equal((await P({ ...pr, vaga: {} })).s, 400);
});
await t('avaliar: cartão novo só com 3 linhas nos dois idiomas e sem número inventado', async () => {
  const c = { k: 0, p: 'Como prioriza?', q: 'How do you prioritize?', ap: 'Eu classifico.', pt: ['a', 'b', 'c'], ae: 'I classify.', en: ['a', 'b', 'c'] }; texto = JSON.stringify({ bom: ['Foi claro.'], treinar: ['Diga o resultado.'], perguntas: [{ p: 'Como prioriza?', t: '00:00:03', nota: 'ótima', porque: 'x', abre: 'Reduzi 99%.', l: [], k: 0 }], cartas: [c, { ...c, pt: ['a'] }, { ...c, ap: 'Cortei 88%.' }] });
  const r = await P({ acao: 'avaliar', id: ID, eu: 'Ana', codigos: ['1-0'], cartas: LC }); assert.equal(r.s, 200); assert.equal(r.j.cartas.length, 1); assert.equal(r.j.perguntas[0].abre, ''); assert.equal(r.j.perguntas[0].nota, 'media');
});

await t('estudar e treinar: só o dono, sem reunião, e número fora do arquivo não passa', async () => {
  const doc = 'Cobertura do Zentro em 92 dias. O prazo da importação do Norvex é 15/01/2027.', bom = { p: 'Qual a cobertura?', q: 'What is the coverage?', ap: 'São 92 dias.', pt: ['a', 'b', 'c'], ae: '92 days.', en: ['a', 'b', 'c'], onde: 'Aba 1' }; texto = JSON.stringify({ resumo: 'Estoque.', cartas: [bom, { ...bom, ap: 'São 45 dias.' }], fatos: ['Zentro: 92 dias (Aba 1)', 'Norvex: 30% (Aba 1)'], nomes: ['Zentro'] });
  const e = { acao: 'estudar', texto: doc, nome: 'x.txt', assunto: 'Estoque' }, r = await P(e); assert.equal(r.s, 200); assert.equal(r.j.cartas.length, 1); assert.deepEqual(r.j.fatos, ['Zentro: 92 dias (Aba 1)']); assert.equal(r.j.conferido, true);
  assert.equal((await P(e, { authorization: 'Bearer x.y.z' })).s, 401); assert.equal((await P({ ...e, texto: 'curto' })).s, 422); assert.equal((await P({ ...e, texto: '', uri: 'https://malvado.com/x', mime: 'application/pdf' })).s, 400);
  texto = JSON.stringify({ nota: 'boa', bom: 'Direto.', mude: 'Feche com o resultado.', faltou: ['São 77 dias'], lingua: [{ de: 'I have make', para: 'I made', porque: 'passado' }, { de: 'não foi dito', para: 'x', porque: '' }], abre: 'I made the plan.', l: ['It took 92 days'] });
  const q = { acao: 'treinar', pergunta: 'What did you do?', resposta: 'I have make the plan with the team.', referencia: '92 dias' }, z = (await P(q)).j; assert.deepEqual(z.faltou, []); assert.equal(z.lingua.length, 1); assert.deepEqual(z.l, ['It took 92 days']); assert.equal((await P({ ...q, resposta: 'oi' })).s, 400);
});

await t('número: mil, milhão, zero à esquerda e por extenso', () => { for (const [x, f, ok] of [['310 mil', '310000', true], ['1,25 milhão', '1.250.000', true], ['48 thousand', 'R$ 48 mil', true], ['71 mil', '71%', false], ['8/1', '08/01/2027', true], ['noventa e dois dias', '92 dias', false], ['100 milhas', '100', true], ['cem por cento', 'x', false], ['71 por cento', '71%', true]]) assert.equal(R.semInventar(x, f), ok, x); });

await t('treino: o fim repetido da frase não dobra', () => { assert.equal(EN.junta('Obrigada pelo seu tempo hoje.', ' seu tempo hoje. Queria começar'), 'Obrigada pelo seu tempo hoje. Queria começar'); assert.equal(EN.junta('Eu fui', 'fui eu'), 'Eu fui fui eu'); assert.equal(EN.junta('', 'oi'), 'oi'); });
const TR = req('../assets/js/reunioes-trilha.js'), CTF = req('../assets/js/central-tarefas.js');
await t('trilha: cabe até a véspera, simulado por último, e sem data é um por dia', () => {
  const d = o => TR.monta({ hoje: '2026-12-28', tipo: 'entrevista', en: true, tem: { ideias: 1, principais: 1 }, ...o }).map(x => x.f + ' ' + x.d.slice(5));
  assert.deepEqual(d({ dia: '2026-12-29' }).map(x => x.slice(-5)), Array(7).fill('12-28')); assert.equal(d({ dia: '2026-12-28' }).at(-1), 'simulado 12-28'); const l = d({ dia: '2027-01-15' }); assert.equal(l.at(-1), 'simulado 01-14'); assert.equal(l.at(-2), 'fracas 01-13'); assert.equal(l[0], 'ler 12-28'); assert.equal(l[1], 'ingles 12-29'); assert.ok(!l.some(x => x.startsWith('arquivos'))); assert.equal(d({}).at(-1), 'simulado 01-03');
  const m = TR.monta({ hoje: '2026-12-28', dia: '2026-12-31', tipo: 'reuniao', tem: { principais: 1, arquivos: 1 } }); assert.ok(m.every((x, i) => !i || x.d >= m[i - 1].d) && m.at(-1).d < '2026-12-31'); m[0].ok = '2026-12-28'; assert.equal(TR.vez(m, '2027-01-02').atraso, true); assert.equal(TR.vez([{ ok: 1 }], 'x'), null);
});
await t('central: passo da trilha abre o treino, e endereço de fora não passa', () => { const f = u => CTF.todas({}, { tn_1798000000000: { t: 'Treinar', d: '2026-12-28', u } })[0]; assert.equal(f('/reunioes/#/treino/prep_1/2').u, '/reunioes/#/treino/prep_1/2'); for (const u of ['javascript:alert(1)', 'https://x.com', '//x.com', undefined]) assert.equal(f(u).u, ''); assert.equal(CTF.guia({ guias: [['treinar', { ps: [1] }]] }, f('/reunioes/#/a')), null); });
await t('entrevista: pedir caso real é diferente de pedir ideia; idioma errado é barrado', async () => {
  for (const [q, c] of [['Conta uma promoção que você já fez com o time de vendas.', true], ['Have you ever launched a product?', true], ['Tell me about a time you failed.', true], ['Que promoção você faria?', false], ['How would you increase sell-out?', false], ['Você tem alguma sugestão promocional?', false]]) assert.equal(EN.pedeCaso(q), c, q);
  assert.ok(EN.trocouIdioma('Eu criaria uma campanha para os produtos', true)); assert.ok(!EN.trocouIdioma('I would run a bundle at the pharmacy', true)); assert.ok(!EN.trocouIdioma('Eu testaria um kit de trade marketing na farmácia', false));
});

// Arquivos: um zip feito aqui, com o mesmo formato do Office
const { deflateRawSync } = await import('node:zlib'), AQ = req('../assets/js/reunioes-arquivos.js');
const zipa = o => { const l = [], c = []; let p = 0; for (const [n, x] of Object.entries(o)) { const nb = Buffer.from(n), cru = Buffer.from(x), d = deflateRawSync(cru), a = Buffer.alloc(30), b = Buffer.alloc(46); a.writeUInt32LE(0x04034b50, 0); a.writeUInt16LE(8, 8); a.writeUInt16LE(nb.length, 26); b.writeUInt32LE(0x02014b50, 0); b.writeUInt16LE(8, 10); b.writeUInt32LE(d.length, 20); b.writeUInt16LE(nb.length, 28); b.writeUInt32LE(p, 42); l.push(a, nb, d); c.push(b, nb); p += 30 + nb.length + d.length; } const q = Buffer.concat(c), f = Buffer.alloc(22); f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(Object.keys(o).length, 10); f.writeUInt32LE(p, 16); return Buffer.concat([...l, q, f]); };
await t('arquivos: Word, PowerPoint e Excel viram texto, e aba oculta fica fora', async () => {
  const le = (n, o) => AQ.le(new File([zipa(o)], n));
  assert.equal((await le('a.docx', { 'word/document.xml': '<w:p><w:r><w:t>Meta &amp; prazo</w:t></w:r></w:p><w:p><w:pPr/><w:r><w:t xml:space="preserve">de </w:t></w:r><w:r><w:t>7 dias</w:t></w:r></w:p>' })).texto, 'Meta & prazo\nde 7 dias');
  assert.equal((await le('a.pptx', { 'ppt/slides/slide10.xml': '<a:p><a:r><a:t>Dez</a:t></a:r></a:p>', 'ppt/slides/slide2.xml': '<a:p><a:r><a:t>Dois</a:t></a:r></a:p>' })).texto, 'Slide 2\nDois\n\nSlide 10\nDez');
  const x = await le('a.xlsx', { 'xl/workbook.xml': '<sheet name="Plano" sheetId="1" r:id="r1"/><sheet name="Oculta" sheetId="2" state="hidden" r:id="r2"/>', 'xl/_rels/workbook.xml.rels': '<Relationship Id="r1" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Target="worksheets/sheet2.xml"/>', 'xl/sharedStrings.xml': '<sst><si><t>SKU</t></si></sst>', 'xl/styles.xml': '<cellXfs><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="9"/></cellXfs>', 'xl/worksheets/sheet1.xml': '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" s="1"><v>46387</v></c><c r="D1" s="2" t="n"><v>0.71</v></c></row>', 'xl/worksheets/sheet2.xml': '<row r="1"><c r="A1"><v>999</v></c></row>' });
  assert.equal(x.texto, 'Aba Plano\nSKU |  | 31/12/2026 | 71%'); await assert.rejects(AQ.le(new File(['nada aqui'], 'a.docx')), /arquivo/); await assert.rejects(AQ.le(new File(['x'], 'a.exe')), /tipo/); assert.deepEqual(await AQ.le(new File(['x'], 'a.pdf')), { inteiro: 'application/pdf' });
  const q = AQ.partes(('linha de texto\n').repeat(6000)); assert.ok(q.l.length > 1 && !q.sobra && q.l.join('').length === 90000);
});

await t('texto final: trecho pulado é completado, silêncio de verdade não', () => {
  const f = [{ p: '0', t: 0, d: 14, x: 'bom dia' }, { p: '0', t: 60, d: 10, x: 'até mais' }];
  assert.deepEqual(T.vazios(f, 75, null), [[14, 60]]); assert.deepEqual(T.vazios(f, 75, []), []); assert.deepEqual(T.vazios(f, 75, [{ t: 20, d: 5, x: 'tenemos un quiebre de stock' }]), [[14, 60]]);
  assert.deepEqual(T.completa(f, [{ p: '1', t: 2, d: 1, x: 'repetida' }, { p: '1', t: 20, d: 5, x: 'tenemos un quiebre' }], [[14, 60]]).map(x => [x.p, x.x]), [['0', 'bom dia'], ['1', 'tenemos un quiebre'], ['0', 'até mais']]);
});
await t('ao vivo: anotação do modelo não vira fala', () => {
  const tela = 'Walking into the local supermarket only to find empty shelves'; assert.equal(T.fala('* *Context:* The user is asking about a job', tela, true), tela); assert.equal(T.fala('*   *Action', tela, false), null);
  assert.equal(T.fala('The user wants a remote job in another country', tela, true), tela); assert.equal(T.fala(tela + ' and no paper.', tela, true), tela + ' and no paper.'); assert.equal(T.fala('Oi, bom dia.', '', true), 'Oi, bom dia.');
});
await t('emenda depois da queda não repete nem engole', () => {
  assert.equal(T.semRepetir('vídeos que a gente vai começar a Buenas tardes, gracias por ve', 'começar. Buenas tardes, gracias por venir. Para empezar, cuénteme'), 'venir. Para empezar, cuénteme');
  assert.equal(T.semRepetir('fechou o forecast do mês', 'E o estoque de segurança?'), 'E o estoque de segurança?'); assert.equal(T.semRepetir('', 'Oi, tudo bem?'), 'Oi, tudo bem?'); assert.equal(T.semRepetir('a cobertura está em 12 dias', 'está em 12 dias'), '');
});
await t('emenda: repetição curta e comum não apaga a frase', () => {
  const a = 'é nossa especialidade. Então vamos processo de', b = 'A verdade é que o S&OP é fundamentalmente um processo de tomada de decisão';
  assert.equal(T.semRepetir(a, b), b); assert.equal(T.semRepetir('uma série de', 'De pequenos vídeos'), 'pequenos vídeos'); assert.equal(T.semRepetir('muito bem', 'E agora?'), 'E agora?');
  assert.equal(T.grafia('o SndoP usa Forkesters e w mape'), 'o S&OP usa forecast accuracy e WMAPE');
});
await t('sem internet: o aparelho escreve, devolve a vez e não perde fala', async () => {
  const { readFileSync } = await import('node:fs'), vm = await import('node:vm'), S = [], fila = []; let agora = 0, onLine = true, chegou = 0, abertos = 0, cb, tem = true, fechou = 0;
  class WS { constructor() { this.readyState = 0; this.m = []; this.bufferedAmount = 0; S.push(this); } send(x) { this.m.push(x); } close() { if (this.readyState !== 3) { this.readyState = 3; this.onclose({}); } } abre() { this.readyState = 1; this.onopen(); this.onmessage({ data: '{"setupComplete":{}}' }); } sons() { return this.m.filter(x => x.includes('audio/pcm')).length; } }
  const relogio = (f, ms) => { const o = { f, em: agora + ms }; fila.push(o); return o; }, anda = async ms => { const ate = agora + ms; for (;;) { const o = fila.filter(x => x.f && x.em <= ate).sort((a, b) => a.em - b.em)[0]; if (!o) break; agora = o.em; const f = o.f; o.f = null; f(); await new Promise(r => setImmediate(r)); } agora = ate; await new Promise(r => setImmediate(r)); };
  const LC = { tem: () => tem, abre: o => { abertos++; cb = o; return { som() { chegou++; }, fecha: async () => { fechou++; o.texto('fim da frase local', true); }, acaba() {} }; } }, nav = { userAgent: '', get onLine() { return onLine; } };
  const w = { indexedDB: {}, ReunioesTexto: T, ReunioesLocal: LC }; vm.runInContext(readFileSync(new URL('../assets/js/reunioes-audio.js', import.meta.url), 'utf8'), vm.createContext({ window: w, navigator: nav, IDBKeyRange: {}, WebSocket: WS, btoa: x => x.slice(0, 4), TextDecoder, setTimeout: relogio, clearTimeout: o => { if (o) o.f = null; }, performance: { now: () => agora }, console }));
  const dito = []; let av = '', l = w.ReunioesAudio.legenda({ token: async () => { if (!onLine) throw new Error('rede'); return { token: 'x', setup: {} }; }, texto: (x, f) => dito.push([x, f]), aviso: x => { av = x; } });
  const fala = async k => { for (let i = 0; i < k; i++) { l.som(new Int16Array(1600).fill(4000)); await anda(100); } };
  await anda(0); S[0].abre(); await fala(20); assert.equal(abertos, 0, 'com internet boa o aparelho nem liga');
  S[0].bufferedAmount = 2e5; onLine = false; await fala(60); assert.equal(abertos, 1, 'rede morta sem aviso: assume'); assert.equal(chegou, 80, 'recebe também o que o serviço não respondeu'); assert.match(av, /deste aparelho/);
  cb.texto('oi do aparelho', false); assert.deepEqual(dito.at(-1), ['oi do aparelho', false]); cb.texto('Oi do aparelho.', true); assert.deepEqual(dito.at(-1), ['Oi do aparelho.', true]);
  onLine = true; for (let i = 0; i < 30 && S.length < 2; i++) await fala(10); const c = chegou; S[1].abre(); l.som(new Int16Array(1600)); await anda(50); assert.equal(fechou, 1, 'termina a frase antes de passar a vez'); assert.equal(av, ''); assert.equal(chegou, c); assert.equal(S[1].sons(), 1, 'o que chegou na troca vai para o serviço');
  onLine = false; S[1].close(); await fala(30); assert.ok(chegou > c); assert.equal(abertos, 1, 'segunda queda usa o mesmo motor'); cb.erro('motor'); await fala(5); assert.doesNotMatch(av, /deste aparelho/, 'motor quebrou: volta ao aviso antigo'); await l.para();
  // Rede só engasgada: o texto do aparelho é provisório, e o serviço ouve tudo de novo
  onLine = true; abertos = 1; const D2 = []; let l2 = w.ReunioesAudio.legenda({ token: async () => ({ token: 'x', setup: {} }), texto: (x, f) => D2.push([x, f]), aviso() {} }); await anda(0); const z = S.at(-1), f2 = async k => { for (let i = 0; i < k; i++) { l2.som(new Int16Array(1600).fill(4000)); await anda(100); } };
  await f2(60); assert.equal(abertos, 2, 'serviço demora a ligar: o aparelho ajuda'); cb.texto('texto do aparelho', true); assert.deepEqual(D2.at(-1), ['texto do aparelho', false], 'provisório'); z.abre(); assert.equal(z.sons(), 60, 'o serviço ouve desde o começo'); cb.texto('atrasado', true); assert.ok(!D2.some(x => x[1]), 'nada do aparelho fica guardado');
  z.onmessage({ data: JSON.stringify({ serverContent: { inputTranscription: { text: 'texto do serviço' } } }) }); assert.deepEqual(D2.at(-1), ['texto do serviço', true]); l2.para();
  l2 = w.ReunioesAudio.legenda({ token: async () => { throw new Error('servico'); }, texto: (x, f) => D2.push([x, f]), aviso() {} }); D2.length = 0; await f2(60); cb.texto('primeira do aparelho', true); await f2(120); assert.deepEqual(D2.at(-1), ['primeira do aparelho', true], 'passou de 16 s: fica guardado'); cb.texto('segunda do aparelho', true); assert.deepEqual(D2.at(-1), ['segunda do aparelho', true]); l2.para();
  abertos = 1; onLine = false; tem = false; l = w.ReunioesAudio.legenda({ token: async () => { throw new Error('rede'); }, texto() {}, aviso: x => { av = x; } }); await fala(50); assert.equal(abertos, 1); assert.match(av, /entra no texto quando ela voltar/); l.para();
});
await t('motor local: corta na pausa, não acumula e troca de idioma', async () => {
  await import('../reunioes/motor/ouvinte.js'); const { ouvinte } = globalThis.ReunioesOuvinte, HZ = 16000; let l = 'pt'; const usou = [], saiu = [];
  const m = { voz: a => { let q = 0; for (const v of a) if (v) q++; return q / HZ; }, idioma: () => ({ l, p: 0.9 }), escreve: (a, i, fim) => { usou.push([i, a.length / HZ, fim]); const n = Math.floor(a.length / HZ * 2); return Array.from({ length: n }, (_, k) => ({ text: 'p' + k, start: k / 2, end: k / 2 + 0.4 })); } };
  const o = ouvinte(m, (t, f) => { if (f) saiu.push(t); }), som = (s, v) => { for (let i = 0; i < s * 10; i++) o.som(new Float32Array(1600).fill(v)); };
  som(5, 0); assert.equal(usou.length, 0, 'silêncio não gasta nada'); som(3, 0.2); som(1.2, 0); assert.equal(saiu.length, 1, 'pausa fecha a frase');
  l = 'es'; som(3, 0.2); som(1.2, 0); assert.equal(usou.at(-1)[0], 'es'); assert.equal(saiu.length, 2); som(60, 0.2); assert.ok(saiu.length >= 6, 'fala sem pausa também vira texto'); assert.ok(Math.max(...usou.map(x => x[1])) <= 11.5, 'trecho nunca cresce sem limite');
  const n = saiu.length; o.fecha(); assert.equal(saiu.length, n + 1, 'encerrar fecha o que faltava'); o.fecha(); assert.equal(saiu.length, n + 1);
});
// Lê no próprio arquivo o que o motor pede de fora. Não compila: o Node 20 do GitHub não conhece as instruções do motor rápido
const pedidos = b => {
  let i = 8; const n = () => { let r = 0, k = 0, x; do { x = b[i++]; r += (x & 127) * 2 ** k; k += 7; } while (x & 128); return r; }, s = () => { const l = n(), t = b.toString('utf8', i, i + l); i += l; return t; }, l = [];
  assert.equal(b.toString('latin1', 0, 4), '\0asm');
  while (i < b.length) { const id = b[i++], fim = n() + i; if (id === 2) for (let q = n(); q > 0; q--) { s(); l.push(s()); assert.equal(b[i++], 0, 'só função pode vir de fora'); n(); } i = fim; }
  assert.equal(i, b.length, 'arquivo inteiro'); return l;
};
await t('ao vivo: o fim da frase em um idioma não some quando a fala troca para outro', () => {
  const tela = 'discover new uses for toilet paper Nosotros tenemos una ruptura en Bogotá desde segunda feira.', dito = 'Nosotros tenemos una ruptura en Bogotá desde segunda-feira.';
  assert.equal(T.fala(dito, tela, true), 'discover new uses for toilet paper ' + dito); assert.equal(T.fala(dito, tela, false), dito);
  // Correção normal do serviço não pode virar repetição
  for (const [f, na] of [['Eu creio que a gente tem estoque sobrando.', 'Eu crio que a gente tem estoque sobrando'], ['A gente tem estoque sobrando aqui.', 'eh a gente tem estoque sobrando'], ['Nosotros podemos hacer una transferencia.', 'na Satros podemos hacer una transferencia'], ['O estoque de segurança cobre o lead time, e o estoque de segurança custa caro.', 'O estoque de segurança cobre o lead time e o estoque de segurança custa']]) assert.equal(T.fala(f, na, true), f);
});
await t('app Android: o arquivo do site é o app assinado, e a página oferece o download', async () => {
  const { readFileSync } = await import('node:fs'), { createHash } = await import('node:crypto'), b = readFileSync(new URL('../reunioes/Reunioes.apk', import.meta.url)), js = readFileSync(new URL('../assets/js/reunioes.js', import.meta.url), 'utf8');
  // Trocar o app exige trocar esta soma de propósito: ninguém põe outro arquivo no lugar sem o teste avisar
  assert.equal(createHash('sha256').update(b).digest('hex'), 'f580ed64fef069a6c2e8f594e421625b677bf965986253a823887217cb00cf18'); assert.match(js, /href: '\/reunioes\/Reunioes\.apk'/);
  const v = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers.find(x => x.source === '/reunioes/Reunioes.apk').headers; assert.ok(v.some(x => x.value === 'application/vnd.android.package-archive')); assert.ok(v.some(x => x.value === 'attachment; filename="Reunioes-' + js.match(/const APP = '([\d.]+)'/)[1] + '.apk"'), 'o nome do arquivo baixado precisa ter a versão nova');
});
await t('motor local: arquivos conferem, têm licença e não alcançam a rede', async () => {
  const { readFileSync, readdirSync } = await import('node:fs'), { createHash } = await import('node:crypto'), R0 = new URL('../reunioes/motor/', import.meta.url), js = readFileSync(new URL('../assets/js/reunioes-local.js', import.meta.url), 'utf8');
  for (const f of readdirSync(R0).filter(x => /\.(bin|wasm)$/.test(x))) { const b = readFileSync(new URL(f, R0)), h = createHash('sha256').update(b).digest('hex'); assert.ok(f.includes(h.slice(0, 8)), f); assert.ok(js.includes(`'${f}', '${h}', ${b.length}`), f + ' fora da lista'); if (f.endsWith('.wasm')) assert.deepEqual(pedidos(b), ['now'], 'o motor só pode pedir o relógio'); }
  assert.match(readFileSync(new URL('LICENSE.txt', R0), 'utf8'), /GNU GENERAL PUBLIC LICENSE/); const v = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers.find(x => x.source === '/reunioes/motor/(.*)').headers[0].value; assert.match(v, /connect-src 'none'/); assert.match(v, /default-src 'none'/);
});
await t('ao vivo: queda reenvia o som, silêncio não derruba, reserva entra', async () => {
  const { readFileSync } = await import('node:fs'), vm = await import('node:vm'), S = [], fila = []; let agora = 0;
  class WS { constructor() { this.readyState = 0; this.m = []; S.push(this); } send(x) { this.m.push(x); } close() { if (this.readyState !== 3) { this.readyState = 3; this.onclose({}); } } abre() { this.readyState = 1; this.onopen(); this.diz({ setupComplete: {} }); } diz(o) { this.onmessage({ data: JSON.stringify(o) }); } sons() { return this.m.filter(x => x.includes('audio/pcm')).length; } }
  const relogio = (f, ms) => { const o = { f, em: agora + ms }; fila.push(o); return o; }, anda = async ms => { const ate = agora + ms; for (;;) { const o = fila.filter(x => x.f && x.em <= ate).sort((a, b) => a.em - b.em)[0]; if (!o) break; agora = o.em; const f = o.f; o.f = null; f(); await new Promise(r => setImmediate(r)); } agora = ate; await new Promise(r => setImmediate(r)); };
  const w = { indexedDB: {}, ReunioesTexto: T }, cx = vm.createContext({ window: w, navigator: { userAgent: '' }, IDBKeyRange: {}, WebSocket: WS, btoa: x => x.slice(0, 4), TextDecoder, setTimeout: relogio, clearTimeout: o => { if (o) o.f = null; }, performance: { now: () => agora }, console });
  vm.runInContext(readFileSync(new URL('../assets/js/reunioes-audio.js', import.meta.url), 'utf8'), cx);
  const voz = () => new Int16Array(1600).fill(4000), quieto = () => new Int16Array(1600), dito = []; let av = '', pediu = 0;
  const l = w.ReunioesAudio.legenda({ token: async () => ({ token: 'x', setup: {} }), texto: (x, f) => dito.push([x, f]), aviso: x => { av = x; }, reserva: async x => { pediu++; assert.equal(x.length, 160000); return 'da reserva'; } });
  const fala = async (k, f = voz) => { for (let i = 0; i < k; i++) { l.som(f()); await anda(100); } };
  await anda(0); for (let i = 0; i < 20; i++) l.som(voz()); S[0].abre(); assert.equal(S[0].sons(), 20, 'o que foi dito antes de ligar');
  await fala(10); S[0].diz({ serverContent: { inputTranscription: { text: 'primeira frase' } } }); await fala(30); S[0].close(); assert.match(av, /Reconectando/);
  for (let i = 0; i < 5; i++) l.som(voz()); await anda(800); S[1].abre(); assert.equal(S[1].sons(), 18 + 30 + 5, 'reenvia tudo que o serviço ainda podia não ter ouvido'); assert.equal(av, '');
  await anda(500); S[1].diz({ serverContent: { inputTranscription: { text: 'segunda' } } }); S[1].close(); await anda(800); S[2].abre(); assert.equal(S[2].sons(), 53 - 2, 'atrasado: a frase fechada não joga fora o que falta ouvir');
  S[2].diz({ serverContent: { interimInputTranscription: { text: 'oi' } } }); await fala(300, quieto); assert.equal(S.length, 3, 'silêncio não derruba');
  await fala(82); await anda(800); assert.equal(S.length, 4, 'voz sem texto começa de novo'); S[3].abre(); await fala(162); assert.match(av, /reserva/); assert.ok(pediu >= 1, 'travou duas vezes: reserva'); assert.deepEqual(dito.at(-1), ['da reserva', true]);
  const L2 = [], l2 = w.ReunioesAudio.legenda({ token: async () => ({ token: 'x', setup: {} }), texto: (x, f) => { if (f) L2.push(x); }, aviso: () => {} }), z = S.length; await anda(0); const W2 = S.at(-1); assert.equal(S.length, z + 1); W2.abre();
  const di = (k, x) => W2.diz({ serverContent: { [k]: { text: x } } }); di('interimInputTranscription', 'only to find empty shelves and no toilet paper'); di('interimInputTranscription', 'Nosotros tenemos una'); assert.deepEqual(L2, ['only to find empty shelves and no toilet paper'], 'frase trocada sem fechar');
  di('inputTranscription', 'Only to find empty shelves and no toilet paper.'); assert.equal(L2.length, 1, 'fechamento atrasado não repete'); di('inputTranscription', 'Nosotros tenemos una ruptura.'); di('inputTranscription', '* *Context:* The user'); assert.deepEqual(L2.slice(1), ['Nosotros tenemos una ruptura.']); l2.para();
  l.para(); const q = S.length; await anda(6e5); assert.equal(S.length, q, 'parou de vez');
});
await t('transcrição: serviço cheio tenta o melhor modelo de novo antes de trocar', async () => {
  const { readFileSync } = await import('node:fs'), vm = await import('node:vm'), w = { indexedDB: {}, ReunioesTexto: T };
  vm.runInContext(readFileSync(new URL('../assets/js/reunioes-audio.js', import.meta.url), 'utf8'), vm.createContext({ window: w, navigator: { userAgent: '', onLine: true }, IDBKeyRange: {}, setTimeout, clearTimeout, URLSearchParams, fetch: async () => ({ ok: true, json: async () => ({ file: { uri: 'u' } }) }) }));
  const roda = async cai => { const vias = [], r = await w.ReunioesAudio.transcreve({ audio: { size: 1 }, mime: 'audio/webm', dur: 5, vocab: [], liga: { google: true }, espera: 1, manda: null, api: async (a, x) => { if (a === 'subir') return { url: 'x' }; vias.push(x.via); if (vias.length <= cai) throw new Error('servico'); return { falas: [{ p: '0', t: 0, d: 5, x: 'oi' }] }; } }); return [r.via, vias.join()]; };
  assert.deepEqual(await roda(1), ['g0', '0,0']); assert.deepEqual(await roda(2), ['g2', '0,0,2']);
});
await t('resumo: combinado que ficou de fora é pedido de novo', async () => {
  const real = globalThis.fetch, pediu = []; const m2 = x => [{ inicio: '2026-12-27T15:00:00Z', notas: '', nomes: {}, falas: [{ n: 1, p: '0', t: 1, d: 2, x }] }];
  const com = async x => { pediu.length = 0; globalThis.fetch = async (u, o = {}) => { if (String(u).includes('.supabase.co')) return new Response(JSON.stringify(m2(x))); const s = String(o.body), so = s.includes('Liste os combinados'); pediu.push(so); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ resumo: 'Tudo certo.', ações: so ? [{ o: 'Enviar a planilha' }] : [] }) }] } }] })); }; try { return (await P({ acao: 'resumir', id: ID })).j.resumo.acoes.length; } finally { globalThis.fetch = real; } };
  assert.equal(await com('Perfecto, después te mando la planilla con el pronóstico del mes.'), 1); assert.equal(await com('I will confirm the lead time with the supplier by Friday, no problem.'), 1);
  assert.equal(await com('Hoje choveu bastante em São Paulo e o trânsito ficou bem parado.'), 0); assert.deepEqual(pediu, [false]);
});
await t('áudio na nuvem: nome, vencimento e espaço', () => {
  const S = req('../assets/js/reunioes-som.js'), r = '11111111-1111-4111-8111-111111111111', D = 864e5, now = 100 * D;
  assert.deepEqual(S.leNome(S.nome('u', { r, n: 2, t0: 780.4, mime: 'audio/webm' }).slice(2)), { r, n: 2, t0: 780.4, mime: 'audio/webm' }); assert.equal(S.leNome('../x.webm'), null);
  const l = [{ em: 60 * D, tam: 1 }, { em: 80 * D, tam: 5e8 }, { em: 90 * D, tam: 2.99e8 }]; let x = S.sobra(l, 1e6, now, now); assert.deepEqual(x.sai, [l[0]]); assert.ok(x.cabe);
  x = S.sobra(l, 5e6, now, now); assert.deepEqual(x.sai, [l[0], l[1]]); assert.ok(x.cabe); x = S.sobra(l, 5e6, now, 70 * D); assert.deepEqual(x.sai, [l[0]]); assert.ok(!x.cabe, 'áudio velho não tira o novo');
  assert.equal(S.ondeEsta([{ t0: 0 }, { t0: 780 }, { t0: 1560 }], 779), 0); assert.equal(S.ondeEsta([{ t0: 0 }, { t0: 780 }], 780), 1);
});
const V = await import('./reunioes_versao.mjs');
await t('modo offline: tudo o que a página usa está guardado, com a versão certa', () => {
  const { readFileSync } = V.fs, sw = V.lista(), html = readFileSync(new URL('../reunioes/index.html', import.meta.url), 'utf8'), css = readFileSync(new URL('../assets/css/reunioes.css', import.meta.url), 'utf8');
  for (const m of [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(m => m[1]).concat([...css.matchAll(/url\(\.\.\/(fonts\/[^)]+)\)/g)].map(m => '/assets/' + m[1]), '/assets/js/reunioes-pcm.js', '/reunioes/')) assert.ok(sw.includes(m), 'falta no sw.js: ' + m);
  assert.equal(V.gravada(), V.conta(), 'mudou um arquivo da página: rode node tests/reunioes_versao.mjs');
});
await t('planilha: cada linha vira um fato com todas as colunas', () => {
  const l = AQ.linhas('Aba Estoque\nSKU | Produto | Cobertura | Causa\nB1 | Creme X | 18 | Atraso de 12 dias\nC1 |  | 44 | \n\nAba Plano\nAção | Dono\nTrazer | Ana');
  assert.deepEqual(l, ['SKU: B1; Produto: Creme X; Cobertura: 18; Causa: Atraso de 12 dias (Aba Estoque)', 'SKU: C1; Cobertura: 44 (Aba Estoque)']); assert.equal(AQ.linhas('a;b;c\n1;2;3')[0], 'a: 1; b: 2; c: 3'); assert.deepEqual(AQ.linhas('Texto comum, sem tabela.\nOutra linha.'), []);
});
await t('cartão do dono com resposta longa não passa por arquivo', () => {
  const E = req('../assets/js/reunioes-entrevista.js'), l = E.proprias([{ k: 1, p: 'x', ap: 'y', a: 'Resposta longa.' }, { k: 2, p: 'z', ap: 'w', a: '' }]);
  assert.ok(l.every(c => !c.a)); assert.equal(l[0].longa, 'Resposta longa.');
});
await t('ideias de mercado: três idiomas, só quando pedem sugestão', () => {
  const I = req('../assets/js/reunioes-ideias.js'), E = req('../assets/js/reunioes-entrevista.js');
  for (const x of I.L) for (const k of ['pt', 'en', 'es']) { assert.equal(x[k].length, 4, x.id); assert.ok(!E.trocouIdioma(x[k].join(' '), k), x.id + k); }
  for (const [q, i] of [['Como você venderia um produto que perde espaço para o genérico?', 'generico'], ['¿Qué haría si el competidor baja el precio un 20%?', 'guerra'], ['How would you win back a big customer we lost?', 'perdido'], ['Como aumentar a adesão do paciente ao tratamento?', 'adesao']]) assert.equal(I.acha(q).id, i, q);
  for (const q of ['O que é estoque de segurança?', 'Como calcula o giro de estoque?', 'Quem são os concorrentes da empresa?', 'What is your experience with freight?']) assert.equal(I.acha(q), null, q); assert.match(I.guia('O que você faria para reduzir o frete?', ''), /transportadoras/);
});
await t('espanhol e mistura: idioma da pergunta, conceito e resposta', () => {
  const E = req('../assets/js/reunioes-entrevista.js'), C = req('../assets/js/reunioes-conceitos.js');
  for (const [q, i] of [['¿Cómo se calcula el MAPE?', 'es'], ['Cuénteme de su experiencia con SAP', 'es'], ['Entendi. And what is the current coverage for this product?', 'en'], ['Mas como ustedes calculam o estoque de segurança aí?', 'pt'], ['Como se calcula o MAPE?', 'pt']]) assert.equal(E.idioma(q), i, q);
  for (const c of C.L) { for (const k of 'npcxw') assert.equal(c[k].length, 3, c.id + ' ' + k); for (const x of c.x) assert.equal(C.confere(x).erradas, 0, c.id + ' ' + x); }
  assert.equal(C.acha('¿Cómo se calcula el MAPE?', []).id, 'mape'); for (const q of ['O que você faz quando tem ruptura?', 'How do you handle a stockout?', '¿Qué hace cuando hay un quiebre de stock?', 'What do you do quando tem ruptura?']) assert.equal(C.cita(q)[0].id, 'falta', q);
  assert.ok(E.trocouIdioma('Você pode contar como foi o projeto da empresa', 'es')); assert.ok(!E.trocouIdioma('Yo calculo la cobertura con la venta de los últimos meses', 'es'));
});
const X = (method, params, id = 1, k = K) => chama(MCP, { headers: { authorization: 'Bearer ' + k }, body: { jsonrpc: '2.0', ...(id === null ? {} : { id }), method, params } });
await t('lista de modelos grátis se atualiza: só grátis, de texto e grande', () => {
  const m = (id, o = {}) => ({ id, created: 1, context_length: 262144, pricing: { prompt: '0', completion: '0' }, supported_parameters: ['response_format'], architecture: { output_modalities: ['text'] }, ...o });
  const l = R.escolheLivres([m('z-ai/glm-5.3:free'), m('novo/bom-70b:free', { created: 9 }), m('novo/outro-120b:free', { created: 8 }), m('novo/terceiro:free', { created: 7 }), m('novo/pago', {}), m('novo/cobra:free', { created: 99, pricing: { prompt: '0.1', completion: '0' } }), m('novo/x-1.7b:free', { created: 99 }), m('novo/musica:free', { created: 99, architecture: { output_modalities: ['audio'] } }), m('novo/curto:free', { created: 99, context_length: 8000 }), m('novo/acaba:free', { created: 99, expiration_date: '2027-01-02' }), m('~z-ai/glm-latest:free', { created: 99 })]);
  assert.deepEqual(l, ['z-ai/glm-5.3:free', 'novo/bom-70b:free', 'novo/outro-120b:free']); assert.ok(R.escolheLivres(null).length > 3); assert.ok(R.escolheLivres([m('novo/bom:free')]).includes('z-ai/glm-5.3:free'));
});
await t('Groq: cota do primeiro acabou, o Qwen responde no mesmo pedido', async () => {
  const velho = globalThis.fetch, ped = []; process.env.GROQ_API_KEY = 'q';
  globalThis.fetch = async (u, o = {}) => { if (!String(u).includes('api.groq.com')) return velho(u, o); const b = JSON.parse(o.body); ped.push(b); return b.model.startsWith('qwen/') ? new Response(JSON.stringify({ choices: [{ message: { content: '<think>hum</think>' + JSON.stringify({ resumo: 'Veio do Qwen.' }) } }] })) : new Response('{}', { status: 429 }); };
  try { const r = await P({ acao: 'resumir', id: ID, via: 'livre' }); assert.equal(r.s, 200); assert.equal(r.j.resumo.resumo, 'Veio do Qwen.'); assert.deepEqual(ped.map(b => b.model), ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b']); assert.ok(!('reasoning_effort' in ped[1])); } finally { globalThis.fetch = velho; delete process.env.GROQ_API_KEY; }
});
await t('última empresa: não responde com outra', () => {
  const E = req('../assets/js/reunioes-entrevista.js'), c = [{ k: 1, p: 'Conte um projeto que você liderou.', q: 'Tell me about a project you led.', v: '', ap: 'Na Beta, liderei um projeto.', pt: [], ae: 'I led a project at Beta.', en: [] }, { k: 2, p: 'Conte um problema que resolveu.', q: 'Tell me about a problem you solved.', v: 'project you did in your last company, projeto na sua última empresa', ap: 'Na Alfa, automatizei a base.', pt: [], ae: 'At Alfa, I automated the file.', en: [] }], ix = E.indice(c), qual = q => (E.daUltima(E.acha(ix, q, 14), q, 'Alfa')[0] || { c: {} }).c.k;
  assert.equal(qual('Tell me about one project you did in your last company'), 2); assert.equal(qual('Conte um projeto da sua última empresa'), 2); assert.equal(qual('Tell me about a project you led'), 1); assert.equal(qual('Tell me a project in your Alfa'), 2);
  const l = E.acha(ix, 'a project you led in your last job', 14); assert.deepEqual(E.daUltima(l, 'last job', 'Gama'), l); assert.deepEqual(E.daUltima(l, 'last job', ''), l);
});
await t('aprende termos: só com confirmação', () => {
  const m = (assunto, resumo, ...ts) => ({ assunto, resumo: { resumo, termos: ts.map(t => ({ t, x: 'explica' })) } }), c = { vocab: ['MAPE'], pares: [['MEI', 'MAPE']], aprendidos: ['Delta Lake'], nao: ['Parquet'] };
  const l = [m('dados', 'Aula', 'Unity Catalog', 'Parquet', 'Delta Lake', 'Zorblax'), m('dados', 'Falou de Unity Catalog'), m('supply', 'Erro', 'MEI', 'mape', 'Tableau'), m('outros', 'Filme', 'MCU'), m('psi', 'MCU de novo', 'Unity Catalog')];
  assert.deepEqual(T.aprende(l, c, 'uso Tableau e MCU todo dia, MEI'), ['Unity Catalog', 'Tableau']); assert.deepEqual(T.aprende([], c, ''), []);
  assert.deepEqual(T.aprende([m('dados', 'x', 'SAC')], c, 'SACO cheio'), []);
});
await t('mcp: sem chave e chave errada', async () => { assert.equal((await chama(MCP, { body: {} })).s, 401); assert.equal((await X('tools/list', {}, 1, 'x'.repeat(43))).s, 401); assert.equal((await chama(MCP, { method: 'GET' })).s, 405); });
await t('mcp: só leitura', async () => { const l = (await X('tools/list')).j.result.tools; assert.equal(l.length, 4); assert.ok(l.every(f => f.annotations.readOnlyHint && !('acao' in f))); });
await t('mcp: argumento desconhecido não passa', async () => assert.deepEqual(JSON.parse((await X('tools/call', { name: 'buscar_reunioes', arguments: { texto: 'a b', p_chave: 'z', limite: 3 } })).j.result.content[0].text).recebi, { texto: 'a b', limite: '3' }));
await t('mcp: aviso sem resposta e método desconhecido', async () => { assert.equal((await X('notifications/initialized', {}, null)).s, 202); assert.equal((await X('apagar')).j.error.code, -32601); });
// ---------- Pastas, notas de estudo e "Mandar para a IA" ----------
const PST = req('../assets/js/reunioes-pastas.js');
await t('pastas: assuntos da Central entram sem repetir, e Outros fica no fim', () => { const l = PST.monta([{ id: 'saude', n: 'Saúde', cor: '#b3261e' }, { id: 'x y', n: 'Ruim' }, { id: 'est2', n: 'estudos' }], [{ id: 'livro', n: 'Livros', cor: 'red' }]); assert.deepEqual(l.map(x => x.id), ['seletivo', 'supply', 'estudos', 'saude', 'livro', 'outros']); assert.equal(l[4].cor, '#55617a'); });
await t('pastas: nome novo não repete id', () => { const l = PST.monta([], []); assert.equal(PST.idDe('Outros', l), 'outros-2'); assert.equal(PST.idDe('Sem fala', l), 'sem-fala-2'); assert.equal(PST.idDe('Ações & metas', l), 'acoes-e-metas'); });
await t('pastas: gravação sem pasta é contada, nunca some', () => { const c = PST.conta(PST.monta([], []), [{ assunto: 'supply' }, { assunto: 'apagada' }, { assunto: null }, { assunto: 'sem-fala' }]); assert.equal(c.falta, 2); assert.deepEqual(c.l.map(x => x.id + x.q), ['supply1', 'sem-fala1']); });
await t('notas: acha pela palavra rara e não por conversa solta', () => { const ix = PST.indice([{ t: 'FVA: o ajuste ajudou?', x: 'Forecast Value Add compara o erro antes e depois.' }, ...Array.from({ length: 40 }, (_, i) => ({ t: 'Tema ' + i, x: 'Texto comum sobre estoque e demanda no planejamento.' }))]); assert.equal(PST.procura(ix, 'O que seria FVA?', 3)[0].t, 'FVA: o ajuste ajudou?'); assert.equal(PST.procura(ix, 'Você já jantou?', 3).length, 0); });
await t('api: separar só aceita pasta que existe', async () => { texto = JSON.stringify({ r: { 1: 'supply', 2: 'inventada', 9: 'supply' } }); const r = await P({ acao: 'separar', pastas: PST.monta([], []), itens: [{ t: 'MAPE' }, { t: 'Oi' }] }); assert.equal(r.s, 200); assert.deepEqual(r.j, { r: { 0: 'supply' } }); assert.equal((await P({ acao: 'separar', pastas: [], itens: [] })).s, 400); assert.equal((await P({ acao: 'separar', pastas: PST.monta([], []), itens: [{ t: 'x' }] }, { authorization: 'Bearer x.y.z' })).s, 401); });
const FD = { q: 'Ajudou?', diga: 'O caminho é comparar o erro antes e depois. Se subiu, piorou.', l: [{ t: 'Como fazer', x: 'Meça as duas versões contra o real.' }, { t: 'Cuidado', x: 'Poucos meses enganam: não decida com um só.' }], conta: '10 − 4 = 7', volta: 'Vocês guardam a versão anterior?', busca: 'como medir FVA' };
await t('api: mandar para a IA leva a conversa e as notas, e tira conta errada', async () => { texto = JSON.stringify(FD); saiu.length = 0; const r = await P({ acao: 'ajudar', id: ID, pedido: 'fundo', conversa: 'O ZEBRA vendeu mais e o time ajustou a previsão.', idioma: 'pt', saber: [{ t: 'FVA', x: 'NOTA GUARDADA' }] }); assert.equal(r.s, 200); assert.equal(r.j.l.length, 2); assert.equal(r.j.conta, undefined); assert.equal(r.j.busca, 'como medir FVA'); const b = saiu.find(x => x.u.includes(':generateContent')).b; assert.ok(b.includes('ZEBRA') && b.includes('NOTA GUARDADA')); });
await t('api: mandar para a IA não deixa passar experiência inventada', async () => { texto = JSON.stringify({ ...FD, diga: 'Eu reduzi o erro em 40% na empresa. É só repetir.' }); assert.notEqual((await P({ acao: 'ajudar', id: ID, pedido: 'fundo', conversa: 'O time ajustou a previsão de novo por cima.', idioma: 'pt' })).s, 200); });
await t('api: a segunda IA do Google responde antes da reserva, e a reserva se identifica', async () => {
  const antes = globalThis.fetch, k = process.env.GROQ_API_KEY; process.env.GROQ_API_KEY = 'x'; texto = JSON.stringify(FD); let foi = [], fora = /gemini-3\.5/;
  globalThis.fetch = (u, o) => { u = String(u); if (u.includes('groq.com')) { foi.push('groq'); return Promise.resolve(new Response(JSON.stringify({ choices: [{ message: { content: texto } }] }))); } const m = /models\/([^:]+):gen/.exec(u); if (m) { foi.push(m[1]); if (fora.test(m[1])) return Promise.resolve(new Response('{}', { status: 503 })); } return antes(u, o); };
  const pede = () => P({ acao: 'ajudar', id: ID, pedido: 'fundo', conversa: 'O time ajustou a previsão de novo por cima.', idioma: 'pt' });
  try { let r = await pede(); assert.equal(r.s, 200); assert.equal(r.j.reserva, undefined); assert.deepEqual(foi, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']); foi = []; fora = /gemini/; r = await pede(); assert.equal(r.s, 200); assert.equal(r.j.reserva, true); assert.equal(foi[2], 'groq'); } finally { globalThis.fetch = antes; if (k === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k; }
});
await t('api: a pesquisa reveza os serviços e segue com o Google fora', async () => {
  const antes = globalThis.fetch, ks = ['GROQ_API_KEY', 'TAVILY_API_KEY'], v = ks.map(k => process.env[k]); process.env.GROQ_API_KEY = 'x'; delete process.env.TAVILY_API_KEY; let foi = [], fora = new Set(['google']);
  const J = (x, s = 200) => Promise.resolve(new Response(JSON.stringify(x), { status: s })), cai = n => { foi.push(n); return fora.has(n); };
  globalThis.fetch = (u, o) => { u = String(u);
    if (u.includes('api.tavily.com')) { assert.ok(!/ZEBRA/.test(o.body)); return cai('tavily') ? J({}, 432) : J({ results: [{ title: 'Guia', url: 'https://www.exemplo.com/a', content: 'Combo escoa estoque.' }] }); }
    if (u.includes('groq.com')) { const b = JSON.parse(o.body); if (b.tools) return cai(b.model.slice(-4)) ? J({}, 429) : J({ choices: [{ message: { content: 'Combo escoa.\nLinha dois.', executed_tools: [{ u: 'https://site.com/x' }] } }] }); return J({ choices: [{ message: { content: JSON.stringify({ r: 'Combo escoa.\nLinha dois.' }) } }] }); }
    if (u.includes('wikipedia.org')) return cai('wiki') ? J({}, 500) : J({ query: { pages: { 1: { index: 1, title: 'Estoque', extract: 'Texto.' } } } });
    if (u.includes(':generateContent')) return (String(o.body).includes('google_search') ? cai('google') : fora.has('google')) ? J({}, 429) : J({ candidates: [{ content: { parts: [{ text: 'Combo escoa.\nLinha dois.' }] }, groundingMetadata: { groundingChunks: [{ web: { title: 'g.com' } }] } }] }); return antes(u, o); };
  const W = () => { foi = []; return P({ acao: 'ajudar', id: ID, pedido: 'web', trecho: 'ações para escoar estoque', para: 'Como baixar a cobertura?', idioma: 'pt' }); };
  try {
    for (let i = 0; i < 3; i++) { const r = await W(); assert.equal(r.s, 200); assert.equal(r.j.abre, 'Combo escoa.'); assert.deepEqual(r.j.fontes, ['site.com']); assert.ok(!foi.includes('tavily')); }
    process.env.TAVILY_API_KEY = 'x'; fora = new Set(); const primeiro = new Set(); for (let i = 0; i < 3; i++) { assert.equal((await W()).s, 200); primeiro.add(foi[0]); assert.equal(foi.length, 1); } assert.deepEqual([...primeiro].sort(), ['google', 'tavily']);
    for (const um of ['google', 'tavily']) { fora = new Set([um]); for (let i = 0; i < 2; i++) { assert.equal((await W()).s, 200); assert.ok(!foi.some(x => /20b/.test(x)), 'o Groq espera os dois'); } }
    fora = new Set(['google', 'tavily']); const g = await W(); assert.deepEqual(g.j.fontes, ['site.com']); assert.deepEqual(foi.slice(0, 2).sort(), ['google', 'tavily']);
    fora = new Set(['google', '-20b', '120b']); let r = await W(); assert.deepEqual(r.j.fontes, ['exemplo.com']); fora.add('tavily'); r = await W(); assert.deepEqual(r.j.fontes, ['Wikipédia, Estoque']); fora.add('wiki'); assert.notEqual((await W()).s, 200);
  } finally { globalThis.fetch = antes; ks.forEach((k, i) => { if (v[i] === undefined) delete process.env[k]; else process.env[k] = v[i]; }); }
});
await t('api: pergunta que depende da conversa vira uma busca que se entende sozinha', async () => {
  const antes = globalThis.fetch, v = [process.env.GROQ_API_KEY, process.env.TAVILY_API_KEY]; delete process.env.GROQ_API_KEY; delete process.env.TAVILY_API_KEY; let buscou = '', falha = false, leu = 0;
  globalThis.fetch = (u, o) => { if (!String(u).includes(':generateContent')) return antes(u, o); const b = String(o.body), web = b.includes('google_search'); if (!web) { leu++; assert.ok(b.includes('ZEBRA')); if (falha) return Promise.resolve(new Response('{}', { status: 500 })); } else buscou = b;
    return Promise.resolve(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: web ? 'Faça combo. (texto)\nLinha dois.' : JSON.stringify({ q: 'O que fazer com estoque perto do vencimento?', busca: 'ações para escoar estoque perto do vencimento' }) }] }, groundingMetadata: { groundingChunks: [{ web: { title: 'g.com' } }] } }] }))); };
  const W = x => P({ acao: 'ajudar', id: ID, pedido: 'web', idioma: 'pt', trecho: 'E aí, o que você faria nesse caso?', conversa: 'O estoque do produto ZEBRA vence em dois meses e o canal está cheio.', ...x });
  try {
    let r = await W(); assert.equal(r.s, 200); assert.equal(r.j.q, 'O que fazer com estoque perto do vencimento?'); assert.equal(r.j.abre, 'Faça combo.'); assert.ok(buscou.includes('escoar estoque') && !buscou.includes('nesse caso') && !buscou.includes('ZEBRA'));
    assert.equal((await W({ trecho: '' })).s, 200); assert.equal((await W({ trecho: '', conversa: '' })).s, 400);
    falha = true; r = await W(); assert.equal(r.s, 200); assert.ok(buscou.includes('nesse caso')); assert.notEqual((await W({ trecho: '' })).s, 200);
    leu = 0; assert.equal((await W({ para: 'Como?' })).s, 200); assert.equal(leu, 0);
  } finally { globalThis.fetch = antes; ['GROQ_API_KEY', 'TAVILY_API_KEY'].forEach((k, i) => { if (v[i] !== undefined) process.env[k] = v[i]; }); }
});
await t('api: a pesquisa tira o ano colado em conselho e guarda o que é dado', async () => {
  const antes = globalThis.fetch, v = [process.env.GROQ_API_KEY, process.env.TAVILY_API_KEY]; delete process.env.GROQ_API_KEY; delete process.env.TAVILY_API_KEY; let linhas = [];
  globalThis.fetch = (u, o) => String(u).includes(':generateContent') ? Promise.resolve(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: ['Direto.', ...linhas].join('\n') }] }, groundingMetadata: { groundingChunks: [{ web: { title: 'g.com' } }] } }] }))) : antes(u, o);
  const W = async l => { linhas = l; const r = await P({ acao: 'ajudar', id: ID, pedido: 'web', trecho: 'ajuste manual da previsão', para: 'Como?', idioma: 'pt' }); assert.equal(r.s, 200); return r.j.l; };
  try {
    assert.deepEqual(await W(['O FVA positivo indica que o ajuste reduziu o erro em 2024.', 'Adote desconto progressivo perto do vencimento em 2024.', 'Equilibrar el stock evita desperdicios según la gestión multicanal de 2024.', 'Smaller orders cut excess stock, in 2025.']), ['O FVA positivo indica que o ajuste reduziu o erro.', 'Adote desconto progressivo perto do vencimento.', 'Equilibrar el stock evita desperdicios según la gestión multicanal.', 'Smaller orders cut excess stock.']);
    assert.deepEqual(await W(['A colaboração agregou valor ao plano em 2026.', 'Reduzca el inventario inmovilizado durante 2026.', 'Sell the oldest batches before their expiration date 2024.', 'Set near-expiry windows of 30 to 90 days for slow items 2024.']), ['A colaboração agregou valor ao plano.', 'Reduzca el inventario inmovilizado.', 'Sell the oldest batches before their expiration date.', 'Set near-expiry windows of 30 to 90 days for slow items.']);
    assert.deepEqual(await W(['Use o método FIFO para colocar produtos com validade próxima à frente nas prateleiras.', 'Aplique FIFO (First In, First Out) nos itens próximos ao vencimento.', 'Use FIFO for near-expiry stock.', 'Aplique FIFO a los productos próximos a caducar.']), ['Use o método FEFO para colocar produtos com validade próxima à frente nas prateleiras.', 'Aplique FEFO (First Expired, First Out) nos itens próximos ao vencimento.', 'Use FEFO for near-expiry stock.', 'Aplique FEFO a los productos próximos a caducar.']);
    const ff = ['O FIFO não olha a validade do lote.', 'FEFO olha o vencimento e FIFO olha a entrada.', 'O FIFO vende primeiro o que entrou primeiro.', 'FIFO valuation raises profit when prices rise.']; assert.deepEqual(await W(ff), ff);
    const datas = ['O estoque subiu no ano de 2024.', 'Sales fell in December 2024.', 'Dado do IBGE 2024.', 'O estoque caiu 8% durante 2025.']; assert.deepEqual(await W(datas), datas);
    const fica = ['O setor cresceu 12% em 2024.', 'A nova lei entrou em vigor em 2024.', 'O preço subiu em dezembro de 2024.', '2023: Storing data costs less in a lake.']; assert.deepEqual(await W(fica), fica);
  } finally { globalThis.fetch = antes; ['GROQ_API_KEY', 'TAVILY_API_KEY'].forEach((k, i) => { if (v[i] !== undefined) process.env[k] = v[i]; }); }
});
await t('método não vira experiência', () => { assert.equal(R.metodo('Eu meço o FVA. Se subiu, eu comparo de novo.'), 'Dá para medir o FVA. Se subiu, dá para comparar de novo.'); assert.equal(R.metodo('Fine. I use this setup.'), 'Fine. You can use this setup.'); assert.equal(R.metodo('Eu reduziria o pedido.'), 'Eu reduziria o pedido.'); });
await t('api: a dica rápida recebe o que foi dito antes', async () => { texto = JSON.stringify({ tipo: 'conceito', k: [], serve: 'nao', abre: 'É o erro médio da previsão.', l: ['Quanto menor, melhor.'] }); saiu.length = 0; assert.equal((await P({ acao: 'ajudar', id: ID, trecho: 'E isso serve para quê?', antes: 'Falamos do ZEBRA.', idioma: 'pt', cartas: [] })).s, 200); assert.ok(saiu.find(x => x.u.includes(':generateContent')).b.includes('ZEBRA')); });

await t('emenda junta a frase cortada e tira só a repetição da emenda', () => {
  const F = (...l) => T.emenda(l.map(([t, d, x, p]) => ({ n: 1, p: p || '0', t, d, x }))).map(f => f.x);
  assert.deepEqual(F([0, 2, 'Preciso diminuir'], [2, 2, 'diminuir estoque agora.']), ['Preciso diminuir estoque agora.']); assert.deepEqual(F([0, 2, 'O carro E o'], [2.5, 2, 'e o mandar para IA']), ['O carro e o mandar para IA']);
  assert.deepEqual(F([0, 2, 'Eu não'], [2, 1, 'não sei.']), ['Eu não não sei.']); assert.deepEqual(F([0, 2, 'Acabou.'], [2, 1, 'Acabou mesmo.']), ['Acabou.', 'Acabou mesmo.']); assert.deepEqual(F([0, 2, 'Eu acho'], [2, 1, 'acho que sim', '1']), ['Eu acho', 'acho que sim']); assert.deepEqual(F([0, 2, 'Então'], [9, 1, 'então vamos']), ['Então', 'então vamos']);
  const o = T.emenda([{ n: 1, p: '0', t: 1, d: 2, x: 'a gente' }, { n: 1, p: '0', t: 3, d: 2, x: 'gente vai' }]); assert.equal(o[0].t, 1); assert.equal(o[0].d, 4);
});
await t('troca da segunda escuta não deixa ponto dobrado', () => { const l = T.troca([{ n: 1, x: 'Suas nota.' }], 1, [{ i: 0, de: 'nota', para: 'notas.' }]); assert.equal(l[0].x, 'Suas notas.'); assert.equal(T.desfaz(l, 0, 0)[0].x, 'Suas nota.'); });
await t('frase curta segue o idioma da conversa', () => { const E = req('../assets/js/reunioes-entrevista.js'); assert.equal(E.falaEm('Exactly.', 'en'), 'en'); assert.equal(E.falaEm('What do you think?', 'pt'), 'en'); assert.equal(E.falaEm('Eu acho que sim.', 'en'), 'pt'); assert.equal(E.falaEm('Lead time.', 'pt'), 'pt'); assert.deepEqual(T.frases('A 3.5 ok. B? c'), ['A 3.5 ok.', 'B?', 'c']); });
await t('agenda: tipo, repetidos e o que preparar sozinho', () => {
  assert.deepEqual(['X: entrevista técnica (Teams)', 'Prova Y: exercícios e entrevista com IA', 'Reunião de S&OP', 'Exame de sangue', 'Show no parque', 'Prazo de inscrição', 'Talk de supply'].map(T.tipoAg), ['entrevista', 'estudo', 'reuniao', '', '', '', 'estudo']);
  const E = (d, t, x) => ({ d, f: d, h: '09:00', a: '10:00', t, ...x }), ev = [E('2027-01-05', 'Reunião A'), E('2027-01-05', 'Reunião A'), E('2027-01-01', 'Reunião velha'), E('2027-01-06', 'Reunião A'), E('2027-01-20', 'Entrevista B'), E('2027-01-20', 'Reunião longe'), E('2027-01-05', 'Reunião reserva', { livre: 1 }), E('2027-01-05', 'Dentista')], l = T.proximos(ev, '2027-01-04', '12:00');
  assert.equal(l.length, 6); assert.deepEqual(T.aPreparar(l, '2027-01-04', () => false).map(e => e.t + e.d), ['Reunião A2027-01-05', 'Entrevista B2027-01-20']); assert.equal(T.aPreparar(l, '2027-01-04', k => k.includes('entrevista b')).length, 1);
  assert.equal(T.proximos([E('2027-01-04', 'x')], '2027-01-04', '09:30').length, 1); assert.equal(T.proximos([E('2027-01-04', 'x')], '2027-01-04', '10:00').length, 0);
});
await t('intérprete: original e tradução caem no mesmo par, frase a frase', () => {
  const P = T.pares(); P.ouviu('We need the', 'en', 0); P.traduziu('Precisamos do', 400); P.ouviu(' forecast today. And', 'en', 1000); P.traduziu(' forecast hoje.', 1400); P.ouviu(' who owns the final number?', 'en', 2000); P.traduziu(' E quem é dono do número final?', 2600);
  assert.deepEqual(P.l.map(u => [u.o, u.p]), [['We need the forecast today.', 'Precisamos do forecast hoje.'], ['And who owns the final number?', 'E quem é dono do número final?']]);
  P.ouviu(' Pode deixar comigo.', 'pt-BR', 3000); P.ouviu(' Perfecto, lo vemos el viernes.', 'es', 4000); P.traduziu(' Perfeito, vemos na sexta-feira.', 4600); assert.equal(P.l[2].id, 'pt'); assert.equal(P.l[2].p, '', 'fala em português não recebe tradução'); assert.match(P.l[3].p, /sexta/);
  // Uma frase que ficou sem tradução não empurra as seguintes para o par errado
  P.ouviu(' This one gets no translation at all.', 'en', 9000); P.ouviu(' The next one does get it here.', 'en', 14500); P.traduziu(' A próxima recebe aqui.', 15000); assert.equal(P.l.at(-2).p, ''); assert.equal(P.l.at(-1).p.trim(), 'A próxima recebe aqui.');
});
await t('intérprete: palavra que ele não entendeu vira (?), e não outro alfabeto', () => {
  const P = T.pares(); P.ouviu(' Also something you may be', 'en', 0); P.ouviu(' 关键词', 'zh', 500); P.ouviu(' слово, which is the fix.', 'en', 900); P.traduziu(' Além disso, 关键词 é a correção.', 1300);
  assert.equal(P.l.length, 1, 'não abre outro par'); assert.equal(P.l[0].o.trim(), 'Also something you may be (?), which is the fix.'); assert.equal(P.l[0].p.trim(), 'Além disso, (?) é a correção.');
  const Q = T.pares(); Q.ouviu('关键词', 'zh', 0); assert.equal(Q.l.length, 0, 'sozinha não vira fala'); const N = T.pares(); N.ouviu('120', 'en', 0); N.ouviu(' days', 'en', 300); assert.equal(N.l[0].o, '120 days', 'número no começo fica'); Q.ouviu('El σ del café, ¿cuál es? 95%, S&OP ñ ç ã', 'es', 100); assert.equal(Q.l.map(u => u.o).join(''), 'El σ del café, ¿cuál es? 95%, S&OP ñ ç ã');
});
await t('intérprete: guarda o som até ligar, avisa a queda, espera e volta', async () => {
  const { readFileSync } = await import('node:fs'), vm = await import('node:vm'), S = []; let agora = 0, pediu = 0, falha = false;
  class WS { constructor() { this.readyState = 0; this.m = []; this.bufferedAmount = 0; S.push(this); } send(x) { this.m.push(x); } close() { if (this.readyState !== 3) { this.readyState = 3; this.onclose({}); } } diz(o) { this.onmessage({ data: JSON.stringify(o) }); } abre() { this.readyState = 1; this.onopen(); this.diz({ setupComplete: {} }); } sons() { return this.m.filter(x => x.includes('audio/pcm')).length; } }
  const w = { indexedDB: {}, ReunioesTexto: T }; vm.runInContext(readFileSync(new URL('../assets/js/reunioes-audio.js', import.meta.url), 'utf8'), vm.createContext({ window: w, navigator: { userAgent: '' }, IDBKeyRange: {}, WebSocket: WS, btoa: x => x.slice(0, 4), TextDecoder, setTimeout: () => 0, clearTimeout() {}, performance: { now: () => agora }, console }));
  const E = [], O = [], X = [], l = w.ReunioesAudio.interprete({ token: async () => { pediu++; if (falha) throw new Error('rede'); return { token: 'x', setup: {} }; }, ouviu: (x, id) => O.push([x, id]), traduziu: x => X.push(x), estado: k => E.push(k) }), som = async n => { for (let i = 0; i < n; i++) { l.som(new Int16Array(1600)); agora += 100; await new Promise(r => setImmediate(r)); } };
  await som(20); assert.equal(pediu, 1); S[0].abre(); assert.equal(S[0].sons(), 20, 'o que foi dito antes de ligar'); assert.deepEqual(E, [true]);
  S[0].diz({ serverContent: { inputTranscription: { text: 'Hi', languageCode: 'en' } } }); S[0].diz({ serverContent: { outputTranscription: { text: 'Oi' }, modelTurn: { parts: [] } } }); assert.deepEqual([O[0][0], X[0]], ['Hi', 'Oi']);
  falha = true; S[0].close(); assert.deepEqual(E, [true, false], 'avisa para a reserva assumir'); await som(10); assert.equal(pediu, 1, 'espera antes de tentar'); await som(10); assert.equal(pediu, 2); await som(20); assert.equal(pediu, 2, 'espera cada vez mais'); falha = false; await som(20); assert.equal(pediu, 3); S[1].abre(); assert.ok(S[1].sons() <= 50); assert.equal(E.at(-1), true);
  // Troca antes de a sessão vencer: a nova entra sem buraco e a velha não avisa queda
  await som(5405); assert.equal(S.length, 3); const n = E.length; S[2].abre(); S[1].close(); assert.equal(E.length, n); l.para(); assert.equal(S[2].readyState, 3); await som(3); assert.equal(pediu, 4);
});
await t('api: o token do intérprete traduz para o português e não aceita outro modelo', async () => {
  saiu.length = 0; const r = await P({ acao: 'vivo', traduz: true, model: 'outro', vocab: ['Kinaxis'], idiomas: ['en-US'] }); assert.match(r.j.setup.systemInstruction.parts[0].text, /MAPE.*Kinaxis.*prazos e números nunca mudam/); assert.equal(r.s, 200); assert.equal(r.j.setup.model, 'models/gemini-4-live-translate'); assert.equal(r.j.setup.generationConfig.translationConfig.targetLanguageCode, 'pt-BR'); assert.equal(r.j.setup.generationConfig.translationConfig.echoTargetLanguage, false);
  assert.equal((await P({ acao: 'vivo', traduz: true }, {})).s, 401); assert.match((await P({ acao: 'vivo', idiomas: ['en-US'] })).j.setup.model, /transcribe-live/);
});
await t('api: traduzir devolve uma frase para cada, na ordem, ou recusa', async () => {
  const W = f => P({ acao: 'traduzir', id: ID, frases: f }); texto = JSON.stringify({ r: ['1. Qual é o prazo?', 'Eu concordo \u2014 sim.'] }); saiu.length = 0; const r = await W(['What is the deadline?', 'I agree.']); assert.equal(r.s, 200); assert.deepEqual(r.j.r, ['Qual é o prazo?', 'Eu concordo, sim.']); assert.ok(!saiu.some(x => /3\.5-flash-lite/.test(x.u)));
  assert.notEqual((await W(['Só uma'])).s, 200); assert.equal((await W([])).s, 400); assert.equal((await P({ acao: 'traduzir', frases: ['x'] })).s, 400); assert.equal((await P({ acao: 'traduzir', id: ID, frases: ['x'] }, {})).s, 401);
});
await t('conversa gravada: os trechos dão o texto exato, e a correção muda só o código do trecho', () => {
  const x = 'Every one of those things is like personal achievements. So it\'s like I have the right body. "Really?" Yes!  And it takes 2.5 days... ' + 'word '.repeat(260) + 'fim', p = T.pedacos(x); assert.equal(p.join(''), x); assert.ok(p.every(y => y.length <= 560 && y.trim())); assert.ok(p.length >= 4);
  assert.deepEqual(T.pedacos('What do you mean?'), ['What do you mean?']); assert.deepEqual(T.pedacos(''), []); assert.equal(T.codTrecho(' a  b '), T.codTrecho('a b')); assert.notEqual(T.codTrecho('MEI'), T.codTrecho('MAPE'));
  const l = T.emTrechos([{ x: 'What do you think about the plan?' }, { x: 'Exactly.' }, { x: 'Pode deixar que eu faço isso.' }], req('../assets/js/reunioes-entrevista.js').falaEm, 'en'); assert.deepEqual(l.map(z => z[0].id), ['en', 'en', 'pt']);
});
await t('imagens das notas: nome, tamanho e caminho não se confundem com o áudio', () => {
  const F = req('../assets/js/reunioes-fotos.js'), n = F.nome(ID, 192.4, 1767052800000); assert.deepEqual(F.leNome(n), { r: ID, s: 192, em: 1767052800000 }); assert.equal(F.leNome(F.nome(ID, null, 1767052800000)).s, null); assert.equal(F.leNome('../' + n), null); assert.equal(req('../assets/js/reunioes-som.js').leNome(n), null);
  assert.deepEqual(F.medida(1920, 1080), [1920, 1080]); const [w, a] = F.medida(1080, 9000); assert.ok(w * a <= 6.01e6 && a <= 8000 && w > 800, w + 'x' + a);
});
await t('api: a imagem é lida pela IA, só com login, só JPEG, e a reserva entra se o Google falhar', async () => {
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(900, 1)]), I = (c, h) => CRUA(c, h, { acao: 'imagem' });
  texto = JSON.stringify({ tipo: 'tabela', titulo: 'Demanda', texto: 'AX-100: Forecast 12,500, Vendas 11,800' }); saiu.length = 0; let r = await I(jpg); assert.equal(r.s, 200); assert.deepEqual(r.j, { t: 'tabela', n: 'Demanda', x: 'AX-100: Forecast 12,500, Vendas 11,800' });
  const c = JSON.parse(saiu.find(x => x.u.includes(':generateContent')).b); assert.equal(c.generationConfig.mediaResolution, 'MEDIA_RESOLUTION_MEDIUM'); assert.equal(c.contents[0].parts[0].inlineData.data, jpg.toString('base64'));
  assert.equal((await I(Buffer.alloc(900))).s, 400); assert.equal((await I(jpg.subarray(0, 50))).s, 400); assert.equal((await I(Buffer.concat([jpg, Buffer.alloc(3.3e6)]))).s, 400); assert.equal((await I(jpg, { authorization: '' })).s, 401);
  const antes = globalThis.fetch; saiu.length = 0; globalThis.fetch = async (u, o) => (String(u).includes('googleapis') ? new Response('{}', { status: 429 }) : antes(u, o));
  try { r = await I(jpg); assert.equal(r.s, 200); assert.equal(r.j.n, 'Demanda'); const o = JSON.parse(saiu.find(x => x.u.includes('openrouter')).b); assert.match(o.models[0], /:free$/); assert.deepEqual(o.provider.max_price, { prompt: 0, completion: 0 }); assert.match(o.messages[1].content[1].image_url.url, /^data:image\/jpeg;base64,/); } finally { globalThis.fetch = antes; }
});
await t('imagens lidas: resposta cortada ainda serve, e o resumo recebe na ordem com o minuto', () => {
  assert.deepEqual(R.leituraDe('{"tipo":"tabela","titulo":"T","texto":"a: 1\\nb: 2\\nc: '), { t: 'tabela', n: 'T', x: 'a: 1\nb: 2\nc:' }); assert.equal(R.leituraDe('{"tipo":"xx","texto":["um",{"SKU":"A","Erro":"4%"}]}').x, 'um\nSKU: A, Erro: 4%'); assert.throws(() => R.leituraDe('nada'));
  const n = (s, e) => ID + '_' + s + '_' + e + '.jpg', x = R.telas({ imagens: { [n('', 1767052900000)]: { x: 'depois' }, [n(65, 1767052800000)]: { n: 'Slide', x: 'antes' } } }); assert.equal(x, '[00:01:05] Slide\nantes\n\n[sem hora] depois'); assert.equal(R.telas({}), ''); assert.equal(R.telas({ imagens: null }), '');
});
await t('api: traduzir depois devolve tudo, tenta de novo o prazo trocado e avisa se não acertar', async () => {
  const W = (f, r) => { texto = JSON.stringify({ r }); return P({ acao: 'traduzir', depois: true, id: ID, frases: f }); };
  let r = await W(['What do you mean?', 'We need it by Friday.'], ['O que você quer dizer?', 'Precisamos disso até sexta-feira.']); assert.equal(r.s, 200); assert.deepEqual(r.j, { r: ['O que você quer dizer?', 'Precisamos disso até sexta-feira.'], v: [] });
  r = await W(['We need it by Friday.'], ['Precisamos disso até quinta-feira.']); assert.deepEqual(r.j, { r: ['Precisamos disso até quinta-feira.'], v: [0] }, 'sem acerto, vai com aviso');
  assert.notEqual((await W(['a b', 'c d'], ['só uma'])).s, 200); assert.equal((await W([], [])).s, 400); assert.equal((await P({ acao: 'traduzir', depois: true, id: ID, frases: ['x'] }, {})).s, 401);
});
await t('api: tradução com dia, mês ou número trocado não passa, e a frase fica no original', async () => {
  const W = async (f, r) => { texto = JSON.stringify({ r: [].concat(r) }); const x = await P({ acao: 'traduzir', id: ID, frases: [].concat(f) }); assert.equal(x.s, 200); return x.j.r; }, es = 'Necesito que me lo mandes antes del viernes.';
  assert.deepEqual(await W(es, 'Preciso que me envie antes do fim de semana.'), [es]); assert.deepEqual(await W(es, 'Preciso disso antes de sexta-feira.'), ['Preciso disso antes de sexta-feira.']);
  assert.deepEqual(await W(['We need 1,500 units by Monday.', 'I agree.'], ['Precisamos de 1.800 unidades até segunda.', 'Eu concordo.']), ['We need 1,500 units by Monday.', 'Eu concordo.']);
  for (const [a, b] of [['We need 1,500 units by Monday.', 'Precisamos de 1.500 unidades até segunda.'], ['The call is at 3 pm on Fridays.', 'A reunião é às 15h nas sextas.'], ['It takes 2 days.', 'Leva dois dias.'], ['Send 1500 units.', 'Mande 1.500 unidades.'], ['Lo vemos mañana por la mañana.', 'Vemos isso amanhã de manhã.'], ['It may change in the second week.', 'Pode mudar na segunda semana.'], ['MAPE was 18.5%.', 'O MAPE foi 18,5%.']]) assert.deepEqual(await W(a, b), [b]);
});
await t('api: a resposta completa usa a conversa passada só quando é do mesmo assunto', async () => {
  const J = antes => JSON.stringify({ q: 'Como baixar a cobertura?', diga: 'O caminho é separar a cobertura por item e escoar o excesso primeiro.', l: [{ t: 'Já combinado', x: 'Em 20/12 ficou combinado revisar a cobertura do canal com vendas.' }, { t: 'Como fazer', x: 'Comece pelos itens com cobertura acima da política e reduza a compra.' }], antes });
  const W = () => P({ acao: 'ajudar', id: ID, pedido: 'fundo', idioma: 'pt', conversa: 'Precisamos baixar a cobertura do canal, está alta demais.', antigas: [{ t: 'Cobertura do canal, 20/12', x: 'Combinado: revisar a cobertura do canal ZEBRA.' }, { t: 'Jantar, 21/12', x: 'Pizza e sushi.' }] });
  texto = J('1'); saiu.length = 0; let r = await W(); assert.equal(r.s, 200); assert.equal(r.j.antes, 'Cobertura do canal, 20/12'); assert.ok(saiu.find(x => x.u.includes(':generateContent')).b.includes('ZEBRA')); texto = J('2'); r = await W(); assert.equal(r.j.antes, undefined); texto = J(''); r = await W(); assert.equal(r.j.antes, undefined);
});

await t('vídeo da tela: nome padronizado, tamanho par e janela que muda de tamanho', () => {
  const V = req('../assets/js/reunioes-video.js'), d = { dia: '2026-12-30', hora: '14:05', titulo: 'S&OP: "janeiro" 1/2.', v: 1, fim: '.mp4' };
  assert.equal(V.nome(d), '2026-12-30 14h05 S&OP janeiro 1 2.mp4'); assert.equal(V.nome({ ...d, v: 2 }, true), 'Gravação de reunião 2026-12-30 14h05 S&OP janeiro 1 2 parte 2.mp4'); assert.equal(V.nome({ ...d, titulo: '' }), '2026-12-30 14h05.mp4'); assert.equal(V.nome({ ...d, titulo: 'Reunião de 30/12, 14h05' }), '2026-12-30 14h05 Reunião.mp4');
  assert.deepEqual(V.medida(1921, 1081), { w: 1920, h: 1080 }); assert.deepEqual(V.medida(2560, 1600), { w: 1920, h: 1200 }); assert.deepEqual(V.medida(901, 701), { w: 902, h: 702 });
  assert.deepEqual(V.encaixa(900, 1200, 1920, 1080), { x: 555, y: 0, w: 810, h: 1080 }); assert.deepEqual(V.encaixa(800, 600, 1920, 1080), { x: 560, y: 240, w: 800, h: 600 });
  assert.deepEqual(V.quadroDe({ displaySurface: 'window', width: 800, height: 600 }, { w: 1920, h: 1080 }), { w: 1920, h: 1080 }); assert.deepEqual(V.quadroDe({ displaySurface: 'monitor', width: 1366, height: 768 }, { w: 1, h: 1 }), { w: 1366, h: 768 });
});

await t('vídeo da tela: o índice refeito aponta para os mesmos bytes e traz a duração', async () => {
  const V = req('../assets/js/reunioes-video.js'), n4 = (...l) => { const b = Buffer.alloc(l.length * 4); l.forEach((x, i) => b.writeUInt32BE(x, i * 4)); return b; }, cx = (k, ...p) => { const b = Buffer.concat(p); return Buffer.concat([n4(b.length + 8), Buffer.from(k), b]); };
  const vazias = ['stts', 'stsc', 'stco'].map(k => cx(k, n4(0, 0))), moov = cx('moov', cx('mvhd', n4(0, 0, 0, 1000, 0)), cx('trak', cx('tkhd', n4(3, 0, 0, 1, 0, 0, 0)), cx('mdia', cx('mdhd', n4(0, 0, 0, 30000, 0, 0)), cx('minf', cx('stbl', cx('stsd', n4(0, 0)), cx('stsz', n4(0, 0, 0)), ...vazias)))), cx('mvex', cx('trex', n4(0, 1, 1, 0, 0, 0))));
  const fatia = (base, l) => { const f = d => cx('moof', cx('mfhd', n4(0, 1)), cx('traf', cx('tfhd', n4(0x20020, 1, 0x1010000)), cx('tfdt', n4(0, base)), cx('trun', n4(0x305, l.length, d, 0x2000000), ...l.map(x => n4(6000, x.length))))), z = f(0).length; return Buffer.concat([f(z + 8), cx('mdat', Buffer.from(l.join('')))]); };
  const cru = Buffer.concat([cx('ftyp', Buffer.from('isom')), moov, fatia(0, ['AAA', 'bb']), fatia(15000, ['CCCC', 'd'])]), le = async x => { const b = await V.arruma(new Blob([x])); return b && Buffer.from(await b.arrayBuffer()); }, acha = (b, k) => b.indexOf(k) + 4, b = await le(cru);
  assert.ok(!b.includes('moof') && !b.includes('mvex')); const o = acha(b, 'co64') + 8; assert.equal(b.readUInt32BE(o - 4), 2); const [x, y] = [0, 8].map(i => Number(b.readBigUInt64BE(o + i))); assert.equal(b.toString('latin1', x, x + 5), 'AAAbb'); assert.equal(b.toString('latin1', y, y + 5), 'CCCCd');
  assert.equal(b.readUInt32BE(acha(b, 'mvhd') + 16), 900); assert.equal(b.readUInt32BE(acha(b, 'mdhd') + 16), 27000); assert.deepEqual([4, 8, 12].map(i => b.readUInt32BE(acha(b, 'stss') + i)), [2, 1, 3]); // o salto entre as fatias entra na duração
  assert.ok((await le(cru.subarray(0, cru.length - 2))).includes('AAAbb')); assert.equal(await le(Buffer.from('isto não é um vídeo, é só texto')), null);
});

await t('uso: conta por serviço, com o que ele informa, e nunca leva texto', async () => {
  const antes = globalThis.fetch, foi = []; process.env.GROQ_API_KEY = 'q'; const J = (b, s = 200, h = {}) => new Response(JSON.stringify(b), { status: s, headers: h }), corpo = JSON.stringify({ foco: 'Clareza.', perguntas: [{ p: 'Como você reduz o estoque?', k: 1, dica: 'Número.' }], historias: [], perguntar: ['Qual?'], ideias: [], faltam: [] });
  globalThis.fetch = async (u, o = {}) => {
    u = String(u); if (u.includes('/rpc/reunioes_conta')) { foi.push({ b: o.body, h: o.headers.Authorization }); return J(null, 200); } if (u.includes('/rpc/is_admin')) return J(true);
    if (u.includes(':generateContent')) return J({ error: { details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier', quotaValue: '500' }] }] } }, 429);
    if (u.includes('groq.com')) return J({ choices: [{ message: { content: corpo } }] }, 200, { 'x-ratelimit-limit-requests': '1000', 'x-ratelimit-remaining-requests': '990', 'x-ratelimit-reset-requests': '14m24s' }); return J({}, 500);
  };
  try {
    const r = await P({ acao: 'preparar', vaga: { empresa: 'Segredo SA', cargo: 'Y', idioma: 'pt', texto: '' }, cartas: [{ k: 1, p: 'Como você reduz o estoque?', x: 'Resposta.' }] }); assert.equal(r.s, 200); assert.equal(foi.length, 1); assert.equal(foi[0].h, JWT); assert.ok(!/Segredo|estoque/.test(foi[0].b));
    const l = Object.fromEntries(JSON.parse(foi[0].b).p.map(x => [x.c, x])); assert.equal(l['g:gemini-3.5-flash-lite'].f, true); assert.equal(l['g:gemini-3.5-flash-lite'].l, 500); assert.equal(l['g:gemini-3.5-flash-lite'].n, 0); const q = l['q:openai/gpt-oss-120b']; assert.deepEqual([q.n, q.l, q.r], [1, 1000, 990]); assert.ok(Math.abs(Date.parse(q.v) - Date.now() - 864000) < 5000);
  } finally { globalThis.fetch = antes; delete process.env.GROQ_API_KEY; }
});
await t('cloudflare: conversa longa cai nela, sem raciocínio e sem passar pelo OpenRouter', async () => {
  const antes = globalThis.fetch, por = [], corpo = [], E = process.env, id = E.CLOUDFLARE_ACCOUNT_ID, tk = E.CLOUDFLARE_AI_TOKEN; E.CLOUDFLARE_ACCOUNT_ID = 'a'.repeat(32); E.CLOUDFLARE_AI_TOKEN = 'x_'.repeat(25);
  const bom = JSON.stringify({ foco: 'Clareza.', perguntas: [{ p: 'Como você reduz o estoque?', k: 1, dica: 'Número.' }], historias: [], perguntar: ['Qual?'], ideias: [], faltam: [] });
  globalThis.fetch = (u, o) => { u = String(u); if (/groq|openrouter|generateContent/.test(u)) por.push(u); if (!u.includes('api.cloudflare.com')) return antes(u, o); corpo.push(JSON.parse(o.body)); return Promise.resolve(new Response(JSON.stringify({ choices: [{ message: { content: bom } }] }), { status: 200 })); };
  try { const cartas = [...Array(40)].map((_, i) => ({ k: i + 1, p: 'Como você reduz o estoque?', x: 'Classifico por giro. '.repeat(30) })); assert.equal((await P({ acao: 'preparar', via: 'livre', vaga: { empresa: 'X', cargo: 'Y', idioma: 'pt', texto: '' }, cartas })).s, 200); assert.equal(corpo.length, 1); assert.deepEqual(corpo[0].chat_template_kwargs, { enable_thinking: false }); assert.deepEqual(por, []); }
  finally { globalThis.fetch = antes; for (const [k, v] of [['CLOUDFLARE_ACCOUNT_ID', id], ['CLOUDFLARE_AI_TOKEN', tk]]) if (v === undefined) delete E[k]; else E[k] = v; }
});
await t('gemma: dá para testar a reserva sozinha', async () => { const antes = globalThis.fetch, por = []; texto = JSON.stringify({ foco: 'Clareza.', perguntas: [{ p: 'Como você reduz o estoque?', k: 1, dica: 'Número.' }], historias: [], perguntar: ['Qual?'], ideias: [], faltam: [] }); globalThis.fetch = (u, o) => { const m = /models\/([^:]+):gen/.exec(String(u)); if (m) por.push(m[1]); return antes(u, o); }; try { assert.equal((await P({ acao: 'preparar', via: 'gemma', vaga: { empresa: 'X', cargo: 'Y', idioma: 'pt', texto: '' }, cartas: [{ k: 1, p: 'Como você reduz o estoque?', x: 'Resposta.' }] })).s, 200); assert.deepEqual(por, ['gemma-4-26b-a4b-it']); } finally { globalThis.fetch = antes; } });
await t('gemma: é o último da fila', async () => { const antes = globalThis.fetch, por = []; texto = JSON.stringify({ foco: 'Clareza.', perguntas: [{ p: 'Como você reduz o estoque?', k: 1, dica: 'Número.' }], historias: [], perguntar: ['Qual?'], ideias: [], faltam: [] }); globalThis.fetch = (u, o) => { u = String(u); const m = /models\/([^:]+):gen/.exec(u); if (m) por.push(m[1]); return (m && !m[1].startsWith('gemma')) || u.includes('openrouter') ? Promise.resolve(new Response('{}', { status: 503 })) : antes(u, o); }; try { assert.equal((await P({ acao: 'preparar', vaga: { empresa: 'X', cargo: 'Y', idioma: 'pt', texto: '' }, cartas: [{ k: 1, p: 'Como você reduz o estoque?', x: 'Resposta.' }] })).s, 200); assert.equal(por.length, 5); assert.equal(por[4], 'gemma-4-26b-a4b-it'); } finally { globalThis.fetch = antes; } });
await t('uso: banco fora do ar não derruba a resposta', async () => { const antes = globalThis.fetch; texto = 'x'; globalThis.fetch = (u, o) => (String(u).includes('reunioes_conta') ? Promise.reject(new Error('caiu')) : antes(u, o)); try { assert.equal((await P({ acao: 'vivo', id: ID, idiomas: ['pt-BR'] })).s, 200); } finally { globalThis.fetch = antes; } });
await t('uso: só o dono lê, e nenhuma chave aparece', async () => {
  assert.equal((await P({ acao: 'uso' }, {})).s, 401); assert.equal((await P({ acao: 'uso' }, { authorization: 'Bearer x.y.z' })).s, 401); const antes = globalThis.fetch, hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
  globalThis.fetch = (u, o) => { u = String(u); const J = b => Promise.resolve(new Response(JSON.stringify(b))); if (u.includes('/rest/v1/reunioes_uso')) return J([{ dia: hoje, chave: 'g:gemini-transcribe-1', n: 7 }, { dia: '2026-01-01', chave: 'g:gemini-3.6-flash', n: 9 }]); if (u.endsWith('/api/v1/key')) return J({ data: { label: 'segredo', free_model_daily_requests: { used: 12, limit: 50, remaining: 38 } } }); return antes(u, o); };
  try { const r = await P({ acao: 'uso' }); assert.equal(r.s, 200); assert.deepEqual(r.j.openrouter, { usado: 12, limite: 50 }); assert.deepEqual(r.j.linhas.map(x => x.n), [7]); assert.ok(!JSON.stringify(r.j).includes('segredo')); } finally { globalThis.fetch = antes; }
});

// ---------- Várias gravações e a última reserva ----------
const VR = req('../assets/js/reunioes-varias.js'), fala = (n, p, t, x) => ({ n, p, t, d: 4, x }), TT = req('../assets/js/reunioes-texto.js');
const A1 = { id: 'a', titulo: 'A', duracao_s: 20, notas: 'na', falas: [fala(1, '0', 0, 'um'), fala(1, '1', 5, 'dois')], nomes: { '1-0': 'Fulana' } }, B1 = { id: 'b', titulo: 'B', duracao_s: 30, falas: [fala(1, '0', 2, 'três'), fala(2, '0', 25, 'quatro')], nomes: {} };
await t('juntar: ordem, tempo e pessoas de cada gravação ficam separados', () => {
  const j = VR.juntar([B1, A1], TT); assert.deepEqual(j.falas.map(f => [f.n, f.t, f.x]), [[1, 2, 'três'], [2, 25, 'quatro'], [1001, 30, 'um'], [1001, 35, 'dois']]); assert.equal(j.duracao_s, 50); assert.equal(j.notas, 'A\nna');
  assert.deepEqual(j.nomes, { '1-0': 'Pessoa 1, gravação 1, parte 1', '2-0': 'Pessoa 1, gravação 1, parte 2', '1001-0': 'Fulana', '1001-1': 'Pessoa 2, gravação 2' }); assert.deepEqual(VR.reais(j.nomes), { '1001-0': 'Fulana' });
  assert.deepEqual(j.juntou.map(x => [x.id, x.t, x.n]), [['b', 0, 0], ['a', 30, 1000]]); assert.deepEqual(A1.falas[0], fala(1, '0', 0, 'um')); // as originais não mudam
});
await t('juntar: uma juntada pode entrar em outra sem perder de onde veio o áudio', () => {
  const j = VR.juntar([B1, A1], TT), k = VR.juntar([A1, { id: 'j', titulo: 'J', ...j }], TT); assert.deepEqual(k.juntou.map(x => [x.id, x.t, x.n]), [['a', 0, 0], ['b', 20, 1000], ['a', 50, 2000]]); assert.deepEqual(k.falas.map(f => f.n), [1, 1, 1001, 1002, 2001, 2001]);
  assert.deepEqual(VR.partesDe(k.juntou[2], [{ n: 1, t0: 0, fim: 20 }]), [{ n: 2001, t0: 50, fim: 70 }]);
});
await t('organizar: subir, descer e apagar trecho sem perder fala', () => { const ps = TT.paragrafos(A1); assert.deepEqual(VR.moveTrecho(ps, 1, -1).map(f => f.x), ['dois', 'um']); assert.deepEqual(VR.moveTrecho(ps, 0, -1).map(f => f.x), ['um', 'dois']); assert.deepEqual(VR.tiraTrecho(ps, 0).map(f => f.x), ['dois']); });
await t('chaves: o nome curto da Vercel também liga o serviço', async () => { const E = process.env, d = E.DEEPGRAM_API_KEY; delete E.DEEPGRAM_API_KEY; try { let j = (await P({ acao: 'estado' })).j; assert.ok(!j.deepgram && !j.assembly); E.deepgram = 'k'; E.assemblyai = 'k'; j = (await P({ acao: 'estado' })).j; assert.ok(j.deepgram && j.assembly); } finally { delete E.deepgram; delete E.assemblyai; E.DEEPGRAM_API_KEY = d; } });
await t('assembly: manda, espera, traduz a resposta e apaga de lá', async () => {
  const antes = globalThis.fetch, foi = [], id = '99999999-9999-4999-8999-999999999999', on = 'https://cdn.assemblyai.com/upload/abcdef-123456'; let st = 'processing', erro; process.env.ASSEMBLYAI_API_KEY = 'segredo-aa'; const J = (b, s = 200) => Promise.resolve(new Response(JSON.stringify(b), { status: s }));
  globalThis.fetch = (u, o = {}) => { u = String(u); if (!u.includes('assemblyai.com')) return antes(u, o); foi.push([o.method || 'GET', u.split('/v2/')[1], o.headers.Authorization, o.body]); if (u.endsWith('/upload')) return J({ upload_url: on }); if (o.method === 'POST') return J({ id }); return J({ status: st, error: erro, utterances: [{ speaker: 'B', start: 1200, end: 3200, text: 'Hola.' }, { speaker: 'A', start: 4000, end: 5000, text: 'Oi.' }, { speaker: 'B', start: 6000, end: 7000, text: 'Yes.' }] }); };
  try {
    const R1 = '11111111-1111-4111-8111-111111111111'; let r = await P({ acao: 'assembly', id: R1, audio: on, vocab: ['Kinaxis', 7, 'x'.repeat(90)] }); assert.deepEqual(r.j, { tarefa: id }); const b = JSON.parse(foi[0][3]); assert.equal(b.audio_url, on); assert.ok(b.speaker_labels && b.language_detection && b.keyterms_prompt.includes('Kinaxis')); assert.equal(foi[0][2], 'segredo-aa');
    r = await P({ acao: 'assembly', id: R1, tarefa: id }); assert.deepEqual(r.j, { pronta: false }); assert.ok(!foi.some(x => x[0] === 'DELETE')); st = 'completed'; r = await P({ acao: 'assembly', id: R1, tarefa: id });
    assert.deepEqual(r.j.falas, [{ p: '0', t: 1.2, d: 2, x: 'Hola.' }, { p: '1', t: 4, d: 1, x: 'Oi.' }, { p: '0', t: 6, d: 1, x: 'Yes.' }]); assert.equal(foi.at(-1)[0], 'DELETE'); assert.ok(!JSON.stringify(r.j).includes('segredo'));
    st = 'error'; erro = 'x'; assert.equal((await P({ acao: 'assembly', id: R1, tarefa: id })).s, 502); assert.equal(foi.at(-1)[0], 'DELETE'); const q = foi.length;
    for (const ruim of [{ audio: 'https://exemplo.com/upload/abcdefgh' }, { audio: 'https://cdn.assemblyai.com/upload/../x' }, { tarefa: '../../account' }, {}]) assert.equal((await P({ acao: 'assembly', id: R1, ...ruim })).s, 400); assert.equal(foi.length, q); assert.equal((await P({ acao: 'assembly', id: R1, tarefa: id }, {})).s, 401);
  } finally { globalThis.fetch = antes; delete process.env.ASSEMBLYAI_API_KEY; }
  assert.equal((await P({ acao: 'assembly', id: '11111111-1111-4111-8111-111111111111', tarefa: id })).s, 503);
});

// ---------- Várias gravações de outro aplicativo ----------
const FL = req('../assets/js/reunioes-fila.js'), AG = Date.parse('2026-12-31T12:00:00Z'), iso = d => (d ? new Date(d).toISOString().slice(0, 16) : null);
await t('fila: a data sai do nome do arquivo, na hora de São Paulo', () => {
  const v = x => { const r = FL.dataNome(x, AG); return r && iso(r.d) + (r.hora ? '' : ' dia'); };
  assert.equal(v('Voz 251230_140533.m4a'), '2025-12-30T17:05'); assert.equal(v('Recording_20251230_1405.m4a'), '2025-12-30T17:05'); assert.equal(v('2025-12-30 14.05.10.mp3'), '2025-12-30T17:05'); assert.equal(v('AUD-20251230-WA0003.opus'), '2025-12-30T15:00 dia'); assert.equal(v('Gravação 20260102.m4a'), '2026-01-02T15:00 dia');
  for (const x of ['Voz 001.m4a', 'Entrevista BD.m4a', 'Reunião 20271230.m4a', '20250231_101010.m4a', '11987654321.m4a', '', null]) assert.equal(v(x), null, String(x));
});
const caixa4 = (t, ...b) => { const c = Buffer.concat(b), k = Buffer.alloc(8); k.writeUInt32BE(c.length + 8); k.write(t, 4, 'latin1'); return Buffer.concat([k, c]); }, m4 = d => { const v = Buffer.alloc(100); v.writeUInt32BE(Math.round(d / 1000) + 2082844800, 4); return new Blob([caixa4('ftyp', Buffer.from('M4A isom')), caixa4('mdat', Buffer.alloc(5000)), caixa4('moov', caixa4('mvhd', v))]); };
await t('fila: a data de dentro do m4a vale mais que a do arquivo copiado', async () => {
  const d = Date.parse('2025-06-10T15:20:00Z'); assert.equal(await FL.dataMp4(m4(d), AG), d); assert.equal(await FL.dataMp4(m4(AG + 9e9), AG), null); assert.equal(await FL.dataMp4(new Blob(['texto qualquer que não é áudio nenhum']), AG), null); assert.equal(await FL.dataMp4(new Blob([]), AG), null);
  assert.equal(await FL.quando(m4(d), 'Entrevista.m4a', AG - 5000, AG), d); assert.equal(await FL.quando(m4(d), 'AUD-20250610-WA1.m4a', AG, AG), d); assert.equal(iso(await FL.quando(m4(d), 'AUD-20240101-WA1.m4a', AG, AG)), '2024-01-01T15:00'); assert.equal(await FL.quando(new Blob(['x']), 'a.mp3', AG - 7, AG), AG - 7); assert.equal(await FL.quando(new Blob(['x']), 'a.mp3', 0, AG), AG);
});
await t('fila: a mesma gravação não entra duas vezes', () => { const l = [{ inicio: '2025-06-10T15:20:00Z', duracao_s: 60 }], d = Date.parse(l[0].inicio); assert.ok(FL.jaTem(l, d + 900, 61)); assert.ok(!FL.jaTem(l, d, 90)); assert.ok(!FL.jaTem(l, d + 6e4, 60)); assert.ok(!FL.jaTem([{ ...l[0], juntou: [] }], d, 60)); });
await t('deepgram: chave comum passa pelo servidor, com o vocabulário fora do endereço', async () => {
  const antes = globalThis.fetch, foi = []; let st = 200; globalThis.fetch = (u, o) => { u = String(u); if (!u.includes('api.deepgram.com/v1/listen')) return antes(u, o); foi.push([u, o]); return Promise.resolve(new Response(JSON.stringify({ results: { utterances: [{ speaker: 1, start: 1, end: 2.5, transcript: 'Hola, tudo bem?' }] } }), { status: st })); };
  const manda = (h, c = Buffer.alloc(900)) => chama(R, { headers: { ...{ authorization: JWT }, 'content-type': 'application/octet-stream', ...h }, query: { acao: 'deepgram', id: '11111111-1111-4111-8111-111111111111', mime: 'audio/wav' }, body: c });
  try {
    let r = await manda({ 'x-vocab': encodeURIComponent(JSON.stringify(['previsão', 'Kinaxis'])) }); assert.equal(r.s, 200, JSON.stringify(r.j)); assert.deepEqual(r.j.falas, [{ p: '1', t: 1, d: 1.5, x: 'Hola, tudo bem?' }]); const q = new URL(foi[0][0]).searchParams; assert.deepEqual(q.getAll('keyterm'), ['previsão', 'Kinaxis']); assert.equal(q.get('mip_opt_out'), 'true');
    assert.equal((await manda({ 'x-vocab': '%%%' })).s, 200); st = 402; assert.deepEqual([(r = await manda({})).s, r.j.erro], [429, 'cota']); const k = foi.length; assert.equal((await manda({}, Buffer.alloc(10))).s, 400); assert.equal((await manda({ authorization: '' })).s, 401); assert.equal(foi.length, k);
  } finally { globalThis.fetch = antes; }
});

await t('som ruim: avisa voz longe, barulho e microfone morto, e fica quieto com voz boa ou sala em silêncio', () => {
  const sala = (voz, fundo, s) => { const m = T.medidor(); let r = ''; const db = d => 10 ** (d / 20) * 32767 * Math.SQRT2; for (let i = 0; i < s * 10; i++) { const a = i % 10 < 6 ? db(voz) : db(fundo), b = new Int16Array(1600); for (let k = 0; k < 1600; k++) b[k] = a * Math.sin(k / 5); r = m(b); } return r; };
  assert.equal(sala(-20, -55, 60), ''); assert.equal(sala(-28, -45, 60), ''); assert.equal(sala(-12, -17, 60), ''); assert.equal(sala(-62, -63, 60), ''); assert.equal(sala(-43, -44, 60), '');
  assert.equal(sala(-36, -43, 60), 'longe'); assert.equal(sala(-38, -41, 60), 'longe'); assert.equal(sala(-25, -29, 60), 'ruido'); assert.equal(sala(-200, -200, 60), 'morto'); assert.equal(sala(-36, -43, 24), '');
});
const NO = req('../api/noite.js'), OP = req('../assets/js/reunioes-opus.js'), PASSE_T = 'a'.repeat(64), URL_T = 'https://apezjjrpvlglaawvhqoo.supabase.co/storage/v1/object/sign/reunioes-fila/x.ogg?token=t';
async function noite(tarefa, serve, corpo = { passe: PASSE_T }) {
  const antes = globalThis.fetch, foi = []; let guardou = null; const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  const env = { ...process.env }; Object.assign(process.env, { GEMINI_API_KEY: 'g', GROQ_API_KEY: 'q', OPENROUTER_API_KEY: 'o', DEEPGRAM_API_KEY: 'd', ASSEMBLYAI_API_KEY: 'a', TAVILY_API_KEY: 't', CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), CLOUDFLARE_AI_TOKEN: 'c'.repeat(40) });
  globalThis.fetch = async (u, o) => { u = String(u); foi.push(u); if (u.endsWith('reunioes_noite_pega')) return J(tarefa); if (u.endsWith('reunioes_noite_guarda')) { guardou = JSON.parse(o.body).d; return J(true); } if (u === URL_T) return new Response(new Uint8Array(900)); if (u.includes('/upload/v1beta')) return new Response('{}', { headers: { 'x-goog-upload-url': 'https://sobe.google/x' } }); if (u === 'https://sobe.google/x') return J({ file: { uri: 'https://generativelanguage.googleapis.com/v1beta/files/abcd1234' } }); if (u.endsWith('/files/abcd1234')) return J({ state: 'ACTIVE' }); return serve(u, J); };
  const r = { h: {}, setHeader() {}, status(n) { this.n = n; return this; }, json(b) { this.b = b; } }; try { await NO({ method: 'POST', headers: {}, body: corpo }, r); } finally { globalThis.fetch = antes; for (const k in process.env) if (!(k in env)) delete process.env[k]; Object.assign(process.env, env); } return { r, foi, guardou };
}
const fora_ = /deepgram|assemblyai|tavily|openrouter|cloudflare/;
await t('noite: sem passe válido não chega ao banco nem às IAs', async () => { for (const c of [{}, { passe: 'x' }, { passe: 7 }, null]) { const x = await noite({}, () => { throw new Error('não'); }, c); assert.equal(x.r.n, 401); assert.equal(x.foi.length, 0); } const y = await noite(null, () => { throw new Error('não'); }); assert.equal(y.r.n, 401); });
await t('noite: uma parte vira texto e a resposta não mostra a conversa', async () => {
  const x = await noite({ vocab: ['Sanofi'], pares: [], parte: { url: URL_T, dur: 60, vezes: 0, groq: true } }, (u, J) => J({ candidates: [{ content: { parts: [{ text: 'Trabalho na Sanofi.', audioTranscription: { words: [{ startOffset: '1s', endOffset: '3s' }] } }] } }] }));
  assert.equal(x.guardou.via, 'g0'); assert.equal(x.guardou.falas[0].x, 'Trabalho na Sanofi.'); assert.ok(!JSON.stringify(x.r.b).includes('Sanofi')); assert.ok(x.guardou.uso.some(u => u.c.startsWith('g:')));
});
await t('noite: Google sem cota usa o Groq só quando o teto deixa, e nunca o crédito único nem o mensal', async () => {
  for (const groq of [true, false]) { const x = await noite({ parte: { url: URL_T, dur: 60, vezes: 0, groq } }, (u, J) => (u.includes('groq.com') ? J({ segments: [{ start: 0, end: 2, text: 'Olá, bom dia.' }] }) : J({ error: {} }, 429))); assert.equal(x.foi.some(u => u.includes('groq.com')), groq); assert.ok(!x.foi.some(u => fora_.test(u))); assert.equal(groq ? x.guardou.via : x.guardou.erro, groq ? 'rs' : 'cota'); }
});
await t('noite: resumo sem cota espera, sem gastar a reserva do dia', async () => { const x = await noite({ reuniao: { inicio: '2026-01-01T12:00:00Z', notas: '', nomes: {}, imagens: {}, titulo: 'Voz 1', falas: [{ n: 1, p: '1', t: 0, d: 5, x: 'Vamos revisar o forecast do mês e fechar o plano de produção na sexta.' }] } }, (u, J) => J({ error: {} }, 429)); assert.equal(x.guardou.erro, 'cota'); assert.ok(!x.foi.some(u => /groq/.test(u) || fora_.test(u)), x.foi.join(' ')); });
await t('noite: endereço de áudio de fora é recusado', async () => { const x = await noite({ parte: { url: 'https://mau.exemplo/x.ogg', dur: 60 } }, () => { throw new Error('não'); }); assert.equal(x.guardou.erro, 'audio'); assert.equal(x.foi.length, 2); });
await t('noite: só o nome inventado pelo gravador é trocado', () => { for (const s of ['Voz 251230_140533', 'AUD-20251230-WA0003', 'Gravação (12)', '2025-12-30 14.05']) assert.ok(NO.generico(s), s); for (const s of ['Entrevista Amgen', 'Voz da Bia', 'Audio aula IBP']) assert.ok(!NO.generico(s), s); });
await t('ogg: soma de verificação e contagem das páginas', () => { assert.equal(OP.crc(new TextEncoder().encode('123456789')), 0x89a1897f); const l = OP.ogg(Array(120).fill(new Uint8Array(300)), 115200); assert.equal(l.length, 5); assert.equal(l[4][5], 4); assert.equal(Number(new DataView(l[4].buffer).getBigUint64(6, true)), 115200); });
console.log(n + ' verificações certas em Reuniões.');
