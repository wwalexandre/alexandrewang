// Turno da madrugada: o banco chama de 2 em 2 minutos e cada chamada faz uma tarefa, uma parte de áudio ou um resumo.
// Quem chama traz um passe de uso único. Só o banco sabe se ele vale, e ele só grava na tarefa que abriu.
const R = require('./reuniao.js'), T = require('../assets/js/reunioes-texto.js');
const SB_URL = 'https://apezjjrpvlglaawvhqoo.supabase.co', SB_KEY = 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', FILA = SB_URL + '/storage/v1/object/sign/reunioes-fila/';
// Só entra o que renova todo dia. Fora de propósito: Deepgram e AssemblyAI (crédito único), Tavily (mensal), OpenRouter e Cloudflare (reserva do seu dia)
const PASSE = /^[0-9a-f]{64}$/, lista = v => (Array.isArray(v) ? v : []);
const banco = async (f, corpo) => { const r = await fetch(SB_URL + '/rest/v1/rpc/' + f, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('banco'); return r.json(); };

async function ouve(p, vocab, t0) {
  if (typeof p.url !== 'string' || !p.url.startsWith(FILA)) throw new Error('audio');
  const a = await fetch(p.url, { signal: AbortSignal.timeout(12000) }); if (!a.ok) throw new Error('audio'); const som = Buffer.from(await a.arrayBuffer()), mime = 'audio/ogg'; let uri = '', erro = null, cota = 0;
  const google = via => async () => {
    if (!uri) { const { url } = await R.subir({ id: 1, mime, tamanho: som.length, origem: 'https://alexandrewang.vercel.app' }), e = await fetch(url, { method: 'POST', headers: { 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' }, body: som, signal: AbortSignal.timeout(12000) }); if (!e.ok) throw new Error('servico'); uri = (await e.json()).file.uri; }
    return (await R.transcrever({ uri, mime, vocab, via, idiomas: ['pt-BR', 'en-US', 'es-419'] })).falas;
  };
  const fila = [['g0', google(0)], ['g2', google(2)], ['g1', google(1)]]; if (p.groq === true) fila.push(['rs', async () => (await R.reserva({ mime, dur: p.dur, so: 'groq' }, som)).falas]);
  // Na segunda tentativa começa pelo serviço seguinte
  const ordem = fila.map((_, i) => fila[(i + (+p.vezes || 0)) % fila.length]);
  for (const [via, f] of ordem) { if (Date.now() - t0 > 15000) break; try { return { via, falas: T.emenda(T.ajusta(await f(), +p.dur)) }; } catch (e) { if (e.message === 'cota') cota++; else erro = e; } }
  throw erro || new Error(cota ? 'cota' : 'tempo');
}
// Nome que o gravador inventou ("Voz 251230_140533") não ajuda a achar depois: vale o título do resumo
const generico = t => /^(voz|voice|grava[cç][aã]o|recording|record|aud|audio|áudio|nova grava[cç][aã]o|new recording|rec)?[\s_\-().\d]*(wa\d+)?$/i.test(String(t || ''));
async function resume(m, vocab) {
  try { const j = await R.resumir(m, { vocab, via: 'google' }); return { resumo: j.resumo, nomes: j.nomes, ...(generico(m.titulo) && j.resumo.titulo ? { titulo: j.resumo.titulo } : {}) }; } catch (e) { throw e.message === 'servico' ? new Error('cota') : e; } // serviço cheio também espera, sem contar como falha
}
async function faz(t, t0) {
  const vocab = [...new Set([...lista(t.vocab), ...lista(t.aprendidos)])].slice(0, 300);
  if (t.parte) { const { via, falas } = await ouve(t.parte, vocab, t0); return { via, falas: T.corrige(falas.map(f => ({ ...f, x: T.grafia(f.x) })), lista(t.pares)).falas }; }
  return resume(t.reuniao, vocab);
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method !== 'POST') return res.status(405).json({ erro: 'metodo' });
  let b = req.body; if (typeof b === 'string') try { b = JSON.parse(b.slice(0, 500)); } catch (e) { b = null; } const passe = b && b.passe;
  if (typeof passe !== 'string' || !PASSE.test(passe)) return res.status(401).json({ erro: 'passe' });
  const t0 = Date.now(); let t; try { t = await banco('reunioes_noite_pega', { passe }); } catch (e) { return res.status(502).json({ erro: 'banco' }); }
  if (!t) return res.status(401).json({ erro: 'passe' }); if (!t.parte && !t.reuniao) return res.status(200).json({ ok: true, fez: 'nada' });
  let d; const uso = await R.comConta(async () => { try { d = await faz(t, t0); } catch (e) { d = { erro: /^(cota|tempo|servico|audio|vazia|desligado)$/.test(e && e.message) ? e.message : 'erro' }; console.error('noite', d.erro, e && e.name); } });
  try { const g = await banco('reunioes_noite_guarda', { passe, d: { ...d, uso } }); return res.status(200).json({ ok: g === true && !d.erro, fez: t.parte ? 'parte' : 'resumo', ...(d.erro ? { erro: d.erro } : { via: d.via }) }); } catch (e) { console.error('noite guarda', e && e.message); return res.status(502).json({ erro: 'banco' }); }
};
module.exports.config = { maxDuration: 60 };
module.exports.generico = generico;
