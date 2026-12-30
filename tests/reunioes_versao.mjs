// Versão do modo offline de /reunioes: muda sozinha quando muda qualquer arquivo da página.
// Uso: node tests/reunioes_versao.mjs, antes de publicar. O teste de Reuniões avisa se faltou.
import { readFileSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url';
const R = new URL('../', import.meta.url), SW = new URL('reunioes/sw.js', R), le = () => readFileSync(SW, 'utf8');
export const fs = { readFileSync };
export const lista = () => [...le().match(/B = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
export const gravada = () => le().match(/C = 'reunioes-([0-9a-f]{12})'/)[1];
export function conta() {
  const h = createHash('sha256');
  for (const u of lista()) { const b = readFileSync(new URL('.' + (u.endsWith('/') ? u + 'index.html' : u), R)); h.update(u).update(/\.(png|woff2|ttf)$/.test(u) ? b : b.toString('utf8').replace(/\r\n/g, '\n')); }
  return h.digest('hex').slice(0, 12);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { writeFileSync(SW, le().replace(/reunioes-[0-9a-f]{12}/, 'reunioes-' + conta())); console.log('versão ' + gravada()); }
