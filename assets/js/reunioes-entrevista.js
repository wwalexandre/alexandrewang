// Modo Entrevista: reconhece a pergunta no texto ao vivo e acha o cartão, sem rede e sem IA. Testado em tests/reunioes.mjs.
// Nenhum cartão fica aqui: este arquivo é público. Eles vêm da tabela entrevista, que só abre para o dono logado.
(function (raiz, f) { const o = f(); if (typeof module === 'object' && module.exports) module.exports = o; else raiz.ReunioesEntrevista = o; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const simples = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // "né?", "tá bom?" e "right?" no fim da frase não são perguntas
  const VICIO = /[,.]?\s*\b(ne|ta|ta bom|ta certo|ta ok|certo|ok|okay|sabe|entendeu|beleza|pode ser|tudo bem|nao e|right|yes|you know|verdad|cierto|no|si|vale|esta bien|de acuerdo|entiendes|me explico)\s*\?/g;
  const PEDE = /\b(me (conta|conte|fala|fale|traz|traga|explica|explique|descreve|da um exemplo)|nos conta(ria)?|(se )?contasse|conta (um pouc\w+|pra gente|para a gente|pra mim)|fal[ea] (um pouc\w+ )?(sobre|de voce|da sua)|(queria|gostaria de) (entender|saber|ouvir|que voce)|voce (pode|poderia|consegue) (me |nos )?(contar|trazer|compartilhar|explicar|falar|dar)|tell (me|us)|walk (me|us) through|(can|could) you (please )?(tell|explain|describe|share|give|walk)|give (me|us) an example|describe (a|your|how)|(cuentame|cuenteme|cuentanos|cuentenos|hablame|hableme|hablanos|digame|explicame|expliqueme|expliquenos|describa|describame)|me (cuenta|cuentas|habla|hablas|explica|explicas)|(me|nos) (gustaria|interesa) (saber|entender|escuchar|que)|(quisiera|queria|quiero) (saber|entender|que me)|(puedes?|podrias?) (contar|explicar|hablar|dar|describir|compartir)\w*)\b/;
  const FORA = new Set('a o as os um uma uns umas de do da dos das em no na nos nas por pelo pela para pra com sem e ou que se eu voce voces ele ela me te seu sua seus suas meu minha isso esse essa este esta aqui ali la ai entao assim muito mais menos bem ja nao sim tem ter tinha foi era ser esta estava sao fazer faz the an of in on at to for and or is are was were be do does did you your i my we our it this that with about have has had can could would will what how why when which who qual quais como quando onde quem gente legal bacana perfeito maravilha boa alexandre pouquinho pouco sobre gostaria queria ta ne walk me through trazer traz conta contar fale falar tell sul america hoje algum alguma coisa voces tem el los las del al un unos una y usted ustedes tu tus sus es son como cual cuales cuando donde quien muy pero lo le les se mi ha han he hay hace hacer hacia hizo puede puedes podria podrias cuentame cuenteme hablame hableme fue esto ese esta algo haria seguir seguiria sigue assim asi'.split(' '));
  const raizes = t => (simples(t).match(/[a-z0-9&]{2,}/g) || []).filter(w => !FORA.has(w)).map(w => w.slice(0, 5));
  const frases = t => String(t || '').match(/[^.!?]+[.!?]*/g) || [];

  // Última pergunta do trecho, ou vazio. A frase anterior vai junto porque muitas vezes traz o assunto
  function pergunta(t) {
    const l = frases(t).map(x => x.trim()).filter(Boolean);
    const eh = x => { const s = simples(x).replace(VICIO, ' '); return (s.match(/[a-z0-9]+/g) || []).length >= 4 && (s.includes('?') || PEDE.test(s)); };
    for (let i = l.length - 1; i >= 0 && i > l.length - 4; i--) {
      if (!eh(l[i])) continue; return ((i && raizes(l[i]).length < 4 && !l[i - 1].includes('?') ? l[i - 1] + ' ' : '') + l[i]).slice(-420);
    }
    return '';
  }

  // Busca por palavra rara: "comex" pesa mais do que "empresa". Compara com cada jeito de perguntar, e vale o mais parecido
  // Em cartão de arquivo, `a` é o nome do arquivo. Nos cartões do dono, `a` era a resposta longa, e por isso eles perdiam a vez de aparecer na hora
  const proprias = l => (l || []).map(({ a, ...c }) => (a ? { ...c, longa: a } : c));
  function indice(cartas) {
    const n = {}, l = (cartas || []).map(c => { const v = [c.p, c.q, c.pq, ...String(c.v || '').split(';')].map(t => [...new Set(raizes(t))]).filter(x => x.length), r = new Set(raizes([c.ap, c.pt, c.ae, c.en, c.pa, c.es].flat().join(' '))); new Set(v.flat()).forEach(w => { n[w] = (n[w] || 0) + 1; }); return { c, v, r }; });
    const peso = w => Math.log(1 + Math.max(l.length, 100) / (n[w] || 0.7)), tam = v => Math.sqrt(v.reduce((s, w) => s + peso(w) ** 2, 0)) || 1; l.forEach(x => { x.g = x.v.map(tam); }); return { l, peso, tam };
  }
  function acha(ix, q, max) {
    const w = [...new Set(raizes(q))], g = ix.tam ? ix.tam(w) : 1;
    // O apoio da resposta só desempata; a base mínima evita que uma pergunta de uma palavra só ganhe de tudo
    return ix.l.map(x => ({ c: x.c, nota: Math.max(0, ...x.v.map((v, i) => w.reduce((s, y) => s + (v.includes(y) ? ix.peso(y) ** 2 : 0), 0) / (Math.max(g, 3.5) * Math.max(x.g[i], 3.5)))) + 0.05 * w.filter(y => x.r.has(y)).length / (w.length || 1) })).filter(x => x.nota > 0).sort((a, b) => b.nota - a.nota).slice(0, max || 5);
  }
  // Palavras que marcam cada idioma. As que o português e o espanhol dividem contam para os dois, e o empate fica com o português
  const MARCA = { en: /\b(the|you|your|what|how|and|is|are|with|for|about|do|did|have|would|could)\b/g, pt: /\b(que|voce|voces|como|uma|um|para|com|nao|qual|quais|seu|sua|de|do|da|dos|das|em|por|esta|foi|o|os|ao|se|no|na|e|ou|isso|eu|quando)\b/g, es: /\b(que|usted|ustedes|como|una|un|para|con|cual|cuales|su|sus|de|del|el|los|las|la|en|por|esta|fue|es|son|al|se|no|y|lo|eso|yo|cuando|hay|muy|tu|le|cuenteme|cuentame|hableme|hablame|digame|ha|si|harias?|puede|podria|hacer|hace)\b/g };
  const conta = t => { const s = simples(t), n = {}; for (const k in MARCA) n[k] = (s.match(MARCA[k]) || []).length; const r = String(t).normalize('NFC'); if (/[ñ¿¡]|(?<![a-zà-ú])(qué|cómo|cuál|cuáles|cuándo|dónde|más|harías?|está usted)(?![a-zà-ú])/i.test(r)) n.es += 2; if (/[ãõçêô]/i.test(r)) n.pt += 2; return n; };
  // Frase curta sem marca clara ("Exactly.", "Lead time.") segue o idioma do que veio antes
  const falaEm = (t, antes) => { const n = conta(t), m = Math.max(n.en, n.es, n.pt); return n[antes] === m ? antes : idioma(t); };
  const idioma = t => { const n = conta(t); return n.en > n.pt && n.en >= n.es ? 'en' : n.es > n.pt ? 'es' : 'pt'; };
  // A mesma pergunta chega várias vezes, porque o texto ao vivo se corrige. Só vale de novo se cresceu bastante
  function mesma(a, b) { const x = new Set(raizes(a)), y = new Set(raizes(b)); if (!x.size || !y.size) return simples(a) === simples(b); let q = 0; y.forEach(w => { if (x.has(w)) q++; }); return q / Math.min(x.size, y.size) >= 0.6 && y.size - q < 6; }

  // Respostas seguidas viram uma só, e um "uhum" de quem entrevista não corta a resposta
  function respostas(falas, eu) {
    const l = []; let r = null;
    for (const f of falas) { const n = (f.x.match(/\S+/g) || []).length; if (eu(f)) { if (!r) l.push(r = { t: f.t, fim: f.t, x: '' }); r.x += ' ' + f.x; r.fim = Math.max(r.fim, f.t + (f.d || n / 2.6)); } else if (n > 4) r = null; }
    return l.filter(x => (x.x.match(/\S+/g) || []).length > 12);
  }
  // Só conta: é igual para qualquer entrevista e dá para comparar uma com a outra
  function mede(falas, eu) {
    const l = respostas(falas, eu), t = simples(falas.filter(eu).map(f => f.x).join(' ')), n = (t.match(/[a-z0-9]+/g) || []).length, q = r => (t.match(r) || []).length; if (n < 60 || !l.length) return null;
    const s = l.map(x => x.fim - x.t); return { palavras: n, ne: Math.round(q(/\bne\b/g) / n * 1000) / 10, gente: q(/\ba gente\b/g), eu: q(/\b(eu|i)\b/g), media: Math.round(s.reduce((a, b) => a + b, 0) / s.length), longas: s.filter(x => x > 90).length, respostas: l.length, numero: l.filter(x => /\d/.test(x.x)).length };
  }
  // Quem é o candidato: fala bastante e quase não pergunta
  function candidato(falas, nome) {
    const m = {}; for (const f of falas) { const c = nome(f), n = (f.x.match(/\S+/g) || []).length, z = m[c] = m[c] || { n: 0, q: 0 }; z.n += n; if (pergunta(f.x)) z.q++; }
    const tot = Object.values(m).reduce((s, z) => s + z.n, 0); return (Object.entries(m).filter(([, z]) => z.n > tot * 0.2).sort((a, b) => a[1].q / a[1].n - b[1].q / b[1].n)[0] || [''])[0];
  }
  // O que mais se repete: conta em quantas conversas cada tema apareceu e guarda o conselho mais novo
  function repete(avs, antigos) {
    const m = {}, l = [...(antigos || []).map(a => ({ em: a.em || '', nome: a.de, r: { treinar: [a.x], temas: [a.tema] } })), ...avs].filter(a => a.r && a.r.temas).sort((a, b) => (a.em < b.em ? -1 : 1));
    for (const a of l) a.r.temas.forEach((t, i) => { if (!t) return; const z = m[t] = m[t] || { tema: t, onde: [] }; if (!z.onde.includes(a.nome)) z.onde.push(a.nome); z.x = a.r.treinar[i]; z.em = a.em; });
    return Object.values(m).sort((a, b) => b.onde.length - a.onde.length || (a.em < b.em ? 1 : -1));
  }
  // Perguntaram da última empresa, ou pelo nome dela: história de outro emprego não responde. Sem nenhum cartão dela, a lista fica como estava
  const daUltima = (l, q, emp) => { if (!emp || !simples(q).includes(simples(emp)) && !/\b(last|latest|current|most recent|previous) (company|employer|job|role|position)\b|\b(ultim[oa]|atual|actual) (empresa|empresas|emprego|trabalho|cargo|empleo|trabajo|puesto)\b|\b(empresa|emprego|trabalho|cargo|empleo|trabajo) (atual|actual|anterior)\b/.test(simples(q))) return l; const e = simples(emp), s = l.filter(x => simples(JSON.stringify(x.c)).includes(e)); return s.length ? s : l; };
  // Pediram um caso real: cartão de ideia não pode responder, senão vira experiência inventada
  const pedeCaso = t => /\b(voce|tu) (ja )?(fez|trabalhou|usou|lancou|conduziu|liderou|participou|criou|implementou)\b|\b(que|quando) (voce )?(ja )?fez\b|\b(uma|alguma) (vez|situacao)\b|\bexperiencia (com|em|de)\b|\b(have|did) you\b|\btell me about a time\b|\b(experience|worked) with\b|\b(usted|tu) (ya )?(ha|has|hizo|hiciste|trabajo|trabajaste|uso|lidero)\b|\b(ha|has) (hecho|trabajado|usado|liderado|creado|implementado|manejado|participado|reducido)\b|\b(cuando|que) (hizo|hiciste)\b|\b(alguna|una) (vez|situacion) (en|que|cuando|donde)\b|\bexperiencia (con|en)\b/.test(simples(t)) && !/\b(faria|fariamos|would you|harias?)\b/.test(simples(t));
  // Duas palavras ou mais do outro idioma, e nenhuma do pedido: a resposta veio no idioma errado
  const trocouIdioma = (t, quer) => { const n = conta(t), q = quer === true ? 'en' : quer || 'pt', m = Math.max(...['en', 'pt', 'es'].filter(k => k !== q).map(k => n[k])); return m > n[q] && m > 1; };
  // O texto ao vivo às vezes repete o fim da frase anterior: junta sem dobrar (2 palavras ou mais)
  function junta(a, b) { const x = a.trim().split(/\s+/), y = b.trim().split(/\s+/), n = w => simples(w).replace(/[^a-z0-9]/g, ''); for (let k = Math.min(10, x.length, y.length); k > 1; k--) if (y.slice(0, k).every((w, i) => n(w) === n(x[x.length - k + i]))) return x.concat(y.slice(k)).join(' '); return (a.trim() + ' ' + b.trim()).trim(); }
  // A pergunta cita algo que só existe no arquivo (um produto, um cliente)? Então quem responde é o arquivo, e não uma história antiga
  const soDoArquivo = (q, fatos, meus) => { const f = new Set(raizes(fatos.join(' '))), m = new Set(raizes(meus.map(c => [c.p, c.q, c.v, c.ap, c.pt, c.ae, c.en, c.pq, c.pa, c.es].flat().join(' ')).join(' '))); return raizes(q).some(w => f.has(w) && !m.has(w)); };
  // Tudo o que o arquivo diz sobre o nome citado vai junto, na frente do resto: a causa pode estar num dado que não repete as palavras da pergunta
  const fatosDe = (q, fatos, meus, resto) => { const f = new Set(raizes(fatos.join(' '))), m = new Set(raizes(meus.map(c => [c.p, c.q, c.v, c.ap, c.pt, c.ae, c.en, c.pq, c.pa, c.es].flat().join(' ')).join(' '))), w = raizes(q).filter(x => f.has(x) && !m.has(x)); return [...new Set(fatos.filter(x => { const r = raizes(x); return w.some(y => r.includes(y)); }).slice(0, 16).concat(resto))].slice(0, 24); };
  // Nome próprio que ninguém disse e nenhum arquivo traz é invenção: a linha cai. Mês, dia da semana e sigla passam
  const nomeNovo = (t, fonte) => { const f = simples(fonte); return [...String(t).matchAll(/(?<=[^.!?:"\s]\s+)[A-ZÀ-Ú][a-zà-ú]{2,}/g)].map(x => simples(x[0])).some(x => !f.includes(x) && !/^(january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|excel|natal|carnaval)$/.test(x)); };
  // Dado de um produto que ninguém citou não entra no contraponto
  const doAssunto = (fatos, nomes, conversa) => { const t = simples(conversa), l = nomes.map(simples).filter(n => n.length > 2); return fatos.filter(x => { const s = simples(x), n = l.filter(y => s.includes(y)); return !n.length || n.some(y => t.includes(y)); }); };
  return { falaEm, proprias, repete, soDoArquivo, fatosDe, nomeNovo, doAssunto, junta, pergunta, indice, acha, idioma, pedeCaso, trocouIdioma, simples, mesma, mede, candidato, daUltima };
});
