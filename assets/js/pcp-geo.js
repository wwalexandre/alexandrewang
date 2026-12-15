// Geografia do mapa 3D, sem DOM (testada em scripts/testar_mapa_pcp.mjs): contornos reais (pcp-contornos.js, gerado
// por scripts/gerar_contornos.mjs), teste de ponto dentro de polígono, terra ou mar, estado de um ponto e as rotas
// pelo mar, com pontos de passagem para não cortar continente.
import { TERRA, AGUA, BRASIL, BRASIL_ILHAS, UF_CONTORNO, DIVISAS, FRONTEIRAS, FONTES } from './pcp-contornos.js';
export { TERRA, AGUA, BRASIL, BRASIL_ILHAS, UF_CONTORNO, DIVISAS, FRONTEIRAS, FONTES };

export function dentro(lon, lat, poli) {
  let d = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    const [xi, yi] = poli[i], [xj, yj] = poli[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) d = !d;
  }
  return d;
}
const caixaPoli = p => p.reduce((c, [x, y]) => [Math.min(c[0], x), Math.min(c[1], y), Math.max(c[2], x), Math.max(c[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
const TERRA_CX = TERRA.map(caixaPoli), AGUA_CX = AGUA.map(caixaPoli);
const naCaixa = (c, lon, lat) => lon >= c[0] && lon <= c[2] && lat >= c[1] && lat <= c[3];
export function eTerra(lon, lat) {
  if (AGUA.some((p, i) => naCaixa(AGUA_CX[i], lon, lat) && dentro(lon, lat, p))) return false;
  return TERRA.some((p, i) => naCaixa(TERRA_CX[i], lon, lat) && dentro(lon, lat, p));
}
export const noBrasil = (lon, lat) => dentro(lon, lat, BRASIL) || BRASIL_ILHAS.some(a => dentro(lon, lat, a));
// polígono com buracos: dentro do externo e fora dos outros
const noPoligono = (lon, lat, [ext, ...buracos]) => dentro(lon, lat, ext) && !buracos.some(b => dentro(lon, lat, b));
const UF_CX = Object.fromEntries(Object.entries(UF_CONTORNO).map(([uf, ps]) => [uf, caixaPoli(ps.map(p => p[0]).flat())]));
export function ufEm(lon, lat) {
  for (const [uf, ps] of Object.entries(UF_CONTORNO)) if (naCaixa(UF_CX[uf], lon, lat) && ps.some(p => noPoligono(lon, lat, p))) return uf;
  return null;
}

// o Amazonas, da foz até Manaus (por onde sobe a cabotagem)
export const AMAZONAS = [[-50.2, 0.1], [-51.5, -1.2], [-52.6, -1.8], [-54.7, -2.4], [-56.5, -2.6], [-58.4, -3.1], [-60.03, -3.14]];
// rotas pelo mar, com pontos de passagem para não cortar continente
export const PASSAGEM = {
  'r-eu-mar': [[4.4, 51.2], [2.5, 51.4], [1.2, 50.8], [-1, 50.2], [-5.5, 49.2], [-10, 46], [-12, 40], [-15, 31], [-20, 20], [-27, 10], [-31, 0], [-33, -10], [-38, -20], [-46.3, -24]],
  'r-as-mar': [[120.6, 31.3], [122.5, 30.5], [123, 27], [120, 22.5], [115, 17], [110, 10], [106, 4], [104.3, 1.2], [100.5, 3.5], [97, 6], [90, 5.5], [80, 5], [70, -2], [60, -12], [50, -25], [40, -33], [30, -36.5], [18, -36], [5, -31], [-15, -28], [-35, -26], [-46.3, -24]],
  'd-santos-manaus': [[-46.3, -24], [-44, -24.6], [-41, -23.3], [-39.6, -20.5], [-38.2, -16], [-37.6, -12.5], [-34.5, -8.5], [-34.3, -5.5], [-37, -4], [-40, -2.5], [-44, -1.6], [-47.5, -0.2], [-49.6, 0.3], ...AMAZONAS.slice(1)],
  'd-santos-suape': [[-46.3, -24], [-44, -24.6], [-41, -23.3], [-39.6, -20.5], [-38.2, -16], [-37.6, -12.5], [-34.6, -8.5], [-34.96, -8.39]]
};
