// Gera assets/js/pcp-contornos.js com os contornos reais do mapa 3D, simplificados para o site:
// - TERRA e AGUA: a terra do mundo (Natural Earth 1:110m, domínio público), para os pontos do nível Mundo;
// - UF_CONTORNO, DIVISAS, BRASIL e BRASIL_ILHAS: os 27 estados (IBGE, malha de qualidade mínima), a placa do Brasil
//   e as linhas entre estados. A simplificação é feita por trecho de divisa, então dois estados vizinhos continuam
//   com a mesma linha, sem buraco nem sobreposição;
// - FRONTEIRAS: as fronteiras entre países da América do Sul (Natural Earth), para o nível Brasil.
//
// Uso (os arquivos baixados ficam fora do repositório):
//   node scripts/gerar_contornos.mjs --terra <ne_110m_land.geojson> --fronteiras <ne_110m_admin_0_boundary_lines_land.geojson> --uf <malha do IBGE>
import { readFileSync, writeFileSync } from 'node:fs';

const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const ler = k => { const f = arg(k); if (!f) { console.error('falta --' + k); process.exit(1); } return JSON.parse(readFileSync(f, 'utf8')); };
const terra = ler('terra'), fronteiras = ler('fronteiras'), ibge = ler('uf');

// caixa do nível Brasil (a mesma de mapa-rede-cena.js)
const CAIXA_BR = [-82, -40, -27, 9];
const SIGLA = { 11: 'RO', 12: 'AC', 13: 'AM', 14: 'RR', 15: 'PA', 16: 'AP', 17: 'TO', 21: 'MA', 22: 'PI', 23: 'CE', 24: 'RN', 25: 'PB', 26: 'PE', 27: 'AL', 28: 'SE', 29: 'BA', 31: 'MG', 32: 'ES', 33: 'RJ', 35: 'SP', 41: 'PR', 42: 'SC', 43: 'RS', 50: 'MS', 51: 'MT', 52: 'GO', 53: 'DF' };

// ---------------------------------------------------------------- utilidades
const r2 = v => Math.round(v * 100) / 100;
const semFecho = anel => { const a = anel.slice(); const p = a[0], u = a[a.length - 1]; if (p[0] === u[0] && p[1] === u[1]) a.pop(); return a; };
const area = anel => { let s = 0; for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) s += (anel[j][0] - anel[i][0]) * (anel[j][1] + anel[i][1]); return s / 2; };
function distSeg(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
// Douglas-Peucker numa linha aberta (mantém as pontas)
function dp(pts, tol) {
  if (pts.length < 3) return pts.slice();
  const manter = new Uint8Array(pts.length); manter[0] = manter[pts.length - 1] = 1;
  const pilha = [[0, pts.length - 1]];
  while (pilha.length) {
    const [i, j] = pilha.pop(); let dm = 0, k = -1;
    for (let m = i + 1; m < j; m++) { const d = distSeg(pts[m], pts[i], pts[j]); if (d > dm) { dm = d; k = m; } }
    if (dm > tol) { manter[k] = 1; pilha.push([i, k], [k, j]); }
  }
  return pts.filter((_, i) => manter[i]);
}
// anel fechado: começa no ponto mais distante do primeiro, para não perder a forma
function dpAnel(anel, tol) {
  const a = semFecho(anel); if (a.length < 4) return a;
  let k = 0, dm = 0; a.forEach((p, i) => { const d = Math.hypot(p[0] - a[0][0], p[1] - a[0][1]); if (d > dm) { dm = d; k = i; } });
  const ida = dp(a.slice(0, k + 1), tol), volta = dp([...a.slice(k), a[0]], tol);
  return [...ida, ...volta.slice(1, -1)];
}
const arred = anel => { const o = []; anel.forEach(([x, y]) => { const p = [r2(x), r2(y)]; const u = o[o.length - 1]; if (!u || u[0] !== p[0] || u[1] !== p[1]) o.push(p); }); if (o.length > 1 && o[0][0] === o[o.length - 1][0] && o[0][1] === o[o.length - 1][1]) o.pop(); return o; };

// ---------------------------------------------------------------- mundo: terra e mares fechados
const TERRA = [], AGUA = [];
for (const f of terra.features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const [ext, ...buracos] of polys) {
    if (Math.abs(area(semFecho(ext))) < 1.2) continue;           // ilhas menores que um ponto do mapa
    const a = arred(dpAnel(ext, 0.18)); if (a.length >= 4) TERRA.push(a);
    buracos.forEach(b => { if (Math.abs(area(semFecho(b))) >= 1.2) { const h = arred(dpAnel(b, 0.18)); if (h.length >= 4) AGUA.push(h); } });
  }
}

