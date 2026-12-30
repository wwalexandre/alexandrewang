// Vigia de segurança do código do site. Roda sem internet, a cada push (GitHub Actions)
// e antes de publicar: node tests/seguranca/checar_codigo.mjs
//
// Duas camadas:
// 1) Regras fixas: se quebrar, falha na hora (segredo no repositório, cabeçalhos de
//    segurança, CSP, script de fora, base do assistente com assunto reservado, testes do chat).
// 2) Linha de base: conta pontos de risco (innerHTML, script embutido, link externo sem
//    proteção...). Pode ficar igual ou cair; se subir, falha. Assim conteúdo novo não piora
//    a segurança sem alguém ver. Se o aumento for consciente e revisado, grave a nova linha
//    de base com: node tests/seguranca/checar_codigo.mjs --gravar

import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, '..', '..');
const BASE = join(AQUI, 'linha_de_base.json');
const gravar = process.argv.includes('--gravar');

const falhas = [];
const avisos = [];
const falha = (m) => falhas.push(m);

const arquivos = execSync('git ls-files', { cwd: RAIZ, encoding: 'utf8' })
  .split('\n').filter(Boolean)
  .filter(f => !f.startsWith('tests/seguranca/'));
const ler = (f) => readFileSync(join(RAIZ, f), 'utf8');
const texto = (f) => /\.(html?|js|mjs|cjs|json|md|txt|css|py|sql|xml|csv|ya?ml|toml|env|svg)$/i.test(f) || !f.includes('.');

