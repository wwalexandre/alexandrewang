// O que não foi feito não se acumula: uma vez por dia, a Central passa cada atividade atrasada para um dia com tempo.
// Regras: uma atrasada por dia; respeita o tempo livre; não passa da data da meta; repetida não acumula;
// o que tem hora marcada não muda sozinho; depois de três mudanças, quem decide é o dono. Sem nenhum dado aqui.
(function (raiz) {
  'use strict';
  const TETO = 150, LEVE = 90, DIAS = 21, N = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\d+/g, '').trim();
  const marcada = t => /^(entrevista|prova|evento|reuni[ãa]o|consulta)\b/i.test(t) || /\b[àa]s \d{1,2}\b/i.test(t);
  // o: { hoje, tudo, fora(id), parado(d), livre(d), soma(d,n), prazo(x), mudou(x), leve }
  function rola(o) {
    const r = { mover: [], largar: [], decidir: [], aconteceu: [] }, min = x => x.min || 30, carga = {}, extra = {};
    const vivas = o.tudo.filter(x => !x.livre && !o.fora(x.id)), velhas = vivas.filter(x => x.d < o.hoje && !o.parado(x.d));
    const soma = d => (carga[d] ??= vivas.filter(x => x.d === d).reduce((s, x) => s + min(x), 0)), teto = d => Math.min(d === o.hoje && o.leve ? LEVE : TETO, o.livre(d));
    const vezes = x => o.tudo.filter(y => N(y.tt) === N(x.tt)).length;
    const acha = (x, de) => { const p = o.prazo(x); for (let i = 0, d = de; i < DIAS; i++, d = o.soma(d, 1)) { if (p && d > p) return ''; if (!o.parado(d) && !extra[d] && soma(d) + min(x) <= teto(d)) return d; } return ''; };
    const poe = (x, d) => { carga[d] = soma(d) + min(x); extra[d] = 1; r.mover.push([x, d]); };
    velhas.sort((a, b) => { const p = o.prazo(a) || '9', q = o.prazo(b) || '9'; return p < q ? -1 : p > q ? 1 : a.d < b.d ? -1 : 1; });
    for (const x of velhas) {
      if (marcada(x.tt)) { r.aconteceu.push(x); continue; }
      if (vezes(x) >= 3) { r.largar.push(x); continue; }
      const d = o.mudou(x) >= 3 ? '' : acha(x, o.hoje); if (d) poe(x, d); else r.decidir.push(x);
    }
    // Ontem foi cansativo ou faltou tempo: hoje fica até 1h30. Sai a última do dia, nunca a principal.
    if (o.leve) { const h = vivas.filter(x => x.d === o.hoje); for (let i = h.length - 1; i > 0 && soma(o.hoje) > LEVE; i--) { const x = h[i]; if (marcada(x.tt) || vezes(x) >= 3) continue; const d = acha(x, o.soma(o.hoje, 1)); if (d) { carga[o.hoje] -= min(x); poe(x, d); } } }
    return r;
  }
  const C = { rola, marcada, TETO, LEVE };
  if (typeof module === 'object' && module.exports) module.exports = C; else raiz.CentralRola = C;
})(typeof window === 'undefined' ? globalThis : window);
