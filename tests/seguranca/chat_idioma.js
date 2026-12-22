// Testa idioma, busca de trechos e a corrida OpenRouter x Gemini com IAs simuladas.
const espera = (ms, sinal) => new Promise((ok, falha) => {
  const t = setTimeout(ok, ms);
  if (sinal) sinal.addEventListener('abort', () => { clearTimeout(t); const e = new Error('abort'); e.name = 'AbortError'; falha(e); });
});
let cena = {}, visto = {};
global.fetch = async (url, op) => {
  const r = (s, c) => ({ ok: s < 400, status: s, json: async () => c, text: async () => '' });
  if (url.includes('supabase')) return r(200, true);
  const corpo = JSON.parse(op.body);
  if (url.includes('openrouter')) {
    visto.or = corpo; const c = cena.or || {};
    await espera(c.ms || 10, op.signal);
    if (c.status) return r(c.status, {});
    return r(200, { choices: [{ message: { content: c.texto } }] });
  }
  visto.g = corpo; const c = cena.g || {};
  await espera(c.ms || 10, op.signal);
  if (c.status) return r(c.status, {});
  return r(200, { output_text: c.texto });
};
process.env.OPENROUTER_API_KEY = 'x'; process.env.GEMINI_API_KEY = 'y';
console.error = () => {}; const log = console.log; const logs = []; console.log = m => logs.push(m);
const h = require(process.argv[2]);
let rede = 0;
const pedir = (pergunta, idioma, pagina) => new Promise(res => {
  visto = {}; const t0 = Date.now(); let st = 200;
  h({ method: 'POST', headers: { origin: 'https://alexandrewang.vercel.app', 'x-forwarded-for': '10.1.0.' + (++rede) },
      body: { pergunta, historico: [], idioma, pagina } },
    { setHeader() {}, status(s) { st = s; return this; }, json(j) { res({ st, j, ms: Date.now() - t0, ia: logs[logs.length - 1] }); } });
});
const EN = 'He works with demand planning, S&OP and analytics in the pharmaceutical industry, and he has built several projects with Power BI.';
const PT = 'Ele trabalha com planejamento de demanda, S&OP e analytics na indústria farmacêutica, e tem vários projetos com Power BI.';
(async () => {
  let falhas = 0;
  const conferir = (nome, ok, extra) => { if (!ok) falhas++; log((ok ? 'ok   ' : 'FALHA') + ' ' + nome + (extra ? ' (' + extra + ')' : '')); };

  cena = { or: { texto: EN, ms: 50 }, g: { texto: EN } };
  let r = await pedir('What does he do in supply chain?', 'pt');
  conferir('pergunta em inglês numa página em português vira resposta em inglês', r.j.resposta === EN, r.ia);
  conferir('instrução de inglês no sistema e no fim da pergunta', /ANSWER LANGUAGE: English/.test(visto.or.messages[0].content) && /Answer in English only/.test(visto.or.messages[1].content));
  conferir('material só com trechos em inglês do site', !/Idioma: pt|Experiência|Trajetória/.test(visto.or.messages[0].content.split('MATERIAL:')[1].split('### ').slice(1).join('')) , '');
  conferir('sistema pequeno (antes ~130 mil caracteres)', visto.or.messages[0].content.length < 22000, visto.or.messages[0].content.length + ' caracteres');
  conferir('Gemini nem é chamado quando a NVIDIA responde rápido', !visto.g);

  cena = { or: { texto: PT, ms: 50 }, g: { texto: EN, ms: 50 } };
  r = await pedir('Which certifications does he have?', 'en');
  conferir('NVIDIA respondeu em português: vale a do Gemini, em inglês', r.j.resposta === EN, r.ia);

  cena = { or: { texto: EN, ms: 9000 }, g: { texto: EN, ms: 300 } };
  r = await pedir('Where did he study?', 'en');
  conferir('NVIDIA lenta: Gemini entra aos 6 s e responde', r.j.resposta === EN && r.ms < 7500, r.ms + ' ms, ' + r.ia);

  cena = { or: { status: 429 }, g: { texto: PT, ms: 100 } };
  r = await pedir('Quais projetos ele tem de Power BI?', 'pt');
  conferir('NVIDIA sem cota: Gemini na hora', r.j.resposta === PT && r.ms < 1500, r.ms + ' ms');

  cena = { or: { status: 500 }, g: { status: 429 } };
  r = await pedir('Quais projetos ele tem de Power BI?', 'pt');
  conferir('as duas fora: aviso de cota', r.st === 429 && r.j.erro === 'cota');

  cena = { or: { texto: EN, ms: 30000 }, g: { texto: EN, ms: 30000 } };
  r = await pedir('Where did he work?', 'en');
  conferir('as duas travadas: aviso de demora em até 20 s', r.st === 504 && r.ms < 21000, r.ms + ' ms');

  cena = { or: { texto: EN, ms: 50 }, g: { texto: EN } };
  r = await pedir('Power BI', 'en');
  conferir('pergunta sem idioma claro usa o idioma da página (en)', r.j.resposta === EN);

  cena = { or: { texto: PT, ms: 50 }, g: { texto: PT } };
  r = await pedir('Resuma este projeto em 3 linhas', 'pt', { caminho: '/projetos/automacoes.html', titulo: 'Automações com Power Automate', tipo: 'projeto' });
  const mat = visto.or.messages[0].content.split('MATERIAL:')[1];
  conferir('página atual entra no material', /Automações com Power Automate\nEndereço: https:\/\/alexandrewang.vercel.app\/projetos\/automacoes.html/.test(mat));

  cena = { or: { texto: EN, ms: 50 }, g: { texto: EN } };
  r = await pedir('Summarize this project', 'en', { caminho: '/projetos/automacoes-en.html', titulo: 'Power Automate Flows', tipo: 'projeto' });
  conferir('página em inglês entra no material em inglês', /projetos\/automacoes-en\.html/.test(visto.or.messages[0].content.split('MATERIAL:')[1]));

  log(falhas ? falhas + ' falha(s)' : 'tudo certo');
  process.exit(0);
})();