// ---------- 1. Segredos no repositório (ele é público) ----------
const SEGREDOS = [
  ['chave OpenRouter', /sk-or-v1-[a-f0-9]{20,}/],
  ['chave Anthropic', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['chave OpenAI', /\bsk-(proj-)?[A-Za-z0-9]{32,}/],
  ['chave Google', /AIza[0-9A-Za-z_-]{35}/],
  ['token GitHub', /\b(ghp|gho|ghs|ghu)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}/],
  ['chave secreta Supabase', /sb_secret_[A-Za-z0-9_-]{10,}/],
  ['token Hugging Face', /\bhf_[A-Za-z0-9]{30,}/],
  ['chave AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['token Slack', /xox[bpas]-[A-Za-z0-9-]{10,}/],
  ['chave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['token Vercel', /\bvercel_[A-Za-z0-9]{24,}/]
];
for (const f of arquivos) {
  if (!texto(f)) continue;
  let c; try { if (statSync(join(RAIZ, f)).size > 3e6) continue; c = ler(f); } catch { continue; }
  for (const [nome, re] of SEGREDOS) if (re.test(c)) falha(`Segredo (${nome}) no arquivo ${f}`);
  for (const jwt of c.match(/eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/g) || []) {
    try {
      const corpo = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString());
      if (corpo.role && corpo.role !== 'anon') falha(`Token com papel "${corpo.role}" no arquivo ${f}`);
    } catch {}
  }
  if (/(^|\/)\.env(\.|$)/.test(f)) falha(`Arquivo de variáveis no repositório: ${f}`);
}

// ---------- 2. Cabeçalhos de segurança e CSP (vercel.json) ----------
const vercel = JSON.parse(ler('vercel.json'));
const geral = (vercel.headers || []).find(h => h.source === '/(.*)');
const cab = Object.fromEntries((geral?.headers || []).map(h => [h.key.toLowerCase(), h.value]));
for (const k of ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy']) {
  if (!cab[k]) falha(`Falta o cabeçalho ${k} para todas as páginas no vercel.json`);
}
const csp = cab['content-security-policy'] || '';
const diretiva = (n) => (csp.split(';').map(s => s.trim()).find(s => s.startsWith(n + ' ')) || '').slice(n.length).trim();
if (!/'self'/.test(diretiva('default-src'))) falha("CSP: default-src precisa ser 'self'");
const scriptSrc = diretiva('script-src');
if (/unsafe-inline|unsafe-eval|\*|https?:/.test(scriptSrc)) falha(`CSP: script-src ficou mais aberto (${scriptSrc})`);
if (diretiva('object-src') !== "'none'") falha("CSP: object-src precisa ser 'none'");
if (diretiva('frame-ancestors') !== "'none'") falha("CSP: frame-ancestors precisa ser 'none'");
if (!diretiva('base-uri')) falha('CSP: falta base-uri');
const hostsConexao = (diretiva('connect-src').match(/https?:\/\/[^\s]+/g) || []).sort();

// Página com CSP própria: só pode abrir conexão a mais com os serviços desta lista, e nunca afrouxar script
const PROPRIA = { '/reunioes(.*)': ['https://api.deepgram.com', 'https://generativelanguage.googleapis.com', 'wss://generativelanguage.googleapis.com'], '/londres(.*)': ['https://tile.openstreetmap.org', 'https://upload.wikimedia.org', 'https://thumb.wikimedia.org'], '/treinos(.*)': ['https://tile.openstreetmap.org'] };
const SO_IMAGEM = ['/londres(.*)', '/treinos(.*)']; // mapa e, em Londres, foto do Wikimedia (OK do dono em 27/12/2026): o endereço a mais só pode valer para imagem; o resto da CSP tem de ser igual à geral
const VOZ = ['/ingles(.*)']; // treino por voz: só o microfone, só no próprio site, com a CSP geral
// Motor de transcrição sem internet: roda WebAssembly do próprio site e não abre conexão nenhuma. Vale só esta política, letra por letra
const MOTOR = ['/reunioes/motor/(.*)', "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"];
for (const h of vercel.headers || []) {
  if (h.source === '/(.*)') continue;
  const c = Object.fromEntries(h.headers.map(x => [x.key.toLowerCase(), x.value]));
  if (/microphone=\((?!\))|camera=\((?!\))|geolocation=\((?!\))/.test(c['permissions-policy'] || '') && (!(PROPRIA[h.source] || VOZ.includes(h.source)) || !/microphone=\(self\)/.test(c['permissions-policy']) || /camera=\((?!\))|geolocation=\((?!\))/.test(c['permissions-policy']))) falha(`Permissão de aparelho aberta em ${h.source}`);
  const p = c['content-security-policy']; if (!p) continue;
  if (/^default-src 'none'(; (frame-ancestors|base-uri|form-action|sandbox)( 'none')?)*;?$/.test(p.trim())) continue; // mais fechada que a geral
  if (h.source === MOTOR[0] && p === MOTOR[1]) continue;
  if (!PROPRIA[h.source]) { falha(`CSP própria não prevista em ${h.source}`); continue; }
  const d = (n, t) => (t.split(';').map(s => s.trim()).find(s => s.startsWith(n + ' ')) || '').slice(n.length).trim();
  if (d('script-src', p) !== "'self'") falha(`CSP de ${h.source}: script-src precisa ser só 'self'`);
  for (const n of ['default-src', 'object-src', 'frame-ancestors', 'base-uri', 'form-action']) if (d(n, p) !== d(n, csp)) falha(`CSP de ${h.source}: ${n} diferente da geral`);
  if (SO_IMAGEM.includes(h.source)) for (const x of p.split(';').map(s => s.trim()).filter(Boolean)) { const n = x.split(' ')[0]; if (n !== 'img-src' && n !== 'script-src' && d(n, p) !== d(n, csp)) falha(`CSP de ${h.source}: ${n} diferente da geral`); }
  for (const x of p.match(/(https?|wss?):\/\/[^\s;]+|https?:(?=[\s;])|wss?:(?=[\s;])/g) || []) if (!csp.includes(x) && !PROPRIA[h.source].includes(x)) falha(`CSP de ${h.source} passou a permitir ${x}`);
}

// ---------- 3. Páginas e scripts ----------
const paginas = arquivos.filter(f => /\.html?$/.test(f));
const scripts = arquivos.filter(f => /^assets\/js\/.*\.m?js$/.test(f) || /^(api\/|middleware\.js)/.test(f));
const conta = { innerHTML: 0, scriptEmbutido: 0, blankSemNoopener: 0, evalOuFunction: 0, documentWrite: 0, onEmbutido: 0 };
const ondeInner = {};
const hostsExternos = new Set();
for (const f of paginas) {
  const c = ler(f);
  for (const m of c.matchAll(/<script\b([^>]*)>/gi)) {
    const at = m[1];
    const src = (at.match(/\bsrc\s*=\s*["']([^"']+)/i) || [])[1];
    if (src && /^(https?:)?\/\//i.test(src)) falha(`Script de fora do site em ${f}: ${src}`);
    if (!src && !/application\/ld\+json|application\/json|importmap/i.test(at)) conta.scriptEmbutido++;
  }
  for (const m of c.matchAll(/<(iframe|img|video|audio|source|link|embed)\b[^>]*\b(?:src|href)\s*=\s*["'](https?:\/\/[^"'/]+)/gi)) hostsExternos.add(m[2].toLowerCase());
  for (const m of c.matchAll(/<a\b[^>]*target\s*=\s*["']_blank["'][^>]*>/gi)) if (!/noopener|noreferrer/i.test(m[0])) conta.blankSemNoopener++;
  if (/(href|src|action)\s*=\s*["']\s*javascript:/i.test(c)) falha(`Link javascript: em ${f}`);
  conta.onEmbutido += (c.match(/<[a-z][^>]*\son[a-z]+\s*=\s*["']/gi) || []).length;
}
for (const f of scripts) {
  const c = ler(f);
  const n = (c.match(/\.(innerHTML|outerHTML)\s*\+?=|insertAdjacentHTML\s*\(/g) || []).length;
  conta.innerHTML += n; if (n) ondeInner[f] = n;
  conta.evalOuFunction += (c.match(/\beval\s*\(|new\s+Function\s*\(/g) || []).length;
  conta.documentWrite += (c.match(/document\.write\s*\(/g) || []).length;
}

// ---------- 4. Painel fora do Google ----------
for (const f of paginas.filter(f => /^(admin|central|dados|londres|treinos|ver|reunioes)\//.test(f))) {
  if (!/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(ler(f))) falha(`Página do painel sem noindex: ${f}`);
}
if (existsSync(join(RAIZ, 'sitemap.xml')) && /\/(admin|central|dados|londres|treinos|ver|reunioes)\//.test(ler('sitemap.xml'))) falha('O sitemap lista o painel');

// ---------- 5. Base do assistente só com texto público ----------
if (existsSync(join(RAIZ, 'api/_conhecimento.js'))) {
  const bruto = ler('api/_conhecimento.js');
  const k = bruto.slice(bruto.indexOf('module.exports')).toLowerCase();
  for (const t of ['supabase', 'openrouter', 'service_role', 'sb_publishable', 'middleware', 'api/chat', 'variável de ambiente', 'variaveis de ambiente', 'migração', 'row level security', 'is_admin', '_conhecimento']) {
    if (k.includes(t)) falha(`A base do assistente fala de assunto reservado: "${t}"`);
  }
}

// ---------- 6. Testes de ataque ao chat (IA simulada, sem gastar cota) ----------
const chat = join(RAIZ, 'api', 'chat.js');
for (const t of ['chat_blindagem.js', 'chat_idioma.js']) {
  const r = spawnSync(process.execPath, [join(AQUI, t), chat], { encoding: 'utf8', timeout: 120000 });
  const saida = (r.stdout || '') + (r.stderr || '');
  if (!/tudo certo/.test(saida)) {
    const linhas = saida.split('\n').filter(l => /FALHA|falha|Error/.test(l)).slice(0, 8).join(' | ');
    falha(`Teste ${t} não passou: ${linhas || 'sem saída'}`);
  }
}

// ---------- 7. Reuniões: só serviço gratuito, segunda escuta com travas, MCP só lê ----------
const reu = spawnSync(process.execPath, [join(RAIZ, 'tests', 'reunioes.mjs')], { encoding: 'utf8', timeout: 60000 });
if (reu.status !== 0) falha(`Teste de Reuniões não passou: ${((reu.stdout || '') + (reu.stderr || '')).split('\n').filter(l => /FALHA|Error/.test(l)).slice(0, 6).join(' | ')}`);

const docs = spawnSync(process.execPath, [join(RAIZ, 'tests', 'reunioes_documento.mjs')], { encoding: 'utf8', timeout: 60000 });
if (docs.status !== 0) falha(`Teste de Documentos não passou: ${((docs.stdout || '') + (docs.stderr || '')).split('\n').filter(l => /FALHA|Error/.test(l)).slice(0, 4).join(' | ')}`);

// ---------- Linha de base ----------
const atual = { contagens: conta, hostsExternos: [...hostsExternos].sort(), hostsConexao, ondeInnerHTML: ondeInner };
if (gravar) {
  writeFileSync(BASE, JSON.stringify(atual, null, 2) + '\n');
  console.log('Linha de base gravada.');
} else if (existsSync(BASE)) {
  const b = JSON.parse(readFileSync(BASE, 'utf8'));
  const nomes = {
    innerHTML: 'trechos que montam HTML por código (innerHTML)', scriptEmbutido: 'scripts embutidos nas páginas',
    blankSemNoopener: 'links que abrem nova aba sem proteção', evalOuFunction: 'uso de eval/new Function',
    documentWrite: 'uso de document.write', onEmbutido: 'eventos embutidos no HTML (onclick=...)'
  };
  for (const [k, v] of Object.entries(conta)) {
    const antes = b.contagens?.[k] ?? 0;
    if (v > antes) falha(`Piorou: ${nomes[k]} subiu de ${antes} para ${v}`);
    else if (v < antes) avisos.push(`Melhorou: ${nomes[k]} caiu de ${antes} para ${v} (grave a nova linha de base)`);
  }
  for (const h of atual.hostsExternos) if (!(b.hostsExternos || []).includes(h)) falha(`Página passou a carregar algo de outro site: ${h}`);
  for (const h of hostsConexao) if (!(b.hostsConexao || []).includes(h)) falha(`CSP passou a permitir conexão com outro site: ${h}`);
} else {
  avisos.push('Sem linha de base ainda: rode com --gravar');
}

// ---------- Resultado ----------
for (const a of avisos) console.log('aviso  ' + a);
if (falhas.length) {
  for (const m of falhas) console.log('FALHA  ' + m);
  console.log(`\n${falhas.length} problema(s) de segurança.`);
  process.exit(1);
}
console.log(`Segurança do código: tudo certo (${arquivos.length} arquivos, ${paginas.length} páginas).`);
