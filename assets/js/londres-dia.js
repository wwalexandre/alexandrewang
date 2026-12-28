// O dia da viagem em /londres: a ordem que anda menos e o plano para chuva.
// Arquivo público: não tem lugar, data nem roteiro. As contas recebem tudo da página (londres.js). Testes em tests/londres.mjs.
(() => {
  'use strict';
  const PERTO = 5, FIXO = 9; // menos de 5 min de ganho não vale mudar; mais de 9 lugares não cabem num dia
  // ---------- O caminho mais curto ----------
  // l: lugares do dia, já em ordem, com h (m manhã, t tarde, n fim do dia). O ritmo do dia não muda: continuam
  // tantos de manhã e tantos à tarde. Reserva, hora marcada e lugar já visitado ficam onde estão.
  const cabe = (x, per, det) => per === (x.h || '') || (!x.r && ((det(x) || {}).per || '').includes(per || '-'));
  const total = (l, min) => l.slice(1).reduce((a, x, i) => a + min(l[i], x), 0);
  function ordena(l, { min, det, preso }) {
    const antes = total(l, min), n = l.length; if (n < 3 || n > FIXO) return { l, antes, depois: antes, ganho: 0 };
    let m = antes, best = l; const vaga = l.map(x => x.h || ''), usado = Array(n).fill(false), at = [];
    const anda = (i, c) => {
      if (c >= m) return; if (i === n) { m = c; best = at.slice(); return; }
      for (let j = 0; j < n; j++) { const x = l[j]; if (usado[j] || (preso(x) || preso(l[i]) ? j !== i : !cabe(x, vaga[i], det))) continue;
        usado[j] = true; at[i] = x; anda(i + 1, i ? c + min(at[i - 1], x) : 0); usado[j] = false; }
    };
    anda(0, 0); const ganho = antes - m;
    return ganho >= PERTO ? { l: best.map((x, i) => ({ ...x, h: vaga[i] })), antes, depois: m, ganho } : { l, antes, depois: antes, ganho: 0 };
  }
  // ---------- A previsão ----------
  // Vem de /api/tempo, já resumida por período: a página não fala com site de fora.
  const CH = 'londres_tempo', VALE = 3 * 36e5, DIAS = 7;
  const chove = q => !!q && q.p >= 50 && q.mm >= 1;
  const guardada = () => { try { const x = JSON.parse(localStorage.getItem(CH)); return x && x.l ? x : null; } catch (e) { return null; } };
  async function previsao() {
    const g = guardada(); if (g && Date.now() - g.em < VALE) return g;
    const r = await fetch('/api/tempo', { credentials: 'omit' }); if (!r.ok) throw new Error('tempo');
    const x = await r.json(); if (!x || !Array.isArray(x.l)) throw new Error('tempo'); try { localStorage.setItem(CH, JSON.stringify(x)); } catch (e) { /* sem espaço */ } return x;
  }
  // ---------- A troca ----------
  // Lugar que chega sem ninguém dizer se é ao ar livre: o nome decide, e na dúvida não entra na troca.
  const arLivre = (x, det) => { const a = (det(x) || {}).ar; if (a === 0 || a === 1) return a; const n = (x.n || '').toLowerCase(); return /museu|museum|gallery|galeria|livraria|library|teatro|cinema/.test(n) ? 0 : /parque|jardim|mirante|feira|trilha|passeio|\bpark\b|garden|pôr do sol/.test(n) ? 1 : -1; };
  // Para cada lugar aberto num período de chuva, acha um coberto da lista. A: { dias, noDia, semDia, min, det, foi, fechado, tempo, hoje }
  function trocas(d, A) {
    const L = A.noDia(d), usados = new Set(), sai = [];
    const custo = (l, i, x) => (i ? A.min(l[i - 1], x) : 0) + (i < l.length - 1 ? A.min(x, l[i + 1]) : 0);
    L.forEach((x, i) => {
      const k = x.h || ''; if (!k || A.foi(x) || arLivre(x, A.det) !== 1 || !chove(A.tempo(d, x, k))) return;
      // fx: só acontece em dia e hora certos, então não muda de dia
      const fixo = !!x.r || !!(A.det(x) || {}).fx; let m = null; const tenta = (y, d2, l2, j) => {
        if (usados.has(y.id) || y.r || (A.det(y) || {}).fx || A.foi(y) || arLivre(y, A.det) !== 0 || !cabe(y, k, A.det) || A.fechado(y, d) || (d2 && (!cabe(x, y.h || '', A.det) || A.fechado(x, d2) || chove(A.tempo(d2, x, y.h || ''))))) return;
        const c = custo(L, i, y) - custo(L, i, x) + (d2 ? custo(l2, j, x) - custo(l2, j, y) : 40); if (c <= 60 && (!m || c < m.c)) m = { c, y, d2 };
      };
      if (!fixo) { A.dias.filter(q => q >= A.hoje && q !== d).forEach(q => { const l2 = A.noDia(q); l2.forEach((y, j) => tenta(y, q, l2, j)); }); A.semDia().forEach(y => tenta(y, '')); }
      if (m) usados.add(m.y.id); sai.push({ x, k, y: m && m.y, d2: m ? m.d2 : '', reserva: fixo });
    });
    return sai;
  }
  const api = { ordena, total, cabe, chove, previsao, guardada, arLivre, trocas, DIAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.LondresDia = api;
})();
