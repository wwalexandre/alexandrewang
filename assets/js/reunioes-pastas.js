// Pastas das gravações e consulta às notas de estudo. Só contas: nada de rede, de tela ou de dado pessoal aqui.
(function (raiz, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else raiz.ReunioesPastas = m; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const simples = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // d: ajuda a IA a escolher. Os outros assuntos vêm da Central, com o mesmo nome e a mesma cor
  const ANTES = [
    { id: 'seletivo', n: 'Processo seletivo', cor: '#1f5fb5', d: 'entrevista de emprego, conversa com recrutador ou gestor sobre vaga, case, dinâmica, treino para entrevista' },
    { id: 'supply', n: 'Supply chain', cor: '#b85c00', d: 'estudo ou dúvida de planejamento, previsão de demanda, estoque, S&OP, compras, logística, vendas' },
    { id: 'estudos', n: 'Estudos', cor: '#5a46b8', d: 'aula, curso, vídeo ou leitura de assunto que não tem pasta própria' }];
  const DEPOIS = [{ id: 'outros', n: 'Outros', cor: '#55617a', d: 'filme, conversa solta, teste do gravador, ou nada do que está acima' }], MUDA = { id: 'sem-fala', n: 'Sem fala', cor: '#8794aa' };
  const DICA = { bd: 'reunião, tarefa ou alinhamento do emprego atual', dados: 'SQL, Databricks, lakehouse, Power BI, engenharia e análise de dados, IA', vida: 'família, passeio, viagem, planos pessoais' };
  const vale = x => x && /^[a-z0-9-]{1,40}$/.test(x.id || '') && typeof x.n === 'string' && x.n.trim(), cor = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#55617a');
  function monta(daCentral, minhas) {
    const l = [], poe = x => { if (vale(x) && !l.some(y => y.id === x.id || simples(y.n) === simples(x.n))) l.push({ id: x.id, n: x.n.trim().slice(0, 40), cor: cor(x.cor), d: x.d || DICA[x.id] || '', ...(x.minha ? { minha: true } : {}) }); };
    ANTES.forEach(poe); (Array.isArray(daCentral) ? daCentral : []).forEach(poe); (Array.isArray(minhas) ? minhas : []).forEach(x => poe({ ...x, minha: true })); DEPOIS.forEach(poe); return l;
  }
  const idDe = (nome, l) => { const b = simples(nome).replace(/&/g, 'e').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 34) || 'pasta'; let i = b, n = 2; while (i === MUDA.id || l.some(x => x.id === i)) i = b + '-' + n++; return i; };
  // Pasta apagada ou gravação ainda não separada: conta como "por separar", nunca some da lista
  const acha = (l, id) => (id === MUDA.id ? MUDA : l.find(x => x.id === id) || null);
  function conta(l, reunioes) { const n = {}; let falta = 0; for (const r of reunioes) { const p = acha(l, r.assunto); if (p) n[p.id] = (n[p.id] || 0) + 1; else falta++; } return { l: l.concat(MUDA).filter(x => n[x.id]).map(x => ({ ...x, q: n[x.id] })).sort((a, b) => (a.id === MUDA.id) - (b.id === MUDA.id) || b.q - a.q), falta }; }

  // ---------- Notas de estudo ----------
  // Palavra que está em quase toda nota não ajuda a achar: o peso vem da raridade
  const LIXO = new Set('para como mais isso essa esse esta este voce quando sobre qual quais onde porque entre cada pode fazer feito seria sera tambem muito ainda depois antes what does mean about with that this from your have when which would could should explain explica explique diferenca difference significa alguma algum coisa gente entao aqui cual como sobre puede hacer funciona rapido rapida acoes acao baixar reduzir melhorar quero preciso'.split(' '));
  const raizes = t => (simples(t).match(/[a-z0-9&]{3,}/g) || []).filter(w => !LIXO.has(w)).map(w => w.slice(0, 7));
  function indice(notas) {
    const df = new Map(), l = (Array.isArray(notas) ? notas : []).filter(x => x && x.t && x.x).map(x => { const t = new Set(raizes(x.t)), c = new Map(); for (const w of raizes(x.t + ' ' + x.x)) c.set(w, (c.get(w) || 0) + 1); for (const w of c.keys()) df.set(w, (df.get(w) || 0) + 1); return { x, t, c, n: x.x.length }; });
    return { l, df, media: l.reduce((s, x) => s + x.n, 0) / (l.length || 1) };
  }
  // min: parte da pergunta, de 0 a 1, que a nota tem de cobrir para ser mostrada como parecida
  // BM25, com o título valendo mais. Uma nota só entra se bate em palavra rara ou em pelo menos duas palavras
  function procura(ix, q, max, min) {
    const w = [...new Set(raizes(q))]; if (!w.length || !ix.l.length) return []; const N = ix.l.length, idf = Object.fromEntries(w.map(y => [y, ix.df.has(y) ? Math.log(1 + (N - ix.df.get(y) + 0.5) / (ix.df.get(y) + 0.5)) : 0])), tudo = w.reduce((s, y) => s + (idf[y] || 3), 0) || 1;
    return ix.l.map(d => { let s = 0, b = 0, raro = 0, cobre = 0; for (const y of w) { const f = d.c.get(y); if (!f) continue; b++; cobre += idf[y]; raro = Math.max(raro, idf[y]); s += idf[y] * (f * 2.2 / (f + 1.2 * (0.25 + 0.75 * d.n / ix.media)) + (d.t.has(y) ? 1.2 : 0)); } return { x: d.x, s, b, raro, cobre: cobre / tudo }; })
      .filter(d => (d.b > 1 || d.raro > 3) && d.cobre >= (min || 0)).sort((a, b) => b.s - a.s).slice(0, max || 4).map(d => d.x);
  }
  return { monta, idDe, acha, conta, indice, procura, MUDA };
});
