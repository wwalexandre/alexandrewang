// Contas e textos de /reunioes, sem tela e sem rede. Testado em tests/reunioes.mjs.
(function (raiz, f) { const o = f(); if (typeof module === 'object' && module.exports) module.exports = o; else raiz.ReunioesTexto = o; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const p2 = n => String(n).padStart(2, '0');
  const relogio = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600); return (h ? h + ':' + p2(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + p2(s % 60); };
  const simples = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cod = f => f.n + '-' + f.p;
  // Termos que a transcrição costuma escrever errado, contados em 53 reuniões de planejamento. O terceiro item é a condição:
  // palavra que também existe com outro sentido ("baias", "ebp") só muda quando a frase fala do assunto
  const B = '(?<![\\p{L}\\d])', F = '(?![\\p{L}\\d])', PLANO = /forecast|previs|pron[oó]stic|demand|estoque|inventari|stock|mape|sku|planeja|planific|planning|ciclo|supply|erro\b/i;
  const GRAFIA = [['quina(?:x|xis|xes|cs)|kinax(?:is|us)?|quinex|kinexis|kinaxes', 'Kinaxis'], ['for[ck]{1,2}[ae]?st|forquest|forecats|forcaste', 'forecast'], ['for[ck]{1,2}[ae]?sts|forquests', 'forecasts'], ['sandope?|sn(?:do|[ou])p(?:e|i)?|s ?& ?op|s and op|s n op', 'S&OP'], ['eslobe?|islobe?|slobe', 'SLOB'], ['power ?bie', 'Power BI'], ['l(?:i|ea)d ?taime?|lid time', 'lead time'], ['sel(?:l)?[ -]?aut|sel ?out', 'sell-out'], ['r(?:o|u)(?:o)?t[ -]co[sz]e|ruth co[sz]e', 'root cause'], ['e ?bp|ibipi|ai ?bp', 'IBP', PLANO], ['forkest?r?ers|fork ?stackers?|for[ck]asters? ?(?:ac|ak)uras[iy]', 'forecast accuracy'], ['el ?for(?:qu|k)est', 'el forecast'], ['w ?mape', 'WMAPE'], ['supply ?chain', 'supply chain'], ['b[au]ias|buys', 'Bias', /mape|forecast|fork|forc|previs|acur|accura|erro\b|error|kpi|indicador/i], ['shop life|shelf live', 'shelf life', PLANO], ['mapi|maip|meip|mape?i', 'MAPE', PLANO], ['mei', 'MAPE', /^(?![^]*(?:microempre|cnpj|imposto|simples nacional|nota fiscal|contador))[^]*(?:forecast|previs(?:ão|ões) de|pron[oó]stico|demanda|acur[aá]cia|accuracy|\bbias\b)/i]].map(([r, v, q]) => [new RegExp(B + '(?:' + r + ')' + F, 'giu'), v, q]);
  const grafia = t => GRAFIA.reduce((s, [r, v, q]) => (!q || q.test(s) ? s.replace(r, v) : s), String(t || ''));
  // Nome de cada código. Sem nome: Pessoa 1, 2... na ordem em que falaram. Em outra parte da gravação o serviço
  // recomeça a contagem, então o rótulo diz a parte em vez de fingir que é a mesma pessoa.
  function rotulos(m) {
    const o = {}, q = {}, partes = new Set((m.falas || []).map(f => f.n)).size;
    for (const f of m.falas || []) { const c = cod(f); if (o[c]) continue; q[f.n] = (q[f.n] || 0) + 1; o[c] = (m.nomes || {})[c] || 'Pessoa ' + q[f.n] + (partes > 1 ? ', parte ' + f.n : ''); }
    return o;
  }
  // Junta falas seguidas da mesma pessoa num parágrafo
  function paragrafos(m) {
    const r = rotulos(m), o = [];
    (m.falas || []).forEach((f, i) => { const u = o[o.length - 1], quem = r[cod(f)], c = u && u.l[u.l.length - 1]; if (u && u.quem === quem && f.t - (c.f.t + (c.f.d || 0)) < 20 && u.l.length < 8) u.l.push({ f, i }); else o.push({ quem, t: f.t, n: f.n, c: cod(f), l: [{ f, i }] }); });
    return o;
  }
  // Uma faixa por pessoa: onde falou e quanto do total
  function faixas(m) {
    const r = rotulos(m), o = {}; let tot = 0, fim = m.duracao_s || 0;
    for (const f of m.falas || []) { const q = r[cod(f)], d = Math.max(0.5, f.d || 0); (o[q] = o[q] || { quem: q, s: 0, l: [] }).l.push([f.t, d]); o[q].s += d; tot += d; fim = Math.max(fim, f.t + d); }
    return { fim: fim || 1, l: Object.values(o).map(x => ({ ...x, pct: Math.round(x.s / (tot || 1) * 100) })).sort((a, b) => b.s - a.s) };
  }
  // Troca as falas de uma parte, sem duplicar se ela for refeita. t0: segundo em que a parte começa
  const encaixa = (falas, n, t0, novas) => (falas || []).filter(f => f.n !== n).concat(novas.map(f => ({ ...f, n, t: Math.round((f.t + t0) * 10) / 10 }))).sort((a, b) => a.n - b.n || a.t - b.t);
  // Modelo de texto erra a hora: se passar do fim do áudio, encolhe tudo na mesma proporção
  function ajusta(falas, dur) { const u = Math.max(0, ...falas.map(f => f.t)); if (!(dur > 0) || u <= dur) return falas; const k = dur / (u + 1), r = x => Math.round(x * k * 10) / 10; return falas.map(f => ({ ...f, t: r(f.t), d: r(f.d || 0) })); }
  // Depois de uma queda, o som reenviado repete um pouco do que já está escrito: corta até onde as últimas palavras aparecem de novo
  function semRepetir(antes, novo) {
    const lim = t => simples(t).replace(/[^a-z0-9%]/g, ''), a = String(antes).split(/\s+/).map(lim).filter(Boolean).slice(-40), b = String(novo).trim().split(/\s+/), n = b.map(lim);
    // Fim de `antes`, descontando até 2 palavras que saíram cortadas
    for (let fora = 0; fora < 3; fora++) for (let q = Math.min(4, a.length - fora); q >= (fora ? 3 : 2); q--) {
      const f = a.slice(a.length - fora - q, a.length - fora); if (f.join('').length < 6) continue;
      // Repetição curta ("processo de") só vale colada no começo: mais adiante é outra frase, e cortar apagaria o que foi dito
      for (let i = Math.min(n.length - q, q > 3 ? 70 : q > 2 ? 14 : 4); i >= 0; i--) if (f.every((w, k) => w === n[i + k])) return b.slice(i + q).join(' ');
    }
    return (n.length > 1 && n[0] && n[0] === a[a.length - 1] ? b.slice(1) : b).join(' ');
  }
  // Quando o som acaba, o modelo ao vivo às vezes escreve anotação própria ("*Context:* The user...") no lugar da fala.
  // Asterisco nunca é fala. E a frase fechada tem de lembrar o que já aparecia na tela; se não lembra, vale a da tela
  const lembra = (a, b) => { const w = x => simples(x).match(/[a-z0-9]+/g) || [], l = w(a), m = new Set(w(b)); return l.length ? l.filter(x => m.has(x)).length / l.length : 0; }, compr = t => (String(t).match(/\S+/g) || []).length;
  // Quando a fala troca de idioma, o serviço às vezes fecha só a parte nova. O que estava na tela antes dela volta para o começo
  function comeco(t, tela) {
    const lim = l => l.map(w => simples(w).replace(/[^a-z0-9%]/g, '')), p = String(tela).trim().split(/\s+/), a = lim(p), b = lim(String(t).trim().split(/\s+/)); if (b.length < 3) return '';
    for (let i = 4; i <= a.length - 3; i++) if (a[i] === b[0] && a[i + 1] === b[1] && a[i + 2] === b[2]) { const x = p.slice(0, i).join(' '); return lembra(x, t) < 0.3 ? x + ' ' : ''; } return '';
  }
  function fala(t, tela, fim) {
    if (/\*/.test(t)) return fim ? tela : null; if (!fim) return t; return compr(tela) > 5 && lembra(tela, t) < 0.3 ? tela : comeco(t, tela) + t;
  }
  // O serviço às vezes começa outra frase sem fechar a anterior: a da tela precisa ser guardada antes de sumir
  const virou = (tela, t) => compr(tela) > 5 && lembra(tela, t) < 0.3;
  // Trechos de 8 s ou mais sem nenhuma fala. Com pista (o texto ao vivo), só conta o vazio em que ele ouviu alguma coisa
  function vazios(falas, dur, pista) {
    const l = []; let fim = 0; for (const f of falas.slice().sort((a, b) => a.t - b.t).concat({ t: dur, d: 0 })) { if (f.t - fim >= 8) l.push([fim, f.t]); fim = Math.max(fim, f.t + (f.d || 0)); }
    return pista ? l.filter(([a, b]) => pista.some(q => { const m = q.t + (q.d || 0) / 2; return m > a + 1 && m < b - 1 && (q.x.match(/\S+/g) || []).length > 2; })) : l;
  }
  // Põe nos vazios o que o outro modelo ouviu, como outra pessoa: não dá para saber de quem era a voz
  function completa(falas, outras, vz) {
    const p = String(Math.max(-1, ...falas.map(f => +f.p || 0)) + 1); return falas.concat(outras.filter(f => vz.some(([a, b]) => f.t >= a - 1 && f.t < b - 1)).map(f => ({ ...f, p }))).sort((a, b) => a.t - b.t);
  }
  // Correções da segunda escuta. i: posição da fala dentro da parte. r guarda [antes, depois] para poder desfazer
  // O serviço às vezes corta a frase no meio e repete a palavra na emenda ("diminuir" e "diminuir estoque"). Junta de novo.
  // "Não, não" e "muito, muito" ficam: ali a repetição é da pessoa
  const DOBRA = /^(nao|no|sim|si|yes|muito|muy|very|tchau|bye|ok|la|ha|ja|calma|isso)$/, limpaP = w => simples(w).replace(/[^a-z0-9&%]/g, '');
  function emenda(falas) {
    const o = [];
    for (const f of falas || []) {
      const u = o[o.length - 1], a = u && String(u.x).trim().split(/\s+/), b = String(f.x || '').trim().split(/\s+/);
      if (!u || u.p !== f.p || u.n !== f.n || f.t - (u.t + (u.d || 0)) > 2 || /[.!?…:;]["”)]?$/.test(u.x.trim()) || u.x.length + String(f.x).length > 320) { o.push({ ...f }); continue; }
      let q = 0; for (let k = Math.min(3, a.length, b.length); k > 0 && !q; k--) if (a.slice(-k).every((w, i) => limpaP(w) && limpaP(w) === limpaP(b[i])) && !(k === 1 && DOBRA.test(limpaP(b[0])))) q = k;
      if (q && b.length > q) a.length -= q; else if (q) b.length = 0;
      const x = a.concat(b).join(' '); o[o.length - 1] = { ...u, x, d: Math.round((f.t + (f.d || 0) - u.t) * 10) / 10 };
    }
    return o;
  }
  // ---------- Agenda ----------
  const chaveAg = e => [e.d, e.h || '', simples(e.t).replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 70)].join('|'), tituloAg = k => String(k).split('|')[2] || '';
  // O que ainda não terminou, sem repetir o convite que chegou em dois e-mails
  function proximos(ev, hj, hr) { const v = new Set(); return (ev || []).filter(e => e && e.t && (e.f || e.d) >= hj && !(e.f === hj && !e.dia && e.a <= hr)).filter(e => { const k = chaveAg(e); return !v.has(k) && v.add(k); }).sort((a, b) => (a.d + (a.h || '') < b.d + (b.h || '') ? -1 : 1)); }
  const ENT = /\b(entrevista|interview|bate-papo com (o |a )?(gestor|rh|recrut)\w*)/i, AULA = /\b(prova|aula|curso|academia|talk|webinar|summit|workshop|treinamento|training|palestra|hackathon|hack)\b/i, REUNIAO = /\b(reuni[aã]o|alinhamento|meeting|call|1:1|one on one|kick ?-?off|daily|review|primeiro dia|segundo dia|boas-vindas|onboarding|apresenta[cç][aã]o|mentoria|s&op|ibp)(?![a-zà-ú])/i;
  // Que tipo de conversa é. Vazio: passeio, prazo ou show, que não pede preparo sozinho
  const tipoAg = t => (AULA.test(t) && (!ENT.test(t) || /^\s*(prova|aula|curso)/i.test(t)) ? 'estudo' : ENT.test(t) ? 'entrevista' : REUNIAO.test(t) ? 'reuniao' : '');
  // O que preparar sozinho: entrevista com até 21 dias, o resto com até 7. Reunião que se repete só conta uma vez
  function aPreparar(ev, hj, tem) {
    const ate = n => { const d = new Date(hj + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }, v = new Set();
    return ev.filter(e => { const k = chaveAg(e), tp = tipoAg(e.t); if (!tp || e.dia || e.livre || e.d < hj || e.d > ate(tp === 'entrevista' ? 21 : 7) || v.has(tituloAg(k))) return false; v.add(tituloAg(k)); return !tem(k); });
  }
  // Frases para traduzir ao vivo. A última fica aberta enquanto não chega a pontuação
  const frases = t => String(t || '').trim().split(/(?<=[.!?…])\s+/).filter(Boolean);
  function troca(falas, n, trocas) {
    const pos = []; falas.forEach((f, i) => { if (f.n === n && !f.v) pos.push(i); }); const l = falas.slice();
    for (const { i, de, para: p0 } of trocas) { const f = l[pos[i]], dep = f ? f.x[f.x.indexOf(de) + de.length] : '', para = /[.,!?]$/.test(p0) && /[.,!?]/.test(dep || '') ? p0.slice(0, -1) : p0; if (f && f.x.includes(de)) l[pos[i]] = { ...f, x: f.x.replace(de, () => para), r: (f.r || []).concat([[de, para]]) }; }
    return l;
  }
  const desfaz = (falas, i, k) => falas.map((f, j) => { if (j !== i) return f; const [de, para] = f.r[k], r = f.r.filter((_, q) => q !== k), o = { ...f, x: f.x.replace(para, () => de), r }; if (!r.length) delete o.r; return o; });
  // Correção feita pelo dono: troca a palavra inteira em qualquer ponto. Guarda [antes, depois] em r, para poder desfazer.
  // O certo entra primeiro na busca: assim "OP" vira "S&OP" uma vez só, e quem já está certo fica como está
  const escapa = t => t.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  function trocaTexto(t, pares, conta) {
    return (pares || []).reduce((s, [de, para]) => (de && para ? s.replace(new RegExp(B + '(?:' + escapa(para) + '|' + escapa(de) + ')' + F, 'giu'), m => { if (m !== para && conta) conta(m, para); return para; }) : s), String(t || ''));
  }
  function corrige(falas, pares) {
    let n = 0; const l = (falas || []).map(f => { const r = [], x = trocaTexto(f.x, pares, (a, b) => r.push([a, b])); n += r.length; return r.length ? { ...f, x, r: (f.r || []).concat(r) } : f; }); return { falas: l, n };
  }
  // No resumo, a explicação do termo errado sai: ela explicava outra coisa
  function corrigeResumo(s, pares) {
    if (!s) return s; const v = x => (typeof x === 'string' ? trocaTexto(x, pares) : Array.isArray(x) ? x.map(v) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, v(y)])) : x);
    return v({ ...s, termos: (s.termos || []).filter(x => trocaTexto(x.t, pares) === x.t) });
  }
  // Par novo entra na frente e derruba o que diz o contrário
  const poePar = (pares, de, para) => [[de, para]].concat((pares || []).filter(p => simples(p[0]) !== simples(de) && simples(p[0]) !== simples(para))).slice(0, 200);
  // Palavra comum não vira regra para sempre: trocaria texto certo em toda gravação
  const COMUNS = new Set('que nao sim com para por uma uns umas mais mas como isso esse essa este esta aqui voce ele ela eles elas nos meu minha seu sua dos das the and you for are not this that what with los las una uno del por pero muy'.split(' '));
  const podeSempre = de => { const x = simples(de).trim(); return x.length > 2 && !COMUNS.has(x); };
  // O que mudou numa fala editada à mão, se foi um trecho curto só
  function diferenca(antes, depois) {
    const a = String(antes).trim().split(/\s+/), b = String(depois).trim().split(/\s+/); let i = 0, j = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const lim = l => l.join(' ').replace(/^[^\p{L}\d]+|[^\p{L}\d%]+$/gu, ''), de = lim(a.slice(i, a.length - j)), para = lim(b.slice(i, b.length - j)); return de && para && de !== para && de.split(' ').length < 5 && para.split(' ').length < 5 ? [de, para] : null;
  }
  // Siglas e termos desta conversa que não estão na lista dele: os mais prováveis de estarem errados
  function suspeitas(m, vocab) {
    const sei = new Set((vocab || []).map(simples)), tx = (m.falas || []).map(f => f.x).join(' '), l = ((m.resumo || {}).termos || []).map(x => x.t).concat(tx.match(/(?<![\p{L}\d])\p{Lu}[\p{Lu}\d&]{1,7}(?![\p{L}\d])/gu) || []), o = [];
    for (const x of l) if (!sei.has(simples(x)) && !o.some(y => simples(y) === simples(x)) && trocaTexto(tx, [[x, '\u0001']]) !== tx) o.push(x); return o.slice(0, 6);
  }
  // Termos que o app aprende sozinho. Um termo só entra se outra gravação ou as notas dele confirmarem: erro de transcrição não vira palavra certa.
  // l: gravações com resumo; fonte: texto dos cartões e das notas. Assunto pessoal e gravação sem pasta não ensinam nada
  const NAOENSINA = new Set(['outros', 'psi', 'fin', 'sem-fala']);
  function aprende(l, { vocab, pares, aprendidos, nao }, fonte) {
    const p = t => ' ' + simples(t).replace(/[^\p{L}\d&]+/gu, ' ').trim() + ' ', sei = new Set([].concat(vocab || [], aprendidos || [], nao || [], (pares || []).map(x => x[0])).map(p)), fo = p(fonte || ''), uteis = (l || []).filter(m => m.resumo && m.assunto && !NAOENSINA.has(m.assunto)), tx = uteis.map(m => p(JSON.stringify(m.resumo))), o = [];
    uteis.forEach((m, i) => (m.resumo.termos || []).forEach(({ t }) => {
      const x = String(t || '').trim().replace(/\s+/g, ' '), k = p(x); if (x.length < 2 || x.length > 40 || x.split(' ').length > 4 || k.trim().length < 2 || sei.has(k) || COMUNS.has(k.trim())) return;
      if (fo.includes(k) || tx.some((y, j) => j !== i && y.includes(k))) { sei.add(k); o.push(x); }
    })); return o;
  }
  const dataBR = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  function markdown(m) {
    const d = new Date(m.inicio), dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d), s = m.resumo || {}, o = ['---', 'tipo: reunião', 'data: ' + dia, 'fonte: Minhas reuniões', 'status: fechado', '---', '# ' + m.titulo, '', '- **Quando:** ' + new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }).format(d) + ', ' + Math.max(1, Math.round((m.duracao_s || 0) / 60)) + ' min', '- **Participantes:** ' + [...new Set(Object.values(rotulos(m)))].join(', ')];
    const sec = (t, l) => { if (l && l.length) o.push('', '## ' + t, ...l); };
    sec('Resumo', s.resumo && [s.resumo]); sec('O que foi falado', (s.pontos || []).map(x => '- **' + x.t + ':** ' + x.x)); sec('Decisões', (s.decisoes || []).map(x => '- ' + x));
    sec('Próximos passos (com data)', (s.acoes || []).map(a => '- [' + (a.feito ? 'x' : ' ') + '] ' + a.o + (a.quem ? ' (' + a.quem + ')' : '') + (a.ate ? ', até ' + dataBR(a.ate) : a.dito ? ', ' + a.dito : '')));
    sec('Ficou em aberto', (s.abertas || []).map(x => '- ' + x)); sec('Termos técnicos explicados', (s.termos || []).map(x => '- **' + x.t + ':** ' + x.x)); sec('Minhas notas', m.notas && [m.notas]);
    sec('Imagens das notas, lidas pela IA', Object.keys(m.imagens || {}).sort((a, b) => a.split('_')[2].localeCompare(b.split('_')[2])).map(k => { const s = k.split('_')[1], v = m.imagens[k]; return (s ? '**' + relogio(+s) + '** ' : '') + [v.n, v.x].filter(Boolean).join('\n') + '\n'; }));
    sec('Conversa', paragrafos(m).map(p => '**' + p.quem + '** (' + relogio(p.t) + '): ' + p.l.map(x => x.f.x).join(' ') + '\n'));
    return o.join('\n') + '\n';
  }
  // Abre o Google Agenda já preenchido. Quem salva é ele.
  function agenda(a, m) {
    const i = a.ate.replace(/-/g, ''), f = new Date(Date.parse(a.ate + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
    return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: a.o, dates: i + '/' + f, details: 'Combinado em: ' + m.titulo });
  }
  // Compromisso que está acontecendo ou começa em até 15 minutos
  const agora = (ev, dia, hora) => { const mi = h => +h.slice(0, 2) * 60 + +h.slice(3, 5), x = mi(hora); return (ev || []).filter(e => !e.dia && e.d === dia && mi(e.h) - 15 <= x && (e.f > dia || mi(e.a) > x)).sort((a, b) => Math.abs(mi(a.h) - x) - Math.abs(mi(b.h) - x))[0] || null; };
  // Áudio importado vira WAV de 16 kHz mono
  function wav(am) {
    const b = new DataView(new ArrayBuffer(44 + am.length * 2)), t = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    t(0, 'RIFF'); b.setUint32(4, 36 + am.length * 2, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 16000, true); b.setUint32(28, 32000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); t(36, 'data'); b.setUint32(40, am.length * 2, true);
    for (let i = 0; i < am.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, am[i])) * 32767, true);
    return b.buffer;
  }
  // Tradução simultânea: junta os pedaços do original e os da tradução em pares, para ficarem lado a lado.
  // A tradução chega um ou dois segundos depois, então cada pedaço vai para o par mais antigo que ainda não terminou
  function pares() {
    const l = [], FIM = /[.!?…]["”']?$/, junto = (a, b) => (a && !/\s$/.test(a) && !/^[\s,.;:!?…]/.test(b) ? a + ' ' : a) + b.replace(/^\s+/, a ? ' ' : '').replace(/\s+/g, ' ');
    // Com barulho, o serviço às vezes põe uma palavra em outro alfabeto no lugar da que não entendeu. Letra grega fica, por causa das fórmulas
    const latim = x => String(x || '').replace(/(?:(?![\p{Script=Latin}\p{Script=Greek}])\p{L}\p{M}*)+/gu, '(?)').replace(/\(\?\)(?:\s*\(\?\))+/g, '(?)');
    const cada = (x, f) => latim(x).split(/(?<=[.!?…]"?)\s+/).filter(y => y.trim()).forEach((y, i) => f(i ? ' ' + y : y));
    return {
      l,
      ouviu(t, idi, em) { cada(t, x => {
        const so = !/[\p{L}\d]/u.test(x), ant = l[l.length - 1]; if (so && !ant) return; let id = so ? ant.id : idi; id = /^pt/i.test(id || '') ? 'pt' : String(id || 'en').slice(0, 2).toLowerCase(); let u = l[l.length - 1];
        if (!u || u.fo || u.id !== id || em - u.em > 5000) { if (u) u.fo = true; u = { id, o: '', p: '', fo: false, fp: false, ini: em, em }; l.push(u); if (l.length > 80) l.shift(); }
        u.o = junto(u.o, x).replace(/\(\?\)\s+\(\?\)/g, '(?)'); u.em = em; const t = u.o.trim(); if ((FIM.test(t) && t.length > 24) || t.length > 280) u.fo = true;
      }); },
      traduziu(t, em) { cada(t, x => {
        const f = l.filter(u => u.id !== 'pt' && !u.fp); let u = f[0];
        // Ficou para trás: a tradução dele acabou sem ponto, ou não veio
        while (f.length > 1 && u.fo && (em - (u.tp || u.em) > 3500 || u.p.length > u.o.length * 1.5 + 20)) { u.fp = true; f.shift(); u = f[0]; }
        if (!u) { u = l.filter(z => z.id !== 'pt').pop(); if (!u) return; }
        u.p = junto(u.p, x); u.tp = em; if (u.fo && FIM.test(u.p.trim()) && u.p.length > u.o.length * 0.45) u.fp = true;
      }); }
    };
  }
  // Conversa gravada em trechos de uma ou duas frases, para a tradução ficar ao lado do que foi dito. Juntos, dão o texto exato
  function pedacos(x) {
    const o = []; for (const f of String(x || '').match(/[^.!?…]*(?:[.!?…]+["”']?(?:\s+|$)|[.!?…]+|$)/g) || []) {
      if (!f) continue; const u = o.length - 1; if (u >= 0 && (o[u].trim().length < 90 || !/[.!?…]["”']?\s+$/.test(o[u])) && o[u].length + f.length <= 300) o[u] += f; else o.push(f);
    }
    // Frase sem ponto que não acaba nunca: corta na vírgula ou no espaço, porque o serviço aceita até 600 letras por trecho
    return o.flatMap(p => { const r = []; while (p.length > 560) { const a = p.slice(0, 500), i = Math.max(a.lastIndexOf(', ') + 2, 0) > 200 ? a.lastIndexOf(', ') + 2 : a.lastIndexOf(' ') > 0 ? a.lastIndexOf(' ') + 1 : 500; r.push(p.slice(0, i)); p = p.slice(i); } return r.concat(p); });
  }
  // Código do trecho: se o texto for corrigido, o código muda e a tradução velha deixa de valer sozinha
  function codTrecho(x) { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of String(x).trim().replace(/\s+/g, ' ')) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
  // Cada fala com os trechos e o idioma de cada um. Trecho curto sem marca clara segue o idioma do anterior
  function emTrechos(falas, falaEm, comeca) { let id = comeca || 'pt'; return (falas || []).map(f => pedacos(f.x).map(x => { id = falaEm(x, id); return { x, id, k: codTrecho(x) }; })); }
  // Som ruim durante a gravação. Compara a voz (parte alta dos últimos 20 s) com o fundo (parte baixa).
  // Medido em 31/12/2026 pelo próprio gravador, com o volume automático ligado: voz perto fica acima de -20 dB e voz longe, com eco e
  // ruído, entre -33 e -40. Sala vazia quase não varia (menos de 1 dB). Só avisa depois de uns 30 s seguidos
  function medidor() {
    const l = []; let i = 0, visto = '', vezes = 0, agora = '';
    return pcm => {
      let s = 0; for (const v of pcm) s += v * v; l.push(10 * Math.log10(s / pcm.length / 1073741824 + 1e-12)); if (l.length > 200) l.shift(); if (++i % 50 || l.length < 200) return agora;
      const o = [...l].sort((a, b) => a - b), voz = o[180], dif = voz - o[20], q = voz < -85 ? 'morto' : voz > -55 && voz < -30 && dif >= 2.5 ? 'longe' : voz >= -30 && voz < -18 && dif < 6 ? 'ruido' : '';
      vezes = q === visto ? vezes + 1 : 1; visto = q; if (vezes >= (q ? 3 : 2)) agora = q; return agora;
    };
  }
  return { medidor, pedacos, codTrecho, emTrechos, pares, trocaTexto, corrige, corrigeResumo, poePar, podeSempre, diferenca, suspeitas, aprende, grafia, relogio, simples, cod, rotulos, paragrafos, faixas, encaixa, ajusta, semRepetir, fala, virou, lembra, vazios, completa, troca, emenda, frases, chaveAg, tituloAg, proximos, tipoAg, aPreparar, desfaz, markdown, agenda, agora, wav, dataBR };
});