// ---------------------------------------------------------------- estados, com a mesma linha nos dois lados da divisa
const chave = p => p[0].toFixed(4) + ',' + p[1].toFixed(4);
const estados = [];                              // { uf, aneis: [[p...]] } (o primeiro anel de cada polígono é o externo)
for (const f of ibge.features) {
  const uf = SIGLA[f.properties.codarea]; if (!uf) throw new Error('código sem sigla: ' + f.properties.codarea);
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  estados.push({ uf, polys: polys.map(p => p.map(semFecho)) });
}
// vizinhos de cada vértice: quem não tem exatamente 2 é uma junção (fim de um trecho de divisa ou de litoral)
const viz = new Map();
const ligar = (a, b) => { const ka = chave(a), kb = chave(b); if (!viz.has(ka)) viz.set(ka, new Set()); if (!viz.has(kb)) viz.set(kb, new Set()); viz.get(ka).add(kb); viz.get(kb).add(ka); };
estados.forEach(e => e.polys.forEach(p => p.forEach(a => a.forEach((pt, i) => ligar(pt, a[(i + 1) % a.length])))));
const fixo = k => viz.get(k).size !== 2;
const cache = new Map();
function trecho(pts, tol) {
  const ks = pts.map(chave), ida = ks.join(';'), volta = [...ks].reverse().join(';');
  const canon = ida <= volta ? ida : volta;
  if (!cache.has(canon)) cache.set(canon, dp(ida <= volta ? pts : [...pts].reverse(), tol));
  const r = cache.get(canon);
  return ida <= volta ? r : [...r].reverse();
}
const TOL_UF = 0.035;
function simplAnel(a) {
  const ks = a.map(chave);
  let ini = ks.findIndex(fixo);
  if (ini < 0) {
    // anel sem junção (ilha ou o DF dentro de GO): fixa o menor vértice e o mais distante dele, iguais nos dois lados
    ini = ks.indexOf([...ks].sort()[0]);
    const rot = [...a.slice(ini), ...a.slice(0, ini)];
    let k = 0, dm = 0; rot.forEach((p, i) => { const d = Math.hypot(p[0] - rot[0][0], p[1] - rot[0][1]); if (d > dm) { dm = d; k = i; } });
    return [...trecho(rot.slice(0, k + 1), TOL_UF), ...trecho([...rot.slice(k), rot[0]], TOL_UF).slice(1, -1)];
  }
  const rot = [...a.slice(ini), ...a.slice(0, ini), a[ini]], out = [rot[0]];
  let i0 = 0;
  for (let i = 1; i < rot.length; i++) if (i === rot.length - 1 || fixo(chave(rot[i]))) { out.push(...trecho(rot.slice(i0, i + 1), TOL_UF).slice(1)); i0 = i; }
  out.pop();
  return out;
}
const UF_CONTORNO = {};
estados.forEach(e => {
  UF_CONTORNO[e.uf] = e.polys.map(p => p.map(a => arred(simplAnel(a))).filter(a => a.length >= 3))
    .filter(p => p.length && (Math.abs(area(p[0])) > 0.02 || e.uf === 'DF'));
});
// arestas depois de simplificar: as que aparecem uma vez são o contorno do Brasil, as que aparecem duas são divisas
const arestas = new Map();
Object.values(UF_CONTORNO).forEach(polys => polys.forEach(p => p.forEach(a => a.forEach((pt, i) => {
  const b = a[(i + 1) % a.length], ka = pt.join(','), kb = b.join(','), k = ka < kb ? ka + '|' + kb : kb + '|' + ka;
  const x = arestas.get(k) || { a: pt, b, n: 0 }; x.n++; arestas.set(k, x);
}))));
const contagem = [...arestas.values()].reduce((c, x) => { c[x.n] = (c[x.n] || 0) + 1; return c; }, {});
if (Object.keys(contagem).some(n => n !== '1' && n !== '2')) throw new Error('aresta usada mais de 2 vezes: ' + JSON.stringify(contagem));
// encadeia segmentos em linhas (para o contorno, anéis; para as divisas, linhas abertas)
function encadear(segs, fechar) {
  const por = new Map(), usado = new Set();
  const add = (k, i) => { if (!por.has(k)) por.set(k, []); por.get(k).push(i); };
  segs.forEach((s, i) => { add(s.a.join(','), i); add(s.b.join(','), i); });
  const linhas = [];
  const andar = (ini, i) => {
    const l = [ini]; let ponta = ini;
    while (i != null && !usado.has(i)) {
      usado.add(i); const s = segs[i], prox = s.a.join(',') === ponta.join(',') ? s.b : s.a;
      l.push(prox); ponta = prox;
      const k = prox.join(','), cand = (por.get(k) || []).filter(j => !usado.has(j));
      i = fechar || por.get(k).length === 2 ? cand[0] : null;  // nas divisas, para nas junções
    }
    return l;
  };
  if (!fechar) {
    // começa pelas pontas (vértices onde não passam exatamente 2 segmentos)
    for (const [k, is] of por) if (is.length !== 2) is.forEach(i => { if (!usado.has(i)) linhas.push(andar(k.split(',').map(Number), i)); });
  }
  segs.forEach((s, i) => { if (!usado.has(i)) linhas.push(andar(s.a, i)); });
  return linhas.map(l => { if (fechar && l.length > 1 && l[0].join() === l[l.length - 1].join()) l.pop(); return l; });
}
const aneis = encadear([...arestas.values()].filter(x => x.n === 1), true).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
const BRASIL = aneis[0], BRASIL_ILHAS = aneis.slice(1).filter(a => Math.abs(area(a)) > 0.05);
const DIVISAS = encadear([...arestas.values()].filter(x => x.n === 2), false);

