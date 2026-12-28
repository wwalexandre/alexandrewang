// Atividades da Central: junta o plano do banco com o que o dono mudou na tela (texto, dia, tirar, acrescentar).
// Usado pela Central, pela TV e pelo assistente no servidor. Arquivo público e sem nenhum dado.
// Concluída guarda o próprio nome (t): se o plano mudar ou perder a tarefa, ela continua concluída e com o nome certo.
// Documentos: ed_<id da tarefa> guarda a mudança; tn_<número> é atividade nova, marcada como feita em x_<número>.
(function (raiz) {
  'use strict';
  const lista = v => (Array.isArray(v) ? v : []), DIA = /^\d{4}-\d\d-\d\d$/, TAR = /^(\d{4}-\d\d-\d\d|x)_\d+$/;
  const feita = v => !!(v && v.ok && typeof v.t === 'string' && v.t);
  function todas(D, M) {
    const o = [];
    for (const x of lista(D.dias)) lista(x.t).forEach((t, i) => {
      const id = x.d + '_' + i, e = M['ed_' + id] || {}, d = DIA.test(e.d) ? e.d : x.d;
      o.push({ id, d, t: feita(M[id]) ? M[id].t : e.t || t[0], k: t[1] || '', orig: t[0], de: x.d, guia: t[2] || null, livre: !!x.f, del: !!e.del, ed: !!(e.t || e.d || e.del), ord: d === x.d ? i : 50 + i });
    });
    for (const [k, v] of Object.entries(M)) if (/^tn_\d+$/.test(k) && v && v.t && DIA.test(v.d)) o.push({ id: 'x_' + k.slice(3), d: v.d, t: v.t, k: '', orig: v.t, de: v.d, g: v.g || '', u: /^\/reunioes\/#\/[\w/-]+$/.test(v.u) ? v.u : '', guia: null, livre: false, nova: true, del: !!v.del, ed: false, ord: 100 + (+k.slice(3) % 1e9) / 1e9 });
    const tem = new Set(o.map(x => x.id));
    for (const [k, v] of Object.entries(M)) if (feita(v) && TAR.test(k) && !tem.has(k)) { const d = k[0] === 'x' ? (DIA.test(v.at) ? v.at : '') : k.slice(0, 10); if (d) o.push({ id: k, d, t: v.t, k: '', orig: v.t, de: d, guia: null, livre: false, saiu: true, del: false, ed: false, ord: 200 }); }
    return o;
  }
  // Põe o nome da tarefa na marca de concluída, na hora de gravar
  const comNome = (D, M, id, v) => { if (!v || !v.ok || v.t || !TAR.test(id)) return v; const x = todas(D, M).find(y => y.id === id); return x ? { ...v, t: String(x.t).slice(0, 300) } : v; };
  const doDia = (D, M, d) => todas(D, M).filter(x => x.d === d && !x.del).sort((a, b) => a.ord - b.ord);
  // O passo a passo de uma atividade: o dela, ou o primeiro guia do banco cujo texto combina
  function guia(D, x) {
    if (x.guia) return x.guia; if (x.nova && x.u) return null; // treino em voz alta: abre direto na página dele
    for (const [re, g] of lista(D.guias)) { let r; try { r = new RegExp(re, 'i'); } catch (e) { continue; } if (r.test(x.orig || '') || r.test(x.t)) return g; }
    return null;
  }
  const C = { todas, doDia, guia, comNome };
  if (typeof module === 'object' && module.exports) module.exports = C; else raiz.CentralTarefas = C;
})(typeof window === 'undefined' ? globalThis : window);
