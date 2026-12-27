// Atividades da Central: junta o plano do banco com o que o dono mudou na tela (texto, dia, tirar, acrescentar).
// Usado pela Central, pela TV e pelo assistente no servidor. Arquivo público e sem nenhum dado.
// Documentos: ed_<id da tarefa> guarda a mudança; tn_<número> é atividade nova, marcada como feita em x_<número>.
(function (raiz) {
  'use strict';
  const lista = v => (Array.isArray(v) ? v : []), DIA = /^\d{4}-\d\d-\d\d$/;
  function todas(D, M) {
    const o = [];
    for (const x of lista(D.dias)) lista(x.t).forEach((t, i) => {
      const id = x.d + '_' + i, e = M['ed_' + id] || {}, d = DIA.test(e.d) ? e.d : x.d;
      o.push({ id, d, t: e.t || t[0], k: t[1] || '', orig: t[0], de: x.d, guia: t[2] || null, livre: !!x.f, del: !!e.del, ed: !!(e.t || e.d || e.del), ord: d === x.d ? i : 50 + i });
    });
    for (const [k, v] of Object.entries(M)) if (/^tn_\d+$/.test(k) && v && v.t && DIA.test(v.d)) o.push({ id: 'x_' + k.slice(3), d: v.d, t: v.t, k: '', orig: v.t, de: v.d, g: v.g || '', u: /^\/reunioes\/#\/[\w/-]+$/.test(v.u) ? v.u : '', guia: null, livre: false, nova: true, del: !!v.del, ed: false, ord: 100 + (+k.slice(3) % 1e9) / 1e9 });
    return o;
  }
  const doDia = (D, M, d) => todas(D, M).filter(x => x.d === d && !x.del).sort((a, b) => a.ord - b.ord);
  // O passo a passo de uma atividade: o dela, ou o primeiro guia do banco cujo texto combina
  function guia(D, x) {
    if (x.guia) return x.guia; if (x.nova && x.u) return null; // treino em voz alta: abre direto na página dele
    for (const [re, g] of lista(D.guias)) { let r; try { r = new RegExp(re, 'i'); } catch (e) { continue; } if (r.test(x.orig || '') || r.test(x.t)) return g; }
    return null;
  }
  const C = { todas, doDia, guia };
  if (typeof module === 'object' && module.exports) module.exports = C; else raiz.CentralTarefas = C;
})(typeof window === 'undefined' ? globalThis : window);