// ---------------------------------------------------------------- fronteiras da América do Sul
const naCaixa = ([x, y]) => x >= CAIXA_BR[0] && x <= CAIXA_BR[2] && y >= CAIXA_BR[1] && y <= CAIXA_BR[3];
const FRONTEIRAS = [];
for (const f of fronteiras.features) {
  const linhas = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
  linhas.forEach(l => { if (l.some(naCaixa)) { const s = arred(dp(l, 0.04)); if (s.length >= 2) FRONTEIRAS.push(s); } });
}

// ---------------------------------------------------------------- saída compacta: centésimos de grau, em diferenças
function cod(l) { const o = []; let px = 0, py = 0; l.forEach(([x, y]) => { const ix = Math.round(x * 100), iy = Math.round(y * 100); o.push(ix - px, iy - py); px = ix; py = iy; }); return o.join(','); }
const lst = ls => '[' + ls.map(l => '"' + cod(l) + '"').join(',') + ']';
const pontos = ls => ls.reduce((s, l) => s + l.length, 0);
const texto = `// Gerado por scripts/gerar_contornos.mjs: não edite à mão.
// Fontes: Natural Earth 1:110m (terra e fronteiras, domínio público, naturalearthdata.com) e IBGE, malha dos estados
// em qualidade mínima (servicodados.ibge.gov.br). Simplificados para o site. Cada linha é uma lista de longitude e
// latitude em centésimos de grau, o primeiro ponto inteiro e os outros como diferença do anterior.
const dec = s => { const n = s.split(',').map(Number), o = []; let x = 0, y = 0; for (let i = 0; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; o.push([x / 100, y / 100]); } return o; };
const lista = a => a.map(dec);
export const TERRA = lista(${lst(TERRA)});
export const AGUA = lista(${lst(AGUA)});
export const BRASIL = dec(${JSON.stringify(cod(BRASIL))});
export const BRASIL_ILHAS = lista(${lst(BRASIL_ILHAS)});
export const DIVISAS = lista(${lst(DIVISAS)});
export const FRONTEIRAS = lista(${lst(FRONTEIRAS)});
export const UF_CONTORNO = {${Object.entries(UF_CONTORNO).map(([uf, polys]) => uf + ':[' + polys.map(p => 'lista(' + lst(p) + ')').join(',') + ']').join(',')}};
export const FONTES = { pt: 'Contornos: Natural Earth (domínio público) e IBGE, malha dos estados.', en: 'Outlines: Natural Earth (public domain) and IBGE state boundaries.' };
`;
writeFileSync(new URL('../assets/js/pcp-contornos.js', import.meta.url), texto);
console.log('terra', TERRA.length, 'anéis', pontos(TERRA), 'pontos; água', AGUA.length);
console.log('estados', Object.keys(UF_CONTORNO).length, 'pontos', Object.values(UF_CONTORNO).flat(3).length, '; Brasil', BRASIL.length, 'pontos, ilhas', BRASIL_ILHAS.length, '; divisas', DIVISAS.length, 'linhas', pontos(DIVISAS), 'pontos; arestas', JSON.stringify(contagem));
console.log('fronteiras', FRONTEIRAS.length, 'linhas', pontos(FRONTEIRAS), 'pontos');
console.log('pcp-contornos.js:', Math.round(texto.length / 1024), 'KB');
