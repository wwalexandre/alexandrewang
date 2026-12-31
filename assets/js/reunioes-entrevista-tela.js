// Preparar, treinar e lembrar na hora, para entrevista, reunião ou estudo. Página privada.
// Este arquivo é público: cartões, preparos e avaliações vêm da tabela entrevista, que só abre para o dono logado.
(function () {
  'use strict';
  window.EntrevistaTela = function ({ h, bt, st, sb, api, pensa, dono, desenha, grava, som, erro, data, hoje, copia, semNet, antigas, usou }) {
    const E = window.ReunioesEntrevista, T = window.ReunioesTexto, Q = window.ReunioesArquivos, TR = window.ReunioesTrilha, A = window.ReunioesAudio, PA = window.ReunioesPastas, $ = i => document.getElementById(i), LOCAL = 0.5, CERTO = 0.4;
    let base = null, preps = [], avs = {}, ix = E.indice([]), busca = '', fazendo = '', falhou = '', apagando = '', quem = '', tr = { c: {}, dias: {} };
    const VAZIA = () => ({ tipo: 'reuniao', empresa: '', cargo: '', pessoa: '', idioma: 'pt', texto: '', dia: hoje(), arqs: [] }); let vaga = VAZIA();
    const ehEnt = p => !p || p.tipo === 'entrevista' || p.tipo === 'trilha' || !p.tipo, conj = p => (ehEnt(p) ? cartas() : []).concat((p && p.cartas) || []);
    const cartas = () => (base && base.cartas) || [], carta = (k, p) => conj(p).find(c => c.k === k), agoraISO = () => new Date().toISOString();
    // Tudo o que ele já sabe ou aprovou, num texto só: serve para confirmar um termo novo
    const conhece = async () => { if (!base) await carrega(); await saber(); const d = await copia.le('saber'); return JSON.stringify([cartas(), mem(), (d && d.notas) || []]); };
    const guarda = async (id, dados) => { const { error } = await sb.from('entrevista').upsert({ user_id: dono(), id, dados, atualizado_em: agoraISO() }, { onConflict: 'user_id,id' }); if (error) throw new Error('banco'); };
    // Notas de estudo do segundo cérebro: arquivo grande, então só baixa quando mudou e fica guardado no aparelho
    let sx = null, lendoSaber = null;
    const saber = () => (lendoSaber = lendoSaber || (async () => {
      let d = await copia.le('saber'); if (d) sx = PA.indice(d.notas);
      if (!semNet()) try { const { data: v } = await sb.from('entrevista').select('atualizado_em').eq('id', 'saber').maybeSingle(); if (v && (!d || d.em !== v.atualizado_em)) { const { data } = await sb.from('entrevista').select('dados').eq('id', 'saber').maybeSingle(); if (data) { d = { em: v.atualizado_em, notas: data.dados.notas }; sx = PA.indice(d.notas); copia.poe('saber', d); } } } catch (e) { /* segue com a cópia */ }
      if (!sx) lendoSaber = null;
    })().catch(() => { lendoSaber = null; }));
    const notas = (q, n) => (sx ? PA.procura(sx, q, n) : []).map(x => ({ t: x.t, x: x.x.slice(0, 800) }));
    async function carrega() {
      let l = null; if (!semNet()) { const { data, error } = await sb.from('entrevista').select('id,dados,atualizado_em').neq('id', 'saber'); if (!error) { l = data || []; copia.poe('entrevista', l); } }
      if (!l) l = await copia.le('entrevista'); if (!l) throw new Error('banco'); // sem internet, vale a última cópia deste aparelho
      base = null; preps = []; avs = {}; for (const x of l || []) { if (x.id === 'base') base = { ...x.dados, cartas: E.proprias(x.dados.cartas) }; else if (x.id === 'treino') tr = { c: {}, dias: {}, ...x.dados }; else if (x.id.startsWith('prep_')) preps.push({ id: x.id, em: x.atualizado_em, ...x.dados }); else avs[x.id.slice(3)] = x.dados; }
      const f = semNet() ? null : (await sb.from('central_docs').select('fichas:dados->e').eq('id', 'en_base').maybeSingle()).data; if (f && Array.isArray(f.fichas)) copia.poe('fichas', fichas = f.fichas); else fichas = (await copia.le('fichas')) || fichas;
      preps.sort((a, b) => ((a.criado || a.em) < (b.criado || b.em) ? 1 : -1)); ix = E.indice(cartas());
      if (preps.some(p => (p.trilha || []).some(x => x.c && !x.ok))) daCentral().catch(() => {});
    }
    // O que foi marcado ou mudou de dia na Central vale aqui
    async function daCentral() {
      const [f, n] = await Promise.all(['x_%', 'tn_%'].map(k => sb.from('central_docs').select('id,dados').like('id', k))), M = Object.fromEntries((f.data || []).concat(n.data || []).map(x => [x.id, x.dados || {}])); let mudou = false;
      for (const p of preps) { let eu = false; for (const x of p.trilha || []) { if (!x.c || x.ok) continue; const o = M['x_' + x.c], v = M['tn_' + x.c]; if (o && o.ok) { x.ok = o.at || hoje(); eu = true; } else if (v && !v.del && /^\d{4}-\d\d-\d\d$/.test(v.d) && v.d !== x.d) { x.d = v.d; eu = true; } } if (eu) { mudou = true; await grava1(p); } }
      if (mudou && /^#\/preparo/.test(location.hash) && !fazendo && !vaga.empresa && !vaga.texto) desenha();
    }
    // en guarda o idioma: '' é português, 'en' inglês, 'es' espanhol. Cartão sem aquele idioma aparece em português
    const LG = x => (x === 'en' || x === 'es' ? x : ''), N3 = en => (en === 'es' ? 2 : en ? 1 : 0), tag = en => en || 'pt-BR', emQue = en => ['português', 'inglês', 'espanhol'][N3(en)], tem = (c, en) => !!(en === 'es' ? c.pa : en ? c.ae : c.ap);
    const lado = (c, en) => (!tem(c, en) || !en ? { q: c.p, a: c.ap, l: c.pt } : en === 'es' ? { q: c.pq || c.p, a: c.pa, l: c.es } : { q: c.q, a: c.ae, l: c.en });
    const resposta = (a, l) => [h('p.abre', null, a), l && l.length > 0 && h('ul.tres', null, l.map(x => h('li', null, x)))];
    const TIPO = { trilha: 'Trilha de entrevista', entrevista: 'Entrevista', reuniao: 'Reunião ou alinhamento', estudo: 'Estudar um assunto' }, nomeVaga = p => (ehEnt(p) ? [p.empresa, p.cargo] : [p.empresa]).filter(Boolean).join(', ') || TIPO[p.tipo] || 'Entrevista';
    const LICAO = () => Object.values(avs).filter(a => a.r).sort((a, b) => (a.em < b.em ? 1 : -1)).slice(0, 3).flatMap(a => a.r.treinar || []);

    // ---------- Antes ----------
    const FALHA = { tipo: 'Não leio este formato. Use PDF, Word (docx), PowerPoint (pptx), Excel (xlsx), CSV, texto ou imagem.', grande: 'Arquivo grande demais. O limite é 20 MB.', arquivo: 'Não consegui abrir este arquivo. Ele pode estar com senha.' };
    // Lê no aparelho, manda para a IA estudar e guarda só o que saiu: cartões, fatos e nomes
    async function estuda(p, arq, diz) {
      const base = { nome: arq.name, idioma: p.idioma, assunto: [p.empresa, p.cargo, p.texto.slice(0, 300)].filter(Boolean).join('. ') }, l = []; let corte = false; diz('Lendo ' + arq.name); const x = await Q.le(arq);
      if (x.inteiro) { diz('Enviando ' + arq.name); const { url } = await api('subir', null, { mime: x.inteiro, tamanho: arq.size }), e = await fetch(url, { method: 'POST', headers: { 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' }, body: arq }); if (!e.ok) throw new Error('servico'); diz('Estudando ' + arq.name); l.push(await api('estudar', null, { ...base, uri: (await e.json()).file.uri, mime: x.inteiro, fim: true })); }
      else { if (x.texto.trim().length < 30) throw new Error('vazio'); const q = Q.partes(x.texto); corte = !!x.corte || q.sobra; for (let i = 0; i < q.l.length; i += 2) { diz('Estudando ' + arq.name + (q.l.length > 1 ? ', parte ' + (i + 1) + ' de ' + q.l.length : '')); l.push(...await Promise.all(q.l.slice(i, i + 2).map(y => pensa('estudar', null, { ...base, texto: y })))); } }
      const n = Math.max(1000, ...(p.cartas || []).map(c => c.k)), novas = l.flatMap(y => y.cartas).slice(0, 60).map((c, i) => ({ ...c, k: n + 1 + i, a: arq.name, v: '', cf: l[0].conferido })); p.cartas = (p.cartas || []).concat(novas); p.fatos = (p.fatos || []).concat([...(x.texto && /\.(xlsx|xlsm|csv|tsv)$/i.test(arq.name) ? Q.linhas(x.texto) : []), ...l.flatMap(y => y.fatos).slice(0, 200)].map(f => ({ x: f, a: arq.name }))); p.nomes = [...new Set((p.nomes || []).concat(l.flatMap(y => y.nomes)))].slice(0, 100);
      p.arqs = (p.arqs || []).concat({ nome: arq.name, resumo: l.map(y => y.resumo).filter(Boolean).slice(0, 2).join(' '), n: novas.length, f: l.reduce((z, y) => z + y.fatos.length, 0), corte, conferido: l[0].conferido });
    }
    const pensaPreparo = p => { const en = LG(p.idioma); return pensa('preparar', null, { tipo: ehEnt(p) ? 'entrevista' : 'reuniao', vaga: { empresa: p.empresa, cargo: p.cargo, pessoa: p.pessoa, idioma: p.idioma, texto: p.texto }, licoes: ehEnt(p) ? LICAO() : [], cartas: conj(p).slice(-200).map(c => ({ i: c.i, k: c.k, p: lado(c, en).q, x: lado(c, en).a })) }); };
    const comIdeias = p => { const n = Math.max(1000, ...(p.cartas || []).map(c => c.k)); p.cartas = (p.cartas || []).filter(c => !c.i).concat(((p.r && p.r.ideias) || []).map((c, i) => ({ ...c, k: n + 1 + i, v: '', i: 1 }))); if (p.r) delete p.r.ideias; };
    const novaTrilha = p => TR.monta({ tipo: p.tipo, en: p.idioma === 'en', hoje: hoje(), dia: p.dia, tem: { ideias: conj(p).some(c => c.i), arquivos: (p.cartas || []).some(c => c.a), principais: p.tipo === 'trilha' || (p.r && p.r.perguntas.length > 0) } });
    const grava1 = p => { const { id, em, ...d } = p; return guarda(id, d); }, central = l => sb.from('central_docs').upsert(l.map(([id, dados]) => ({ user_id: dono(), id, dados, atualizado_em: agoraISO() })), { onConflict: 'user_id,id' }).then(({ error }) => { if (error) throw new Error('rede'); });
    // Passo feito aqui aparece feito na Central, e o contrário também (ver carrega)
    async function fez(p, i) { const x = p.trilha && p.trilha[i]; if (!x || x.ok) return; x.ok = hoje(); try { await grava1(p); if (x.c) await central([['x_' + x.c, { ok: true, at: hoje() }]]); st('Passo feito.'); } catch (e) { x.ok = ''; st('O passo não foi salvo. Confira a internet.', true); } desenha(); }
    async function levaTrilha(p, b) { b.disabled = true; const n = Date.now(), l = p.trilha.map((x, i) => ({ x, c: x.c || n + i })).filter(y => !y.x.ok && !y.x.c); try { await central(l.map(({ x, c }) => ['tn_' + c, { t: ((/^(ler|ingles)$/.test(x.f) ? x.t : 'Treinar em voz alta, ' + x.t.toLowerCase()) + ': ' + nomeVaga(p)).slice(0, 150) + ' (' + x.min + ' min)', d: x.d < hoje() ? hoje() : x.d, g: '', at: hoje(), virou: true, u: '/reunioes/#/' + (x.f === 'ler' || x.f === 'ingles' ? 'preparo/' + p.id : 'treino/' + p.id + '/' + p.trilha.indexOf(x)) }])); l.forEach(({ x, c }) => { x.c = c; }); await grava1(p); st('A trilha está na Central, um passo em cada dia.'); } catch (e) { st('A trilha não foi para a Central. Tente de novo.', true); } desenha(); }
    async function criaTrilha(en) { if (fazendo) return; const id = 'prep_' + crypto.randomUUID(), p = { ...VAZIA(), dia: '', tipo: 'trilha', idioma: en || 'pt', empresa: 'Entrevista em ' + emQue(en), criado: agoraISO(), cartas: [], fatos: [], nomes: [], r: { foco: [], perguntas: [], historias: [], perguntar: [], faltam: [] } }; p.trilha = novaTrilha(p); try { await guarda(id, p); preps.unshift({ id, em: p.criado, ...p }); location.hash = '#/preparo/' + id; } catch (x) { st('A trilha não foi criada. Confira a internet.', true); } }
    function trilha(p) {
      const l = p.trilha; if (!l) return h('section', null, bt('Montar a trilha de treinos', async () => { p.trilha = novaTrilha(p); try { await grava1(p); } catch (e) { p.trilha = null; st('Não salvou. Tente de novo.', true); } desenha(); })); const v = TR.vez(l, hoje()), ok = l.filter(x => x.ok).length;
      return h('section.trilha', null, h('h2', null, 'Sua trilha'), h('p.g', null, ok === l.length ? 'Você fez todos os passos.' : ok + ' de ' + l.length + ' passos feitos.' + (v.atraso ? ' O próximo era para ' + T.dataBR(v.p.d) + ': faça hoje e siga em frente.' : '')),
        h('ol', null, l.map((x, i) => h('li' + (x.ok ? '.ok' : v && v.i === i ? '.vez' : ''), v && v.i === i ? { 'aria-current': 'step' } : null, h('span', null, h('b', null, x.t), h('small', null, x.ok ? 'Feito em ' + T.dataBR(x.ok) : (x.d === hoje() ? 'Hoje' : T.dataBR(x.d)) + ', ' + x.min + ' min')),
          x.f === 'ingles' ? h('span.row', null, h('a.volta', { href: '/ingles/', target: '_blank', rel: 'noopener' }, 'Abrir'), !x.ok && bt('Já fiz', () => fez(p, i), 'q')) : x.f === 'ler' ? !x.ok && bt('Já li', () => fez(p, i), 'q') : bt(x.ok ? 'Repetir' : 'Treinar', () => { location.hash = '#/treino/' + p.id + '/' + i; }, v && v.i === i ? '' : 'q', { 'aria-label': (x.ok ? 'Repetir: ' : 'Treinar: ') + x.t })))),
        l.some(x => !x.ok && !x.c) && bt('Pôr a trilha na Central', e => levaTrilha(p, e.target), 'q'));
    }
    async function comArquivos(p, arqs) { const ruim = []; for (const f of arqs) try { await estuda(p, f, x => { fazendo = x; desenha(); }); } catch (x) { if (/^(sessao|rede|dono)$/.test(x.message)) throw x; ruim.push(f.name + ': ' + (FALHA[x.message] || (x.message === 'vazio' ? 'Não achei texto. Se for digitalizado, mande em PDF.' : erro(x)))); } return ruim; }
    // ---------- Preparo que vem da agenda ----------
    // A ficha da entrevista, com cargo e quem estará, já existe na Central. O resto vem das gravações e das notas do mesmo assunto
    let fichas = [], naAg = '', falhouAg = '';
    const fichaDe = e => (T.tipoAg(e.t) === 'entrevista' && fichas.find(f => f && f.c && new RegExp('(?<![a-z0-9])' + T.simples(f.c).replace(/[^a-z0-9 ]/g, '.') + '(?![a-z0-9])').test(T.simples(e.t)))) || null;
    const prepDe = e => { const k = T.chaveAg(e); return preps.find(p => p.ev === k) || null; };
    async function vagaDe(e) {
      const f = fichaDe(e), tipo = T.tipoAg(e.t) || 'reuniao', nome = e.t.replace(/\s*\([^)]*\)\s*/g, ' ').trim(), l = v => (Array.isArray(v) ? v : []).map(x => (Array.isArray(x) ? x.join(': ') : String(x))), quando = 'Na agenda: ' + e.t + ', ' + T.dataBR(e.d) + ', das ' + e.h + ' às ' + e.a + '.';
      const alvo = nome.replace(/(?<![a-zà-ú])(reuni[aã]o|alinhamento|entrevista|t[eé]cnica|conversa|call|meeting|interview|prova|aula|curso|primeir[oa]|segund[oa]|dia)(?![a-zà-ú])/gi, ' '), ant = await passadas(alvo).catch(() => []); if (!sx) await Promise.race([saber(), new Promise(ok => setTimeout(ok, 4000))]); const nt = f ? [] : (sx ? PA.procura(sx, alvo, 2, 0.4) : []);
      const texto = [quando, f && f.dur, ...(f ? l(f.como) : []), ...(f && l(f.melhorar).length ? ['Pontos a melhorar nesta entrevista:', ...l(f.melhorar)] : []), ...(f && l(f.falta).length ? ['Ainda falta confirmar:', ...l(f.falta)] : []), ...ant.map(x => 'Conversa anterior (' + x.t + '): ' + x.x.slice(0, 600)), ...nt.map(x => 'Nota de estudo (' + x.t + '): ' + x.x.slice(0, 600))].filter(Boolean).join('\n').slice(0, 7000);
      return { tipo, empresa: String((f && f.n) || (tipo === 'entrevista' ? nome.split(':')[0] : nome)).slice(0, 120), cargo: String((f && f.vaga) || '').slice(0, 160), pessoa: String((f && f.quem) || '').slice(0, 160), idioma: /ingl[eê]s|english/i.test(e.t + ' ' + (f ? l(f.como).join(' ') : '')) ? 'en' : /espanhol|español/i.test(e.t) ? 'es' : 'pt', texto };
    }
    // O mesmo compromisso dá sempre o mesmo número: dois aparelhos abertos não criam dois preparos
    const idAg = async k => { const x = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('agenda|' + dono() + '|' + k)))].map(y => y.toString(16).padStart(2, '0')).join(''); return 'prep_' + x.slice(0, 8) + '-' + x.slice(8, 12) + '-5' + x.slice(13, 16) + '-a' + x.slice(17, 20) + '-' + x.slice(20, 32); };
    async function preparaEv(e, vai) {
      const ja = prepDe(e); if (ja) { if (vai) location.hash = '#/preparo/' + ja.id; return ja; } if (naAg) return null; const k = T.chaveAg(e); naAg = k; falhouAg = ''; mostraAg();
      try {
        const p = { ...VAZIA(), ...(await vagaDe(e)), dia: e.d, hora: e.h, ev: k, auto: true, arqs: [], cartas: [], fatos: [], nomes: [], criado: agoraISO() }, id = await idAg(k); p.r = await pensaPreparo(p); comIdeias(p); p.trilha = novaTrilha(p);
        await guarda(id, p); preps = preps.filter(x => x.id !== id); preps.unshift({ id, em: p.criado, ...p }); naAg = ''; if (vai) location.hash = '#/preparo/' + id; else mostraAg(); return p;
      } catch (x) { naAg = ''; if (vai) { falhouAg = k; mostraAg(); } return null; }
    }
    const mostraAg = () => { const a = document.activeElement; if (/^(#\/?(preparo)?)?$/.test(location.hash) && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) desenha(); };
    // Ao abrir o app: o compromisso que mudou de dia leva o preparo junto, e até 2 conversas novas são preparadas
    async function daSemana(ev, pode) {
      const hj = hoje(), chaves = new Set(ev.map(T.chaveAg));
      for (const p of preps.filter(p => p.ev && p.dia >= hj && !chaves.has(p.ev))) { const e = ev.find(x => T.tituloAg(T.chaveAg(x)) === T.tituloAg(p.ev) && !prepDe(x)); if (!e || !pode()) continue; const v = { ev: p.ev, dia: p.dia, hora: p.hora, trilha: p.trilha }; Object.assign(p, { ev: T.chaveAg(e), dia: e.d, hora: e.h }); if (!(p.trilha || []).some(x => x.ok || x.c)) p.trilha = novaTrilha(p); try { await grava1(p); } catch (x) { Object.assign(p, v); return; } }
      const fora = tr.ag || {}, l = T.aPreparar(ev, hj, k => fora[k] || preps.some(p => p.ev && (p.ev === k || (T.tituloAg(p.ev) === T.tituloAg(k) && p.dia >= hj)))).slice(0, 2);
      for (const e of l) { if (!pode() || fazendo) return; if (!await preparaEv(e)) return; }
    }
    const acaoAg = e => { const p = prepDe(e), k = T.chaveAg(e); return e.dia ? '' : p ? h('a.volta', { href: '#/preparo/' + p.id, 'aria-label': 'Ver o preparo de ' + e.t }, 'Ver preparo') : naAg === k ? h('small', { role: 'status' }, 'Preparando') : bt(falhouAg === k ? 'Tentar de novo' : 'Preparar', () => (semNet() ? st('Preparar precisa de internet.') : preparaEv(e, true)), 'lk', { disabled: !!naAg, 'aria-label': 'Preparar ' + e.t }); };
    async function prepara(e) {
      e.preventDefault(); if (fazendo) return; if (!vaga.empresa.trim() && !vaga.cargo.trim()) { falhou = ehEnt(vaga) ? 'Escreva pelo menos a empresa ou o cargo.' : 'Escreva o assunto.'; return desenha(); }
      const { arqs, mexeu, mais, ...v } = vaga, p = { ...v, dia: v.tipo === 'estudo' ? '' : v.dia, texto: v.texto.slice(0, 9000), arqs: [], cartas: [], fatos: [], nomes: [], criado: agoraISO() }, id = 'prep_' + crypto.randomUUID(); fazendo = 'Preparando'; falhou = ''; desenha();
      try {
        const ruim = await comArquivos(p, arqs); if (ruim.length && ruim.length === arqs.length) throw Object.assign(new Error('arq'), { diz: ruim.join(' ') });
        fazendo = 'Montando as perguntas prováveis'; desenha(); p.r = await pensaPreparo(p).catch(x => { if (!p.cartas.length) throw x; return { foco: [], perguntas: [], historias: [], perguntar: [], faltam: [] }; }); comIdeias(p); p.ruim = ruim; p.trilha = novaTrilha(p);
        await guarda(id, p); preps.unshift({ id, em: p.criado, ...p }); vaga = VAZIA(); fazendo = ''; location.hash = '#/preparo/' + id;
      } catch (x) { fazendo = ''; falhou = x.diz || erro(x); desenha(); }
    }
    async function maisArquivos(p, arqs) {
      if (fazendo || !arqs.length) return; falhou = ''; fazendo = 'Lendo'; desenha(); const c = structuredClone(p); try { c.ruim = await comArquivos(c, [...arqs]); fazendo = 'Montando as perguntas prováveis'; desenha(); c.r = await pensaPreparo(c).catch(() => c.r); if (c.r.ideias) comIdeias(c); const { id, em, ...d } = c; await guarda(id, d); preps = preps.map(x => (x.id === id ? c : x)); } catch (x) { falhou = erro(x); } fazendo = ''; desenha();
    }
    const ACEITA = '.pdf,.docx,.pptx,.xlsx,.xlsm,.csv,.txt,.md,.png,.jpg,.jpeg,.webp';
    const campo = (k, t, p, tipo) => [h('label', { for: 'v_' + k }, t), h('input', { id: 'v_' + k, type: tipo || 'text', maxlength: 160, autocomplete: 'off', value: vaga[k], placeholder: p, disabled: !!fazendo, input: e => { vaga[k] = e.target.value; if (k === 'dia') vaga.mexeu = true; } })];
    const PONTO = { influencia: 'Convencer e contar o resultado', curta: 'Responder mais curto', numero: 'Trazer um número', firmeza: 'Fechar com firmeza', tecnico: 'Conhecimento técnico', ingles: 'Inglês', escuta: 'Responder o que perguntaram', vicio: 'Vícios de fala', combinado: 'Sair com dono e data', preparo: 'Conhecer o assunto antes' };
    const pontos = () => E.repete(Object.values(avs), base && base.melhorar);
    const levar = t => bt('Levar para a Central', e => { const b = e.target; b.disabled = true; naCentral(t, hoje()).then(k => { if (!k) b.disabled = false; else b.textContent = 'Na Central'; }); }, 'lk');
    const painel = () => { const l = pontos().slice(0, 3); return l.length > 0 && h('section.melhora', null, h('h2', null, 'O que mais se repete nas suas conversas'), h('ol.pts', null, l.map(z => h('li', null, h('b', null, PONTO[z.tema] || z.tema), h('p', null, z.x), h('small', null, (z.onde.length === 1 ? 'Em 1 conversa: ' : 'Em ' + z.onde.length + ' conversas: ') + z.onde.slice(-4).join(', ')), ' ', levar(z.x))))); };
    let vendo = false, parte = '';
    function casa() {
      const l = Object.values(avs).filter(a => a.nums && (a.tipo || 'entrevista') === 'entrevista').sort((a, b) => (a.em < b.em ? -1 : 1)).slice(-8), ent = ehEnt(vaga), op = (nome, val, tx) => h('label.op', null, h('input', { type: 'radio', name: nome, checked: vaga[nome] === val, disabled: !!fazendo, change: () => { vaga[nome] = val; desenha(); } }), h('span', null, tx)), feitos = tr.dias[hoje()] || 0, hj1 = preps.map(p => ({ p, v: TR.vez(p.trilha, hoje()) })).filter(x => x.v && x.v.p.d <= hoje() && !(x.p.dia && x.p.dia < hoje())).sort((a, b) => ((a.p.dia || '9') < (b.p.dia || '9') ? -1 : 1))[0];
      if (!vaga.mexeu) vaga.dia = hoje(); // a página pode ter ficado aberta de um dia para o outro
      // A pauta e os arquivos vêm antes de tudo. O tipo e o dia já chegam marcados
      const abas = h('div.abas.duo2', { role: 'tablist', 'aria-label': 'Preparar ou treinar' }, [['', 'Preparar'], ['treinar', 'Treinar']].map(([k, n]) => bt(n, () => { parte = k; desenha(); $('pt_' + k).focus(); }, '', { role: 'tab', id: 'pt_' + k, 'aria-selected': String(parte === k) })));
      const trilhas = cartas().length > 0 && ['en', 'es', ''].some(x => !preps.some(p => p.tipo === 'trilha' && LG(p.idioma) === x)) && h('div.tri', null, h('h3', null, 'Criar uma trilha de treino'), h('div.row', null, ['en', 'es', ''].map(x => !preps.some(p => p.tipo === 'trilha' && LG(p.idioma) === x) && bt(emQue(x).replace(/^./, z => z.toUpperCase()), () => criaTrilha(x), 'q', { 'aria-label': 'Criar trilha em ' + emQue(x) }))));
      const prontas = (l, vazio) => l.length ? h('ul.preps', null, l.slice(0, 8).map(p => h('li', null, h('a', { href: '#/preparo/' + p.id }, h('b', null, nomeVaga(p)), h('small', null, [p.tipo === 'trilha' ? 'Trilha' : ehEnt(p) ? 'Entrevista' : p.tipo === 'estudo' ? 'Estudo' : 'Reunião', p.tipo === 'trilha' ? '' : p.dia && T.dataBR(p.dia), p.trilha && p.trilha.filter(x => x.ok).length + ' de ' + p.trilha.length + ' passos', p.arqs && p.arqs.length && p.arqs.length + (p.arqs.length === 1 ? ' arquivo' : ' arquivos')].filter(Boolean).join(', ')))))) : h('p.g', null, vazio);
      if (!parte) return [abas, h('section.prepf', { 'aria-labelledby': 'tit' }, h('h1', { id: 'tit', tabindex: '-1' }, 'Preparar uma conversa'), h('form', { submit: prepara },
        h('div', null, ent ? campo('empresa', 'Empresa', 'Nome certo da empresa') : campo('empresa', 'Assunto', 'Fechamento de estoque de janeiro'), ent && campo('cargo', 'Cargo', 'Analista sênior de planejamento'),
          h('label', { for: 'v_texto' }, ent ? 'Texto da vaga e o que você sabe' : 'Pauta e o que você já sabe'), h('textarea', { id: 'v_texto', maxlength: 9000, disabled: !!fazendo, placeholder: ent ? 'Cole aqui a descrição da vaga' : 'Contexto, dúvidas, o que ficou da última vez', input: e => { vaga.texto = e.target.value; } }, vaga.texto)),
        h('div', null, h('p.rot', null, 'Arquivos'), h('label.solta' + (fazendo ? '.off' : ''), null, h('b', null, 'Escolher arquivos'), h('small', null, 'PDF, Word, PowerPoint, Excel, CSV ou imagem, até 20 MB cada'), h('input', { type: 'file', multiple: true, accept: ACEITA, disabled: !!fazendo, change: e => { vaga.arqs = vaga.arqs.concat([...e.target.files]).slice(0, 8); desenha(); } })),
          vaga.arqs.length > 0 && h('ul.arqs', null, vaga.arqs.map((f, i) => h('li', null, h('span', null, f.name), bt('Tirar', () => { vaga.arqs = vaga.arqs.filter((x, j) => j !== i); desenha(); }, 'lk', { disabled: !!fazendo, 'aria-label': 'Tirar ' + f.name })))),
          h('p.g', null, 'O conteúdo vai para serviços gratuitos de IA, que podem usá-lo. Arquivo do trabalho só com autorização da empresa.'),
          h('fieldset', null, h('legend', null, 'O que é'), ['reuniao', 'entrevista', 'estudo'].map(v => op('tipo', v, TIPO[v]))), vaga.tipo !== 'estudo' && campo('dia', 'Dia da conversa', '', 'date')),
        h('details.mais.largo', { open: !!vaga.mais, toggle: e => { vaga.mais = e.target.open; } }, h('summary', null, vaga.tipo === 'estudo' ? 'Objetivo e idioma' : ent ? 'Com quem e idioma' : 'Com quem, objetivo e idioma'), !ent && campo('cargo', 'O que você quer sair sabendo ou decidido', 'Aprovar o plano de compras'), vaga.tipo !== 'estudo' && campo('pessoa', 'Com quem você vai falar', ent ? 'Nome e função: recrutador, gestor, diretor' : 'Nomes e áreas'), h('fieldset', null, h('legend', null, 'Idioma da conversa'), op('idioma', 'pt', 'Português'), op('idioma', 'en', 'Inglês'), op('idioma', 'es', 'Espanhol'))),
        h('div.largo', null, h('button.rec', { disabled: !!fazendo }, fazendo ? 'Preparando' : 'Preparar'), h('p.anda', { role: 'status' }, fazendo && fazendo !== 'av' ? fazendo : ''), falhou && !fazendo && h('p.erro', { role: 'alert' }, falhou)))),
      h('section.ag', null, h('h2', null, 'Preparadas'), prontas(preps.filter(p => p.tipo !== 'trilha'), 'Nenhuma ainda.'))];
      return [abas, h('div.duas', null,
        h('section.grava', { 'aria-labelledby': 'tit' }, h('h1', { id: 'tit', tabindex: '-1' }, 'Treinar em voz alta'),
          hj1 && h('p.dodia', null, h('span', null, 'Passo de hoje'), h('a', { href: '#/' + (/^(ler|ingles)$/.test(hj1.v.p.f) ? 'preparo/' + hj1.p.id : 'treino/' + hj1.p.id + '/' + hj1.v.i) }, hj1.v.p.t), h('small', null, nomeVaga(hj1.p) + ', ' + hj1.v.p.min + ' min')),
          h('div.row', null, bt('Treinar 5 perguntas', () => { location.hash = '#/treino/geral'; }, 'rec'), bt('Em inglês', () => { location.hash = '#/treino/geral/en'; }, 'q')), h('p.g', null, feitos ? 'Hoje você já treinou ' + feitos + (feitos === 1 ? ' resposta.' : ' respostas.') : 'Cerca de 6 minutos, com as perguntas que mais caem nas suas entrevistas.'),
          h('details.jaf', null, h('summary', null, 'Entrevista agora, sem preparo'), som(), h('div.row', null, bt('Começar agora', () => grava(null), 'rec', { id: 'eVai' })), h('p.g', null, 'Avise que está gravando. Algumas empresas proíbem ajuda de IA na entrevista: confira a regra antes.'))),
        h('section.ag', null, h('h2', null, 'Suas trilhas'), prontas(preps.filter(p => p.tipo === 'trilha'), 'Nenhuma ainda.'), trilhas, h('p', null, h('a.volta', { href: '#/preparo/cartoes' }, 'Ver seus ' + cartas().length + ' cartões de entrevista')))),
      painel(), l.length > 0 && h('details.dob', { open: vendo, toggle: e => { vendo = e.target.open; } }, h('summary', null, h('h2', null, 'Como você vem indo nas entrevistas')), h('div.tab', null, h('table', null, h('thead', null, h('tr', null, ['Entrevista', '"Né" a cada 100 palavras', 'Resposta média', 'Passou de 90 s', 'Respostas com número'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', null, l.map(a => h('tr', null, h('th', { scope: 'row' }, a.nome, h('small', null, data(new Date(a.em)))), h('td', null, String(a.nums.ne).replace('.', ',')), h('td', null, a.nums.media + ' s'), h('td', null, a.nums.longas + ' de ' + a.nums.respostas), h('td', null, a.nums.numero + ' de ' + a.nums.respostas)))))))];
    }
    const verCarta = (c, en, dica) => h('details.carta', null, h('summary', null, h('span', null, dica ? dica[0] : lado(c, en).q, dica && dica[1] && h('small', null, dica[1]))), h('div', { lang: tag(en) }, resposta(lado(c, en).a, lado(c, en).l)));
    // A atividade entra na Central do mesmo jeito que o botão de lá cria: tn_<número>
    async function naCentral(t, d) { const { error } = await sb.from('central_docs').upsert({ user_id: dono(), id: 'tn_' + Date.now(), dados: { t: t.slice(0, 200), d, at: agoraISO() }, atualizado_em: agoraISO() }, { onConflict: 'user_id,id' }); st(error ? 'Não foi para a Central. Tente de novo.' : 'Na Central, em ' + T.dataBR(d) + '.', !!error); return !error; }
    function preparo(p) {
      const r = p.r, en = LG(p.idioma), ent = ehEnt(p), bl = (t, l) => l && l.length > 0 && h('section', null, h('h2', null, t), h('ul.pts', null, l.map(x => h('li', null, x)))), vz = (() => { const v = TR.vez(p.trilha, hoje()); return v && !/^(ler|ingles)$/.test(v.p.f) ? v : null; })(), semK = new Set(r.perguntas.map(x => x.k)), ideias = (p.cartas || []).filter(c => c.i), resto = (p.cartas || []).filter(c => !c.i && !semK.has(c.k));
      return [h('p', null, h('a.volta', { href: '#/preparo' }, 'Preparar e treinar')), h('h1', { id: 'tit', tabindex: '-1' }, nomeVaga(p)), p.tipo !== 'trilha' && h('p.lead', null, [p.pessoa && 'Com ' + p.pessoa, p.dia && T.dataBR(p.dia), 'em ' + emQue(en)].filter(Boolean).join(', ')),
        p.auto && h('p.g', null, 'Preparei com a sua agenda, a Central e as suas gravações. Tem a pauta ou um arquivo? Junte no fim desta página que eu refaço as perguntas.'),
        (p.ruim || []).map(x => h('p.erro', { role: 'alert' }, x)),
        h('section.grava.ini', null, h('div.row', null, bt(vz ? 'Treinar: ' + vz.p.t.toLowerCase() : 'Treinar em voz alta', () => { location.hash = '#/treino/' + p.id + (vz ? '/' + vz.i : ''); }, 'rec')), !/estudo|trilha/.test(p.tipo) && [h('h2', null, 'Na hora da conversa'), som(), h('div.row', null, bt(ent ? 'Começar a entrevista' : 'Começar a reunião', () => grava(p), 'rec', { id: 'eVai' })), h('p.g', null, 'Avise que está gravando.')]),
        trilha(p),
        p.arqs && p.arqs.length > 0 && h('section', null, h('h2', null, 'O que ele estudou'), p.arqs.map(a => h('article.estu', null, h('h3', null, a.nome), h('p', null, a.resumo), h('p.g', null, a.n + ' cartões e ' + a.f + ' dados guardados.' + (a.corte ? ' O arquivo é longo: só o começo foi estudado.' : '') + (a.conferido ? '' : ' Confira os números no original: de PDF e imagem o site não consegue conferir sozinho.'))))),
        bl(ent ? 'O que quem entrevista quer ouvir' : 'O que vão querer saber', r.foco),
        r.perguntas.length > 0 && h('section', null, h('h2', null, 'Perguntas prováveis'), h('p.g', null, 'Responda em voz alta antes de abrir.'), r.perguntas.map(x => (carta(x.k, p) ? verCarta(carta(x.k, p), en, [x.p, x.dica]) : h('p.semc', null, h('b', null, x.p), h('small', null, x.dica || 'Sem resposta pronta.'))))),
        ideias.length > 0 && h('section', null, h('h2', null, 'Se perguntarem o que você faria'), h('p.g', null, 'São ideias comuns no mercado, e não coisas que você já fez. Diga "eu testaria".'), ideias.map(c => verCarta(c, en))),
        r.historias.some(x => carta(x.k, p)) && h('section', null, h('h2', null, 'Histórias para puxar'), r.historias.filter(x => carta(x.k, p)).map(x => verCarta(carta(x.k, p), en, [lado(carta(x.k, p), en).q, x.x]))), bl(ent ? 'Pergunte no fim' : 'Pergunte para sair com decisão', r.perguntar), bl(ent ? 'Pedem e você ainda não tem' : 'Os arquivos não respondem', r.faltam),
        resto.length > 0 && h('section', null, h('h2', null, 'Mais respostas dos arquivos'), resto.map(c => verCarta(c, en, [lado(c, en).q, [c.a, c.onde].filter(Boolean).join(', ')]))),
        p.tipo !== 'trilha' && h('section', null, h('label.solta' + (fazendo ? '.off' : ''), null, h('b', null, fazendo || 'Juntar mais arquivos'), h('small', null, 'As perguntas são refeitas com o que chegar'), h('input', { type: 'file', multiple: true, accept: ACEITA, disabled: !!fazendo, change: e => maisArquivos(p, e.target.files) })), falhou && !fazendo && h('p.erro', { role: 'alert' }, falhou)),
        h('footer.row', null, apagando === p.id ? [h('span', null, 'Apagar este preparo e o que foi estudado?'), bt('Apagar', async () => { const { error } = await sb.from('entrevista').delete().eq('id', p.id); if (error) return st('Não apagou. Tente de novo.'); if (p.ev) { tr.ag = { ...tr.ag, [p.ev]: 1 }; guarda('treino', tr).catch(() => {}); } const ab = (p.trilha || []).filter(x => x.c && !x.ok); if (ab.length) central(ab.map(x => ['tn_' + x.c, { t: x.t, d: x.d, del: true, at: hoje() }])).catch(() => {}); preps = preps.filter(x => x !== p); location.hash = '#/preparo'; }, 'per'), bt('Manter', () => { apagando = ''; desenha(); }, 'q')] : bt('Apagar preparo', () => { apagando = p.id; desenha(); }, 'lk'))];
    }

    // ---------- Treinar em voz alta ----------
    let R = null; const NTR = { boa: 'Boa resposta', media: 'Quase lá', fraca: 'Vale repetir' };
    const fala = (t, en) => { if (!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices(); u.lang = ['pt-BR', 'en-GB', 'es-MX'][N3(en)]; u.voice = v.find(x => x.lang.replace('_', '-') === u.lang) || v.find(x => x.lang.slice(0, 2) === u.lang.slice(0, 2)) || null; speechSynthesis.speak(u); };
    // Primeiro o que saiu fraco, depois o que nunca treinou (as que já caíram em entrevista vêm antes), depois o mais antigo
    const TEMA = { voce: /^(Apresenta|Início|Perfil)/, trajetoria: /^Trajet/, historias: /^(Hist|Influ|Result)/, tecnicas: /^(Técn|Dados|Estoque|Ferram)/, ideias: /^Ideias/ };
    function fila(p, en, f) {
      const id = p ? p.id : 'g', H = c => tr.c[id + ':' + (c.k || c.q)] || (p && c.k < 1000 && tr.c['g:' + c.k]) || null, peso = x => { const z = H(x); return !z ? (x.freq ? 1 : 2) : z.nota === 'fraca' ? 0 : z.nota === 'media' ? 3 : 4; }, l = [], de = cs => cs.forEach(c => { if (!l.some(x => x.k === c.k)) l.push({ k: c.k, q: lado(c, en).q, freq: !!c.v && !c.i }); }), prov = () => p.r.perguntas.forEach(x => l.push({ k: x.k, q: x.p, dica: x.dica, freq: 1 })), meus = p ? p.cartas || [] : [];
      if (!p) de(cartas()); else if (f === 'principais' || !f) { prov(); if (!f) de(meus); } else if (f === 'arquivos') de(meus.filter(c => c.a)); else if (f === 'ideias') de(meus.filter(c => c.i).concat(cartas().filter(c => TEMA.ideias.test(c.t)))); else if (TEMA[f]) de(cartas().filter(c => TEMA[f].test(c.t))); else { if (p.tipo !== 'trilha') { prov(); de(meus); } if (ehEnt(p)) de(cartas()); if (f === 'fracas') { const z = l.filter(x => { const y = H(x); return y && y.nota !== 'boa'; }); if (z.length > 1) l.splice(0, l.length, ...z); } }
      // O simulado mistura: uma de cada tema, sem repetir as duas últimas vezes
      if (f === 'simulado') { const g = {}; l.forEach(x => { const c = carta(x.k, p), n = (c && (c.t || (c.i ? 'i' : 'a'))) || 'p'; (g[n] = g[n] || []).push(x); }); Object.values(g).forEach(v => v.sort((a, b) => ((H(a) || {}).em || '').localeCompare((H(b) || {}).em || ''))); const o = []; for (let i = 0; o.length < 6 && i < 6; i++) for (const v of Object.values(g)) if (v[i] && o.length < 6) o.push(v[i]); return o; }
      return l.map((x, i) => ({ x, i, z: H(x) })).sort((a, b) => peso(a.x) - peso(b.x) || ((a.z && a.z.em) || '').localeCompare((b.z && b.z.em) || '') || a.i - b.i).slice(0, p ? 6 : 5).map(y => y.x);
    }
    function paraTreino() { if (R && R.mic) { R.mic.para(); R.mic = null; } if (window.speechSynthesis) speechSynthesis.cancel(); }
    function comecaTreino(p, en, i) { const f = i !== undefined && p && p.trilha && p.trilha[i] ? p.trilha[i].f : ''; paraTreino(); R = { p, en, passo: f ? i : -1, sim: f === 'simulado', guardadas: [], l: fila(p, en, f), i: 0, fase: 'pergunta', texto: '', feitas: [], chave: location.hash }; }
    async function ouveTreino() {
      const s = R; if (window.speechSynthesis) speechSynthesis.cancel(); s.fase = 'abrindo'; s.texto = ''; s.firme = ''; s.erro = ''; s.r = null; desenha();
      try { const mic = await A.escuta({ token: () => api('vivo', null, { vocab: ((s.p && s.p.nomes) || []).slice(0, 100), idiomas: A.IDIOMAS }), nivel: v => { const n = $('tN'); if (n) n.style.width = Math.min(100, Math.sqrt(v) * 130) + '%'; }, aviso: x => { const n = $('tA'); if (n) n.textContent = x ? 'O texto ao vivo falhou. Você pode escrever a resposta.' : ''; }, texto: (x, fim) => { if (R !== s || !/^(ouvindo|fechando)$/.test(s.fase)) return; s.texto = E.junta(s.firme, x); if (fim) s.firme = s.texto; const n = $('tT'); if (n) { n.value = s.texto; n.scrollTop = n.scrollHeight; } } }); if (R !== s) return mic.para(); s.mic = mic; s.fase = 'ouvindo'; s.de = Date.now(); }
      catch (e) { s.fase = 'escrita'; s.erro = e.message === 'sem-microfone' ? 'Não achei microfone. Escreva a resposta.' : 'O navegador não liberou o microfone. Libere no cadeado do endereço ou escreva a resposta.'; } desenha(); const n = $('tVai'); if (n) n.focus({ preventScroll: true });
    }
    const anota = (s, x, nota) => { const k = (s.p && !(x.k && x.k < 1000) ? s.p.id : 'g') + ':' + (x.k || x.q), d = hoje(), v = tr.c[k] || { n: 0 }; tr = { c: { ...tr.c, [k]: { n: v.n + 1, nota, em: agoraISO() } }, dias: { ...tr.dias, [d]: (tr.dias[d] || 0) + 1 } }; };
    async function avaliaTreino() {
      if (R.sim) return guardaSim();
      const s = R, x = s.l[s.i]; if (s.mic) { s.seg = Math.round((Date.now() - s.de) / 1000); s.fase = 'fechando'; s.mic.para(); s.mic = null; desenha(); await new Promise(ok => setTimeout(ok, 1600)); if (R !== s) return; } else s.seg = 0;
      if ((s.texto.match(/\S+/g) || []).length < 5) { s.fase = 'escrita'; s.erro = 'Ouvi pouco. Fale de novo ou escreva a resposta.'; return desenha(); } s.fase = 'avaliando'; s.erro = ''; desenha(); const c = carta(x.k, s.p), fatos = s.p && s.p.fatos ? E.acha(E.indice(s.p.fatos.map((f, i) => ({ k: i, p: f.x }))), x.q + ' ' + (c ? c.p : ''), 6).map(z => z.c.p) : [];
      try { s.r = await pensa('treinar', null, { pergunta: x.q, resposta: s.texto, referencia: (c && c.i ? '[IDEIA] ' : '') + [c && [lado(c, s.en).a, ...lado(c, s.en).l].join(' '), x.dica, ...fatos].filter(Boolean).join('\n').slice(0, 2500) }); s.fase = 'feito'; s.ne = (E.simples(s.texto).match(/\bne\b/g) || []).length; anota(s, x, s.r.nota); s.feitas[s.i] = s.r.nota; guarda('treino', tr).catch(() => st('O resultado deste treino não foi salvo. Confira a internet.', true)); }
      catch (e) { if (R !== s) return; s.fase = 'escrita'; s.erro = erro(e); } if (R === s) desenha();
    }
    // Simulado: responde tudo primeiro e só no fim vê a avaliação, como numa conversa de verdade
    async function guardaSim() {
      const s = R; if (s.mic) { s.seg = Math.round((Date.now() - s.de) / 1000); s.fase = 'fechando'; s.mic.para(); s.mic = null; desenha(); await new Promise(ok => setTimeout(ok, 1600)); if (R !== s) return; } else s.seg = 0;
      if ((s.texto.match(/\S+/g) || []).length < 5) { s.fase = 'escrita'; s.erro = 'Ouvi pouco. Fale de novo ou escreva a resposta.'; return desenha(); } s.guardadas.push({ i: s.i, texto: s.texto, seg: s.seg }); proxima();
    }
    async function corrigeSim(s) {
      s.corrigindo = true; for (const g of s.guardadas) { if (R !== s) return; if (g.r) continue; const x = s.l[g.i], c = carta(x.k, s.p); try { g.r = await pensa('treinar', null, { pergunta: x.q, resposta: g.texto, referencia: (c && c.i ? '[IDEIA] ' : '') + [c && [lado(c, s.en).a, ...lado(c, s.en).l].join(' '), x.dica].filter(Boolean).join('\n') }); g.erro = ''; s.feitas[g.i] = g.r.nota; anota(s, x, g.r.nota); } catch (e) { g.erro = erro(e); } if (R === s) desenha(); } s.corrigindo = false; guarda('treino', tr).catch(() => {}); if (R === s) desenha();
    }
    function proxima() { const s = R; paraTreino(); s.i++; s.fase = 'pergunta'; s.texto = ''; s.r = null; s.erro = ''; if (s.i >= s.l.length) { const n = s.sim ? s.guardadas.length : s.feitas.filter(Boolean).length; if (s.passo >= 0 && n * 2 >= s.l.length) fez(s.p, s.passo); if (s.sim && n) corrigeSim(s); } desenha(); const n = $('tVai') || $('tit'); if (n) n.focus({ preventScroll: true }); scrollTo(0, 0); if (s.l[s.i]) fala(s.l[s.i].q, s.en); }
    function treino(k) {
      const m = /^#\/treino\/(geral|prep_[0-9a-f-]{36})(\/en|\/es|\/\d+)?$/.exec(k), p = m && m[1] !== 'geral' ? preps.find(x => x.id === m[1]) : null; if (!m || (m[1] !== 'geral' && !p)) return [h('p', null, h('a.volta', { href: '#/preparo' }, 'Preparar e treinar')), h('p.vazio', null, 'Este preparo não existe mais.')];
      const en = LG(p ? p.idioma : (m[2] || '').slice(1)), np = p && m[2] ? +m[2].slice(1) : undefined; if ((!R || R.chave !== k) && (p || base)) comecaTreino(p, en, np); if (!R || !R.l.length) return [h('p', null, h('a.volta', { href: '#/preparo' }, 'Preparar e treinar')), h('p.vazio', null, 'Ainda não há perguntas para treinar aqui.')];
      const s = R, x = s.l[s.i], fim = s.i >= s.l.length, volta = h('p', null, h('a.volta', { href: p ? '#/preparo/' + p.id : '#/preparo' }, 'Sair do treino'));
      const vz = p && TR.vez(p.trilha, hoje()), segue = vz && vz.i !== s.passo && !/^(ler|ingles)$/.test(vz.p.f), feitas = s.feitas.filter(Boolean).length;
      if (fim) return [volta, h('h1', { id: 'tit', tabindex: '-1' }, s.sim ? 'Simulado feito' : 'Treino feito'), h('p.lead', { role: 'status' }, s.corrigindo ? 'Lendo as suas respostas: ' + feitas + ' de ' + s.guardadas.length + '.' : feitas ? s.feitas.filter(n => n === 'boa').length + ' de ' + feitas + ' respostas saíram boas. As fracas voltam primeiro na próxima vez.' : 'Você pulou todas. Tente responder pelo menos uma.'),
        s.sim && s.guardadas.map(g => h('details.carta', null, h('summary', null, h('span', null, s.l[g.i].q, h('small' + (g.r ? '.n_' + g.r.nota : ''), null, g.r ? NTR[g.r.nota] : g.erro || 'Na fila'))), h('div', null, h('p', null, g.texto), g.r && [h('p', null, h('b', null, g.r.mude)), g.r.lingua.length > 0 && h('ul.lin', null, g.r.lingua.map(y => h('li', null, h('s', null, y.de), h('b', null, y.para), h('small', null, y.porque)))), g.r.abre && resposta(g.r.abre, g.r.l)]))), s.sim && !s.corrigindo && s.guardadas.some(g => !g.r) && h('p', null, bt('Avaliar as que faltaram', () => corrigeSim(s))),
        h('div.row', null, segue && vz.p.d <= hoje() ? bt('Próximo passo: ' + vz.p.t.toLowerCase(), () => { location.hash = '#/treino/' + p.id + '/' + vz.i; }) : bt('Treinar mais', () => { comecaTreino(p, en, np); desenha(); }, 'q'), !p && ['', 'en', 'es'].filter(x => x !== en).map(x => bt('Treinar em ' + emQue(x), () => { location.hash = '#/treino/geral' + (x && '/' + x); }, 'q')), en === 'en' && h('a.volta', { href: '/ingles/' }, 'Abrir o Treino de inglês'))];
      const passa = proxima, L = tag(en), c = carta(x.k, p), escreve = /^(ouvindo|fechando|escrita)$/.test(s.fase);
      return [volta, h('section.grava.treino', null, h('p.g', null, (s.sim ? 'Simulado, pergunta ' : 'Pergunta ') + (s.i + 1) + ' de ' + s.l.length), h('h1', { id: 'tit', tabindex: '-1', lang: L }, x.q), window.speechSynthesis && !escreve && bt('Ouvir a pergunta', () => fala(x.q, en), 'lk'),
        escreve && [h('div.niv', { 'aria-hidden': 'true' }, h('i', { id: 'tN' })), h('textarea', { id: 'tT', lang: L, 'aria-label': 'Sua resposta', placeholder: s.fase === 'ouvindo' ? 'Fale. O texto aparece aqui.' : 'Escreva a sua resposta', input: e => { s.texto = s.firme = e.target.value; } }, s.texto), h('p.g', { id: 'tA' })], s.erro && h('p.erro', { role: 'alert' }, s.erro),
        /^(abrindo|fechando|avaliando)$/.test(s.fase) ? h('p.sts', { role: 'status' }, { abrindo: 'Abrindo o microfone', fechando: 'Fechando o texto', avaliando: 'Lendo a sua resposta' }[s.fase]) : s.fase === 'pergunta' ? h('div.row', null, bt('Responder', ouveTreino, 'rec', { id: 'tVai' }), bt('Pular', passa, 'q')) : s.fase === 'ouvindo' ? h('div.row', null, bt('Terminei', avaliaTreino, 'rec', { id: 'tVai' })) : s.fase === 'escrita' ? h('div.row', null, bt(s.sim ? 'Guardar e seguir' : 'Avaliar', avaliaTreino, 'rec', { id: 'tVai' }), bt('Falar de novo', ouveTreino, 'q')) : null),
        s.fase === 'feito' && s.r && h('div.volta-t', { role: 'status' }, h('h2.n_' + s.r.nota, null, NTR[s.r.nota]), h('p.lead', null, s.r.mude), s.r.bom && h('p', null, s.r.bom), s.seg > 0 && h('p.g', null, 'Você falou ' + s.seg + ' segundos' + (en ? '.' : ' e disse "né" ' + s.ne + (s.ne === 1 ? ' vez.' : ' vezes.')) + (s.seg > 90 ? ' Tente fechar em até 90.' : '')),
          s.r.lingua.length > 0 && h('section', null, h('h2', null, en ? 'Seu ' + emQue(en) : 'Diga assim'), h('ul.lin', null, s.r.lingua.map(y => h('li', null, h('s', { lang: L }, y.de), h('b', { lang: L }, y.para), h('small', null, y.porque))))), s.r.faltou.length > 0 && h('section', null, h('h2', null, 'Faltou dizer'), h('ul.pts', null, s.r.faltou.map(y => h('li', null, y)))),
          s.r.abre && h('section.melhor', null, h('h2', null, 'Uma versão melhor'), h('div', { lang: L }, resposta(s.r.abre, s.r.l)), window.speechSynthesis && bt('Ouvir', () => fala([s.r.abre, ...s.r.l].join('. '), en), 'lk')), c && h('details.carta', null, h('summary', null, 'Ver o cartão'), h('div', { lang: L }, resposta(lado(c, en).a, lado(c, en).l), c.onde && h('p.g', null, [c.a, c.onde].join(', ')))),
          h('div.row', null, bt(s.i + 1 < s.l.length ? 'Próxima pergunta' : 'Fechar o treino', passa, 'rec'), bt('Falar de novo', ouveTreino, 'q')))];
    }

    // Trocar um cartão guarda a versão anterior
    async function trocaCarta(n) { const v = carta(n.k), l = v ? cartas().map(c => (c === v ? { ...c, ...n } : c)) : cartas().concat({ t: 'Das entrevistas', v: '', a: '', n: '', ...n, k: Math.max(0, ...cartas().map(c => c.k)) + 1 }), nova = { ...base, cartas: l, antes: ((base && base.antes) || []).concat(v ? { em: agoraISO(), c: v } : []).slice(-60) }; await guarda('base', nova); base = nova; ix = E.indice(l); }
    function cartoes() {
      const w = E.simples(busca), l = cartas().filter(c => !w || E.simples([c.p, c.q, c.ap, c.t].join(' ')).includes(w)), edita = (c, en) => h('textarea', { 'aria-label': 'Resposta em ' + emQue(en) + ': ' + c.p, lang: tag(en), rows: 5, change: async e => { const x = e.target.value.split('\n').map(y => y.trim()).filter(Boolean); if (x.length < 2) { e.target.value = [lado(c, en).a, ...lado(c, en).l].join('\n'); return st('Deixe a frase de abertura e pelo menos uma linha.'); } try { await trocaCarta({ ...carta(c.k), ...[{ ap: x[0], pt: x.slice(1, 4) }, { ae: x[0], en: x.slice(1, 4) }, { pa: x[0], es: x.slice(1, 4) }][N3(en)] }); st('Cartão salvo.'); } catch (z) { st('Não salvou. Tente de novo.', true); } } }, [lado(c, en).a, ...lado(c, en).l].join('\n'));
      return [h('p', null, h('a.volta', { href: '#/preparo' }, 'Entrevistas')), h('div.cab', null, h('h1', { id: 'tit', tabindex: '-1' }, 'Seus cartões'), h('input', { id: 'cBus', type: 'search', 'aria-label': 'Buscar nos cartões', placeholder: 'Buscar uma pergunta', value: busca, input: e => { busca = e.target.value; const p = e.target.selectionStart; desenha(); $('cBus').focus(); $('cBus').setSelectionRange(p, p); } })), h('p.g', null, 'A primeira linha é a frase de abertura. As outras três são a memória. Toque no texto para mudar.'),
        !l.length && h('p.vazio', null, cartas().length ? 'Nenhum cartão tem essas palavras.' : 'Seus cartões ainda não foram carregados.'), l.map(c => h('details.carta', null, h('summary', null, h('span', null, c.p, h('small', null, (c.i ? 'Ideia, não experiência. ' : '') + c.q))), h('div.dois', null, edita(c, ''), edita(c, 'en'), tem(c, 'es') && edita(c, 'es'))))];
    }
    function tela(k) { const m = /^#\/preparo\/(prep_[0-9a-f-]{36})$/.exec(k), p = m && preps.find(x => x.id === m[1]); if (k.startsWith('#/treino')) return treino(k); return k === '#/preparo/cartoes' ? cartoes() : p ? preparo(p) : casa(); }

    // ---------- Durante ----------
    const PONTE = { pt: 'Boa pergunta. Deixa eu pensar no melhor exemplo.', en: 'Good question. Let me think of the best example.', es: 'Buena pregunta. Déjeme pensar en el mejor ejemplo.' }, PONTE_R = { pt: 'Boa pergunta. Deixa eu conferir esse ponto.', en: 'Good question. Let me check that point.', es: 'Buena pregunta. Déjeme revisar ese punto.' };
    let G = null, S = null, rel;
    // leve: gravação comum. Mostra dica só quando os cartões ajudam, e não chama a IA a toda hora
    function nova(g, prep, leve) { G = g; const l = conj(prep), f = (prep && prep.fatos) || []; S = { prep, l, ix: E.indice(l), fx: E.indice(f.map((x, i) => ({ k: i, p: x.x }))), ultima: '', vez: 0, em: 0, atual: null, antes: [], muda: null, leve: !!leve }; clearTimeout(rel); saber(); if (!base) carrega().then(() => { if (base && G === g && !g.fim) { nova(g, prep, leve); pinta(); } }).catch(() => {}); }
    // Desligar só esconde: o que já foi respondido volta quando ele liga de novo
    const descansa = () => { clearTimeout(rel); if (S) S.muda = null; }, volta = g => { if (G !== g || !S) nova(g, null, true); };
    const resumoPrep = p => (p ? [(ehEnt(p) ? 'Empresa: ' : 'Assunto: ') + p.empresa, (ehEnt(p) ? 'Cargo: ' : 'Objetivo: ') + p.cargo, 'Com quem: ' + p.pessoa, 'O que quer ouvir: ' + ((p.r && p.r.foco) || []).join(' ')].join('\n').slice(0, 1500) : '');
    // O texto ao vivo chama isto a cada mudança. Espera a frase parar de crescer e só então responde
    function ouve() {
      if (!S || !G || !G.dica || !G.g || G.g.outroCalado()) return; const q = E.pergunta((G.texto + ' ' + G.parcial).slice(-900)); if (!q || E.mesma(S.ultima, q)) return;
      if (S.muda === q) return; S.muda = q; clearTimeout(rel); rel = setTimeout(() => { S.muda = null; responde(q); }, Math.max(/\?\s*$/.test(q) ? 600 : 1500, (S.leve ? 8000 : 2500) - (Date.now() - S.em)));
    }
    function ajuda() { if (!S) return; const t = (G.texto + ' ' + G.parcial).trim().slice(-900); if (t.length < 6) { S.atual = { aviso: semNet() ? 'Sem internet eu não consigo ouvir. Escreva a pergunta embaixo: os seus cartões respondem na hora.' : 'Ainda não ouvi nada. Fale ou espere a pergunta.' }; pinta(); if (semNet() && $('eP')) $('eP').focus(); return; } clearTimeout(rel); S.muda = null; responde(E.pergunta(t) || t.slice(-300), t, true); }
    // Pergunta escrita: vale mesmo quando o texto ao vivo não pegou
    function escrita(e) { e.preventDefault(); const c = $('eP'), t = c.value.trim(); if (!S || t.length < 6) return; c.value = ''; clearTimeout(rel); S.muda = null; if (semNet()) return responde(t, t, true, true); c.value = t; fundo(); }
    // O serviço grátis recusa de vez em quando: tenta mais uma vez antes de avisar. "dono" é a gravação que acabou de começar e ainda não chegou ao banco
    async function socorro(id, v) { try { return await api('ajudar', id, v); } catch (e) { if (!/^(servico|tempo|cota|dono)$/.test(e.message)) throw e; await new Promise(ok => setTimeout(ok, 1500)); return api('ajudar', id, v); } }
    // As perguntas olham os últimos minutos da conversa, não só a última frase
    async function conselho() {
      if (!S) return; const s = S, t = (G.texto + ' ' + G.parcial).trim().slice(-3000), en = LG(E.idioma(t.slice(-600))), q = 'O que perguntar agora'; clearTimeout(rel); s.muda = null; const vez = ++s.vez;
      if (semNet()) { troca({ aviso: 'Esta sugestão precisa de internet. Escreva a pergunta embaixo: os seus cartões e as contas funcionam sem ela.' }); pinta(); if ($('eP')) $('eP').focus(); return; }
      if (t.length < 40) { troca({ aviso: 'Ainda ouvi pouco. Espere a conversa andar e toque de novo.' }); return pinta(); }
      const at = { q, en, conselho: true, fixa: true, desde: Date.now(), espera: true, outras: [] }; troca(at); pinta();
      try { const r = await socorro(G.id, { pedido: 'perguntar', trecho: t, idioma: en || 'pt', fatos: E.doAssunto(E.acha(s.fx, t.slice(-900), 30).map(x => x.c.p), (s.prep && s.prep.nomes) || [], t).slice(0, 12), preparo: resumoPrep(s.prep) }); at.a = r.abre; at.l = r.l; } catch (e) { at.aviso = 'A IA não respondeu. Toque de novo em alguns segundos.'; }
      at.espera = false; if (S === s && vez === s.vez) pinta();
    }
    // Arquivo que chega no meio da conversa: estuda, junta aos cartões e, se havia pergunta sem resposta, responde de novo
    async function arquivoAgora(arqs) {
      if (!S || !arqs.length || S.lendo) return; const g = G, diz = x => { if (S && G === g) { S.lendo = x; const n = $('eF'); if (n) n.textContent = x; } }; diz('Lendo');
      const velho = S.prep, p = velho ? structuredClone(velho) : { ...VAZIA(), tipo: 'entrevista', dia: '', id: 'prep_' + crypto.randomUUID(), empresa: ('Arquivos de ' + g.titulo).slice(0, 160), criado: agoraISO(), cartas: [], fatos: [], nomes: [], r: { foco: [], perguntas: [], historias: [], perguntar: [], faltam: [] } }, ruim = []; let n = 0;
      for (const f of [...arqs].slice(0, 8)) try { await estuda(p, f, diz); n++; } catch (x) { ruim.push(f.name + ': ' + (FALHA[x.message] || (x.message === 'vazio' ? 'Não achei texto.' : erro(x)))); }
      if (n) { p.em = agoraISO(); preps = [p, ...preps.filter(x => x.id !== p.id)]; grava1(p).catch(() => st('O arquivo vale nesta conversa, mas não foi salvo para depois.', true)); }
      if (!S || G !== g) return; if (n) { S.prep = p; S.l = conj(p); S.ix = E.indice(S.l); S.fx = E.indice(p.fatos.map((x, i) => ({ k: i, p: x.x }))); }
      S.lendo = ''; const e = $('eF'); if (e) e.textContent = [n && (n === 1 ? 'Arquivo estudado. As respostas já usam o que está nele.' : n + ' arquivos estudados. As respostas já usam o que está neles.'), ...ruim].filter(Boolean).join(' ');
      const a = S.atual; if (n && a && a.q && !a.c && !a.conselho && !a.espera) responde(a.q, a.q, true);
    }
    const mem = () => (base && base.memoria) || [];
    // Os fatos da carreira que têm a ver com a pergunta, e sempre os limites: o que ele não fez
    const lembra = (q, en) => { const l = mem(), t = l.filter(x => !x.n).map((x, i) => ({ k: i, p: x.p, q: x.q, pq: x.s, v: x.v, x })); return [...E.acha(E.indice(t), q, 8).map(y => y.c.x), ...l.filter(x => x.n)].map(x => (en === 'es' && x.s) || (en ? x.q : x.p)); };
    // A conversa até agora, inteira: G.texto guarda só o fim, as linhas guardam tudo
    const dito = n => ((G && G.linhas && G.linhas.length ? G.linhas.map(x => x.x).join(' ') : (G && G.texto) || '') + ' ' + ((G && G.parcial) || '')).trim().slice(-n);
    // Mandar para a IA: vai a conversa toda, os fatos e as notas do segundo cérebro. A resposta chega primeiro; a internet, logo depois
    // Conversas passadas sobre o mesmo assunto, pelos resumos que já estão no aparelho
    let velhas = { l: null, ix: null };
    async function passadas(q) {
      const l = await antigas(); if (velhas.l !== l.length) velhas = { l: l.length, ix: PA.indice(l.map(m => { const r = m.resumo; return { t: m.titulo + ', ' + data(new Date(m.inicio)), x: [r.resumo, ...(r.decisoes || []).map(x => 'Decidido: ' + x), ...(r.acoes || []).map(x => 'Combinado: ' + x.o), ...(r.pontos || []).map(p => p.t + ': ' + p.x)].filter(Boolean).join(' ') }; })) };
      return PA.procura(velhas.ix, q, 3, 0.2).map(x => ({ t: x.t, x: x.x.slice(0, 900) }));
    }
    async function fundo(pergunta) {
      if (!S) return; if (usou) usou('fundo'); const s = S, c = $('eP'), escrito = (pergunta || (c && c.value) || '').trim(), t = dito(14000);
      if (semNet()) { if (escrito.length < 6) return ajuda(); if (c && !pergunta) c.value = ''; return responde(escrito, escrito, true, true); }
      if (s.atual && s.atual.lendo && escrito.length < 6) return; clearTimeout(rel); s.muda = null; const vez = ++s.vez;
      if (t.length < 30 && escrito.length < 6) { troca({ aviso: 'Ainda ouvi pouco. Espere a conversa andar ou escreva a pergunta embaixo.' }); return pinta(); }
      if (c && !pergunta) c.value = ''; const alvo = escrito || t.slice(-900), en = LG(E.idioma(escrito || t.slice(-600))), at = { q: escrito, en, conselho: true, lendo: true, fixa: true, desde: Date.now(), espera: true, outras: [] }, q0 = escrito || E.pergunta(t.slice(-900)) || '', lo = q0 && local(q0, en); if (lo) { at.rapida = lo.ideias || lo.tec || lo.forte; at.ponte = !at.rapida; s.ultima = q0; } troca(at); pinta(); mostra();
      await Promise.race([saber(), new Promise(ok => setTimeout(ok, 1500))]); const ant = await Promise.race([passadas(escrito || q0 || t.slice(-400)).catch(() => []), new Promise(ok => setTimeout(() => ok([]), 1200))]), n = notas(alvo, 8), fp = (s.prep && s.prep.fatos) || [];
      try {
        const r = await socorro(G.id, { pedido: 'fundo', conversa: t, trecho: escrito, idioma: en || 'pt', memoria: lembra(alvo, en), cartas: E.acha(s.ix, alvo, 6).map(({ c: x }) => ({ k: x.k, i: x.i, p: lado(x, en).q, x: [lado(x, en).a, ...lado(x, en).l].join(' ') })), fatos: E.acha(s.fx, alvo, fp.length > 24 ? 24 : 12).map(x => x.c.p), conceitos: [window.ReunioesIdeias.guia(alvo, en), window.ReunioesConceitos.guia(alvo, en)].filter(Boolean).join('\n'), saber: n, antigas: ant, preparo: resumoPrep(s.prep) });
        at.fundo = r; at.a = r.diga; at.l = []; at.q = r.q || at.q; at.busca = r.busca; at.notas = ((sx && [escrito, r.busca, r.q].filter(Boolean).map(x => PA.procura(sx, x, 2, 0.4)).find(x => x.length)) || []).map(x => x.t).filter((x, i, l) => l.indexOf(x) === i); at.desde = Date.now(); if (at.rapida) at.outras = [at.rapida];
      } catch (e) { at.aviso = 'A IA não respondeu. Toque de novo em alguns segundos.'; at.c = at.rapida || null; if (c && !pergunta && !c.value) c.value = escrito; }
      at.espera = at.lendo = false; if (at.fundo) at.card = 'diga'; if (S !== s) return; if (vez === s.vez || s.atual === at) pinta(); if (at.busca) pesquisa(at);
    }
    // Botão Pesquisar: a IA lê o fim da conversa, descobre a dúvida e só então procura
    function procura() {
      if (!S) return; const c = $('eP'), escrito = ((c && c.value) || '').trim(), t = dito(3000); clearTimeout(rel); S.muda = null;
      if (semNet()) { troca({ aviso: 'Pesquisar precisa de internet. Escreva a pergunta embaixo: os seus cartões e as contas funcionam sem ela.' }); return pinta(); }
      if (t.length < 30 && escrito.length < 6) { troca({ aviso: 'Ainda ouvi pouco. Espere a conversa andar ou escreva embaixo o que pesquisar.' }); return pinta(); }
      if (c) c.value = ''; ++S.vez; const at = { q: escrito, en: LG(E.idioma(escrito || t.slice(-600))), conselho: true, fixa: true, desde: Date.now(), outras: [] }; troca(at); pesquisa(at); mostra();
    }
    // Pesquisa na internet: só a dúvida sai, sem nomes, e a tela mostra de onde veio. Se falhar, dá para tentar de novo
    async function pesquisa(a) {
      if (!S || (a.web && !a.web.falhou)) return; const s = S, p = s.prep; a.web = { espera: true }; a.fixa = true; a.desde = Date.now(); if (s.atual === a) pinta();
      try { const r = await socorro(G.id, { pedido: 'web', trecho: a.busca || a.q, ...(a.busca ? { para: a.q } : { conversa: dito(3000) }), assunto: p && ehEnt(p) ? [p.empresa, p.cargo].filter(Boolean).join(', ') : '', idioma: a.en || 'pt' }); a.web = r; if (!a.q && r.q) a.q = r.q; } catch (e) { a.web = { falhou: true }; }
      if (S === s && s.atual === a) pinta();
    }
    // Pergunta nova: o começo da resposta tem de estar à vista, e não atrás do topo fixo
    const mostra = () => { const n = $('eA'); if (!n) return; const t = document.querySelector('.comdica .topo'), alto = t && getComputedStyle(t).position === 'sticky' ? t.offsetHeight + 8 : 0, y = n.getBoundingClientRect().top, av = $('eAv'), aj = document.querySelector('.ajudas'); if (y < alto || y > innerHeight * 0.6 || (av && aj && av.getBoundingClientRect().bottom > aj.getBoundingClientRect().top)) scrollBy({ top: (n.closest('.cena') || n).getBoundingClientRect().top - alto, behavior: 'auto' }); };
    const troca = a => { if (S.atual && (S.atual.c || S.atual.a || (S.atual.web && S.atual.web.abre))) S.antes = [S.atual, ...S.antes.filter(x => x.q !== S.atual.q)].slice(0, 4); S.atual = a; };
    // O que já está no aparelho responde na hora: ideia, conceito ou cartão
    function local(q, en) {
      const caso = E.pedeCaso(q), fp = (S.prep && S.prep.fatos) || [], arq = fp.length > 0 && E.soDoArquivo(q, fp.map(x => x.x), S.l.filter(c => !c.a)), top = E.daUltima(E.acha(S.ix, q, 14), q, base && base.ultima).filter(x => !(caso && x.c.i) && !(arq && !x.c.a)).slice(0, 12), forte = top[0] && top[0].nota >= LOCAL && !top[0].c.a && tem(top[0].c, en) ? top[0].c : null, ideias = caso || arq || forte ? null : window.ReunioesIdeias.acha(q), tc = arq || ideias ? null : window.ReunioesConceitos.acha(q, mem()), tec = tc && !tc.so && forte && top[0].nota >= 0.6 && !/\d/.test(q) ? null : tc;
      return { caso, fp, arq, top, ideias, tec, forte };
    }
    async function responde(q, trecho, pediu, fixa) {
      // O que ele pediu por botão ou por escrito fica 15 segundos na tela: a pergunta nova entra como botão
      if (!pediu && S.atual && S.atual.fixa && Date.now() - S.atual.desde < (S.atual.fundo || S.atual.lendo || S.atual.web ? 90000 : 15000)) { S.ultima = q; S.atual.nova = q; return pinta(); }
      const vez = ++S.vez, s = S, en = LG(E.idioma(q)), { caso, fp, arq, top, ideias, tec, forte } = local(q, en), ks = new Set(top.map(x => x.c.k)); S.ultima = q; S.em = Date.now();
      troca({ q, en, fixa, c: ideias || tec || forte, espera: !(tec && tec.so), outras: ideias ? [] : top.slice(!tec && forte ? 1 : 0, 3).map(x => x.c), desde: Date.now() }); pinta(); if (pediu || !S.viu) { S.viu = true; mostra(); } const at = S.atual; if (tec && tec.so) return;
      const perto = E.acha(s.fx, q + ' ' + top.slice(0, 2).map(x => x.c.p).join(' '), 12).map(x => x.c.p), fatos = arq ? E.fatosDe(q, fp.map(x => x.x), s.l.filter(c => !c.a), perto) : perto;
      try {
        const r = await socorro(G.id, { tipo: ehEnt(s.prep) ? 'entrevista' : 'reuniao', fatos, cartas: s.l.filter(c => !(caso && c.i) && !arq).map(c => ({ i: c.i, k: c.k, ...(tem(c, en) ? {} : { s: 0 }), p: lado(c, en).q, ...(ks.has(c.k) ? { x: [lado(c, en).a, ...lado(c, en).l].join(' ') } : {}) })), trecho: (trecho || q), antes: dito(2600), saber: notas(q, 4), memoria: lembra(q, en), conceitos: [!caso && window.ReunioesIdeias.guia(q, en), window.ReunioesConceitos.guia(q, en)].filter(Boolean).join('\n'), idioma: en || 'pt', preparo: resumoPrep(s.prep) });
        if (S !== s) return;
        // Conversa fiada ou vídeo tocando: não ocupa a tela, volta o que estava antes
        if (r.tipo === 'fora' && !pediu) { if (S.atual === at) S.atual = S.antes.shift() || null; return pinta(); }
        const l = r.k.map(k => s.l.find(c => c.k === k)).filter(Boolean); at.espera = false; const parece = top.find(x => x.c === l[0]), veio = r.serve === 'sim' || !r.abre || (r.tipo === 'ela' && parece && parece.nota >= CERTO && !l[0].a) ? { c: l[0] } : { a: r.abre, l: r.l || [], ideia: r.ideia, mais: r };
        // Se você já começou a ler o cartão, ele não troca embaixo dos seus olhos: a outra opção vira um botão
        if (at.c && veio.c === at.c) at.outras = l.slice(1).concat(at.outras).filter((c, i, z) => c !== at.c && z.indexOf(c) === i).slice(0, 3); else if (at.c && (!at.c.tec || Date.now() - at.desde > 2500)) { if (veio.c) at.outras = [veio.c, ...at.outras.filter(c => c !== veio.c)].slice(0, 3); else at.alt = veio; }
        else { at.outras = l.concat(at.c || [], at.outras).filter((c, i, z) => c !== veio.c && z.indexOf(c) === i).slice(0, 3); at.c = veio.c || null; at.a = veio.a; at.l = veio.l; at.mais = veio.mais; at.ideia = veio.ideia; if (!at.c && !at.a) at.aviso = ehEnt(s.prep) ? 'Não achei uma resposta pronta. Conte o caso mais próximo.' : 'Não está nos seus arquivos. Diga que vai confirmar e volte com a resposta.'; }
        if (r.web && !at.c && !fatos.length) pesquisa(at);
        at.ms = Date.now() - at.desde;
      } catch (e) { at.espera = false; if (!at.c) { at.c = top[0] && top[0].nota >= 0.3 ? top[0].c : null; at.outras = top.slice(at.c ? 1 : 0, 3).map(x => x.c); at.aviso = at.c ? (semNet() ? 'Sem internet para chamar a IA.' : 'Sem confirmação da IA.') + ' Este é o cartão mais parecido.' : (semNet() ? 'Sem internet para chamar a IA.' : 'A IA não respondeu.') + ' Veja se um destes ajuda ou toque em Mandar para a IA.'; } }
      if (S === s && vez === S.vez) pinta(); else if (S === s) pinta();
    }
    // A conta e o exemplo vêm logo depois da resposta direta
    const conta = (c, x, m, en) => [c && h('p.conta', null, c), x && h('p.exemplo', null, h('b', null, ['Exemplo: ', 'Example: ', 'Ejemplo: '][N3(en)]), x), m && h('p.g', null, m)];
    const minha = (t, en) => h('p.minha', null, h('b', null, ['Seu caso: ', 'Your case: ', 'Su caso: '][N3(en)]), t);
    // ---------- Cards ----------
    // A resposta vira cards curtos, um por vez e sempre no mesmo lugar: dá para ir e voltar sem rolar. O primeiro é a frase para dizer
    const ROT = { diga: ['Diga', 'Say', 'Diga'], pontos: ['Pontos', 'Points', 'Puntos'], esquema: ['Esquema', 'Outline', 'Esquema'], conta: ['Conta', 'Math', 'Cuenta'], caso: ['Seu caso', 'Your case', 'Su caso'], volta: ['Pergunte', 'Ask back', 'Pregunte'] };
    const COMO = /^(como|quais (os )?passos|how|what steps|c[oó]mo)\b|processo|passo a passo|process|steps|etapas|pasos/i;
    function cards(a) {
      const o = [], en = N3(a.en), l = a.en || 'pt', poe = (k, r, ...c) => { const x = c.flat(3).filter(Boolean); if (x.length) o.push({ k, r: r || ROT[k][en], c: x, l }); }, abre = t => t && h('p.abre', null, t), tres = x => x && x.length > 0 && h('ul.tres', null, x.map(y => h('li', null, y)));
      const contaC = (c, x, m) => (c || x) && poe('conta', c ? '' : ['Exemplo', 'Example', 'Ejemplo'][en], conta(c, x, m, a.en));
      const c = a.lendo && a.rapida ? a.rapida : a.c, r = c && lado(c, a.en);
      if (c) {
        poe('diga', '', abre(r.a)); if (c.tec) { contaC(c.conta[en], c.ex[en], r.l[0]); poe('pontos', '', tres(r.l.slice(1))); poe('caso', '', c.minha[en] && abre(c.minha[en])); } else poe('pontos', '', tres(r.l)); if (c.a && c.onde) o.forEach(x => { if (x.k === 'diga') x.c.push(h('p.g', null, 'De ' + c.a + ', ' + c.onde)); });
      } else if (a.fundo) {
        const f = a.fundo; poe('diga', '', abre(f.diga));
        if (f.l.length > 1) poe('esquema', '', h('div.esq' + (COMO.test(a.q || '') ? '.flu' : ''), null, f.l.map((x, i) => bt(x.t, () => { a.card = 'p' + i; pinta(); }, '', { 'aria-label': 'Abrir: ' + x.t }))));
        f.l.forEach((x, i) => poe('p' + i, x.t, h('h3', null, x.t), h('p.txt', null, x.x))); contaC(f.conta, f.ex, ''); poe('caso', '', f.minha && abre(f.minha)); poe('volta', '', f.volta && abre(f.volta));
      } else if (a.a) { poe('diga', '', abre(a.a)); poe('pontos', '', tres(a.l)); if (a.mais) { contaC(a.mais.conta, a.mais.ex, ''); poe('caso', '', a.mais.minha && abre(a.mais.minha)); } }
      else if (a.espera && (!a.conselho || a.ponte)) poe('diga', '', h('p.abre.ponte', null, (ehEnt(S.prep) ? PONTE : PONTE_R)[l])); else if (a.aviso) poe('diga', 'Aviso', h('p.txt', null, a.aviso));
      const w = a.web; if (w) poe('web', 'Internet', w.espera ? h('p.txt', null, 'Pesquisando na internet') : w.falhou ? [h('p.txt', null, 'A pesquisa não respondeu.'), bt('Pesquisar de novo', () => pesquisa(a), 'chip')] : [abre(w.abre), tres(w.l), h('p.g', { lang: 'pt' }, 'Fontes: ' + w.fontes.join(', '))]);
      const vai = (t, f, p) => bt(t, f, 'chip', p), outra = x => { troca({ q: S.atual.q, en: S.atual.en, c: x, outras: [S.atual.c, ...(S.atual.outras || [])].filter(y => y && y !== x).slice(0, 3) }); pinta(); };
      const m = [a.q && !a.conselho && !a.espera && vai('Aprofundar com a IA', () => fundo(a.q)), a.q && !a.conselho && !a.web && vai('Pesquisar na internet', () => { a.card = 'web'; pesquisa(a); }), a.c && ['', 'en', 'es'].filter(x => x !== a.en && tem(a.c, x) && (!a.en || !x)).map(x => vai('Ver em ' + emQue(x), () => { a.en = x; a.card = 'diga'; pinta(); })), a.alt && vai('Outra resposta', () => { const x = a.alt; a.alt = null; a.outras = [a.c, ...a.outras].slice(0, 3); a.c = null; a.a = x.a; a.l = x.l; a.mais = x.mais; a.ideia = x.ideia; a.card = 'diga'; pinta(); }), (a.outras || []).map(x => vai(lado(x, a.en).q, () => outra(x), { lang: l })), S.antes.map(x => vai('Antes: ' + (x.c ? lado(x.c, x.en).q : x.q || 'Pesquisa').slice(0, 60), () => volta1(x)))].flat().filter(Boolean);
      const nt = a.fundo && [a.fundo.antes && 'Usei a sua conversa: ' + a.fundo.antes, a.notas && a.notas.length > 0 && 'Notas suas parecidas: ' + a.notas.join('; ')].filter(Boolean).map(t => h('p.g', null, t));
      if (m.length || (nt && nt.length)) o.push({ k: 'mais', r: 'Mais', l: 'pt', c: [m.length > 0 && h('div.chips', null, m), nt].flat().filter(Boolean) }); return o;
    }
    const volta1 = x => { S.antes = S.antes.filter(y => y !== x); troca(x); pinta(); };
    // Texto comprido encolhe até caber: ninguém rola a tela no meio de uma entrevista
    function cabe(n) { n.style.fontSize = ''; const h0 = n.clientHeight; if (!h0) return; for (let k = 96; k >= 60 && n.scrollHeight > h0 + 1; k -= 4) n.style.fontSize = k + '%'; }
    let lista = [];
    function anda(d) {
      const a = S && S.atual; if (!a || !lista.length) return; const i = lista.findIndex(x => x.k === a.card) + d;
      if (i < 0) { if (S.antes[0]) volta1(S.antes[0]); return; } if (i >= lista.length) return; a.card = lista[i].k; pinta();
    }
    const estado = a => (a.conselho ? (a.lendo ? 'Lendo a conversa e as suas notas' + (a.rapida ? '. Comece por aqui' : '') : a.espera ? 'Pensando no que foi dito' : a.fundo ? (a.fundo.reserva ? 'IA reserva, mais fraca. Confira antes de dizer.' : 'Resposta da IA. Confira antes de dizer.') : a.a ? 'Sugestão da IA. Use se fizer sentido.' : '') : a.espera ? (a.c ? 'Conferindo' : 'Buscando a sua resposta. Diga a frase acima e respire.') : a.aviso && (a.c || a.a) ? a.aviso : (a.c ? a.c.i : a.ideia) ? (a.c && a.c.i === 2 ? ['Jeito de agir: diga "eu faria"', 'Jeito de agir: diga "I would"', 'Jeito de agir: diga "yo haría"'] : ['Ideia do mercado: diga "eu testaria"', 'Ideia do mercado: diga "I would"', 'Ideia do mercado: diga "yo probaría"'])[N3(a.en)]
      : a.a && !a.c ? (a.mais && a.mais.tipo === 'conceito' ? 'Explicação da IA. Confira antes de dizer.' : a.mais && a.mais.tipo === 'arquivo' ? 'Montada agora com os seus arquivos. Confira antes de dizer.' : 'Montada agora com os seus fatos. Confira antes de dizer.') : '');
    function pinta() {
      const n = $('eA'); if (!n || !S) return; const a = S.atual;
      if (!a) { lista = []; n.replaceChildren(h('p.esp', null, 'A resposta aparece aqui quando fizerem uma pergunta.'), h('p.g', null, 'Ou toque em Mandar para a IA quando precisar.'), ...pontos().slice(0, 1).map(z => h('p.minha', null, h('b', null, 'Lembre: '), z.x))); return; }
      lista = cards(a); let i = lista.findIndex(x => x.k === a.card); if (i < 0) { i = 0; a.card = lista[0] ? lista[0].k : 'diga'; } const at = lista[i], foco = document.activeElement && n.contains(document.activeElement) && document.activeElement.id;
      const c = h('div.card', { id: 'eC', lang: at && at.l, role: 'group', 'aria-roledescription': 'card', 'aria-label': at ? at.r + ', ' + (i + 1) + ' de ' + lista.length : '' }, at && at.c);
      const q = a.q && (a.q.length > 170 ? '...' + a.q.slice(-165) : a.q), ini = i === 0 && S.antes.length > 0;
      n.replaceChildren(h('p.perg', { lang: a.en || 'pt', title: a.q || null }, q || (a.conselho ? 'O que perguntar agora' : '')),
        h('div.rots', { role: 'group', 'aria-label': 'Cards' }, lista.map((x, k) => bt(x.r, () => { a.card = x.k; pinta(); }, '', { id: 'cr_' + x.k, 'aria-pressed': String(k === i) }))),
        h('div.cartao', null, c, h('div.sts', { role: 'status' }, a.nova ? bt('Perguntaram: ' + a.nova.slice(-90), () => { const x = a.nova; a.nova = ''; responde(x, x, true); }, 'chip.novo') : estado(a))),
        h('div.vaivem', null, bt(ini ? 'Pergunta anterior' : 'Voltar', () => anda(-1), 'q', { id: 'eVo', disabled: i === 0 && !ini }), h('span', { 'aria-hidden': 'true' }, lista.length ? (i + 1) + ' de ' + lista.length : ''), bt('Avançar', () => anda(1), 'q', { id: 'eAv', disabled: i >= lista.length - 1 })));
      cabe(c); const rt = $('cr_' + a.card); if (rt) { const b = rt.parentNode; b.scrollLeft = rt.offsetLeft - b.offsetLeft - 40; } if (foco && $(foco)) { const f = $(foco); (f.disabled ? $(foco === 'eAv' ? 'eVo' : 'eAv') : f).focus({ preventScroll: true }); }
    }
    // Dedo para o lado no celular e setas do teclado no computador
    let dedo = null;
    document.addEventListener('touchstart', e => { const c = e.target.closest && e.target.closest('#eC'); dedo = c && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    document.addEventListener('touchend', e => { if (!dedo) return; const t = e.changedTouches[0], x = t.clientX - dedo[0], y = t.clientY - dedo[1]; dedo = null; if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.6) anda(x < 0 ? 1 : -1); }, { passive: true });
    document.addEventListener('keydown', e => { if (!$('eC') || e.ctrlKey || e.altKey || e.metaKey || !/^Arrow(Left|Right)$/.test(e.key) || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || document.querySelector('dialog[open]')) return; e.preventDefault(); anda(e.key === 'ArrowRight' ? 1 : -1); });
    // Um botão principal, que serve para tudo. Os outros três são menores, para não competir com ele
    const aoVivo = () => [h('div.memoria', { id: 'eA' }),
      h('div.ajudas', null, bt('Mandar para a IA', () => fundo(), '', { id: 'eIA' }), bt('Pesquisar', procura, 'q', { id: 'eWeb', 'aria-label': 'Pesquisar na internet' }), bt('O que perguntar', conselho, 'q'),
        h('label.arq.q', null, 'Arquivo', h('input', { type: 'file', 'aria-label': 'Subir arquivo', multiple: true, accept: ACEITA, change: e => { arquivoAgora([...e.target.files]); e.target.value = ''; } }))),
      h('form.pede', { submit: escrita }, h('input', { id: 'eP', type: 'text', maxlength: 400, autocomplete: 'off', 'aria-label': 'Escreva uma pergunta', placeholder: 'Ou escreva a pergunta aqui' }), h('button.q', null, 'Mandar')), h('p.sts', { id: 'eF', role: 'status' })];
    // Escolha na tela de gravar: de onde vêm as dicas
    const fontes = () => [['cartoes', 'Sim, dos seus cartões'], ...preps.filter(p => p.tipo !== 'trilha').slice(0, 6).map(p => [p.id, 'Sim, do preparo ' + nomeVaga(p)]), ['nao', 'Não, só transcrever']];

    // ---------- Depois ----------
    const marca = (id, nome, prep) => { avs[id] = { nome, em: agoraISO(), prep: prep ? prep.id : '', tipo: ehEnt(prep) ? 'entrevista' : prep.tipo }; return guarda('av_' + id, avs[id]); };
    const antes = id => [...((base && base.melhorar) || []).map(a => a.de + ': ' + a.x), ...Object.entries(avs).filter(([k, a]) => k !== id && a.r).sort((a, b) => (a[1].em < b[1].em ? -1 : 1)).flatMap(([, a]) => a.r.treinar.map(x => a.nome + ': ' + x))].slice(-9);
    async function avalia(m, eu) {
      fazendo = 'av'; falhou = ''; desenha(); const r = T.rotulos(m), cods = Object.keys(r).filter(c => r[c] === eu), meu = f => cods.includes(f.n + '-' + f.p);
      try {
        const nums = E.mede(m.falas, meu), res = await pensa('avaliar', m.id, { eu, codigos: cods, tipo: (avs[m.id] && (avs[m.id].tipo || 'entrevista')) || (window.ReunioesDocumento.entrevista(m) ? 'entrevista' : 'reuniao'), memoria: mem().map(x => x.p), antes: antes(m.id), cartas: cartas().slice(0, 200).map(c => ({ i: c.i, k: c.k, p: c.p, x: [c.ap, ...c.pt].join(' ') })) });
        // Pergunta que um cartão de ideia responde: mostra o cartão, que já está em forma de proposta
        res.perguntas.forEach(x => { const c = carta(x.k); if (c && c.i) { const o = lado(c, LG(E.idioma(x.p))); x.abre = o.a; x.l = o.l; } });
        const a = { ...(avs[m.id] || { tipo: window.ReunioesDocumento.entrevista(m) ? 'entrevista' : 'reuniao' }), nome: m.titulo.replace(/^Entrevista:? ?/, '') || 'Entrevista', em: m.inicio, eu, nums, r: res }; await guarda('av_' + m.id, a); avs[m.id] = a;
      } catch (x) { falhou = erro(x); } fazendo = ''; desenha();
    }
    // Quem é ele nesta conversa: o nome que ele já confirmou antes ou, em entrevista, quem fala muito e quase não pergunta
    const souEu = m => { const n = [...new Set(Object.values(T.rotulos(m)))], ja = Object.values(avs).map(a => a.eu).filter(x => x && !/^Pessoa \d/.test(x)); return n.find(x => ja.includes(x)) || ((avs[m.id] ? (avs[m.id].tipo || 'entrevista') === 'entrevista' : window.ReunioesDocumento.entrevista(m)) ? E.candidato(m.falas, f => T.rotulos(m)[f.n + '-' + f.p]) : ''); };
    // Toda conversa que termina vira melhoria sozinha, se der para saber quem é ele e se ela não for curta
    async function sozinha(m) { if (!m || fazendo || !m.falas.length || m.falas.some(f => f.v) || m.duracao_s < (window.ReunioesDocumento.entrevista(m) ? 120 : 240)) return; if (!base) await carrega(); if (avs[m.id] && avs[m.id].r) return; const eu = souEu(m); if (eu) await avalia(m, eu); }
    // Gravação antiga, importada ou que ficou para trás: entra na fila sozinha, até 3 por vez que a página abre. Cada uma é tentada 2 vezes neste aparelho
    let emDia = false;
    async function poeEmDia(lista, le) {
      if (emDia || semNet()) return 0; emDia = true; let n = 0, tent = {}; try { tent = JSON.parse(localStorage.getItem('reunioes_licao') || '{}'); } catch (e) { /* começa do zero */ }
      try {
        if (!base) await carrega();
        for (const x of lista) {
          if (n > 2 || G) break; if (x.estado !== 'pronta' || !x.resumo || (avs[x.id] && avs[x.id].r) || (tent[x.id] || 0) > 1 || !window.ReunioesDocumento.entrevista(x) || x.duracao_s < 120) continue;
          tent[x.id] = (tent[x.id] || 0) + 1; localStorage.setItem('reunioes_licao', JSON.stringify(tent)); n++; await sozinha(await le(x.id)); if (falhou) break;
        }
      } catch (e) { /* tenta na próxima vez */ } finally { emDia = false; } return n;
    }
    // Palavra corrigida: a avaliação foi feita sobre a palavra errada. Só não refaz se ele já aprovou ou descartou cartão dela
    async function refaz(m) { const a = avs[m.id]; if (!a || !a.r || !a.eu || fazendo || (a.r.cartas || []).some(x => x.fim)) return; if (!base) await carrega(); await avalia(m, a.eu); }
    const NOTA = { boa: 'Boa', media: 'Dá para melhorar', fraca: 'Treine esta' };
    function depois(m, vai) {
      if (!m.falas.length || m.falas.some(f => f.v)) return h('p.vazio', null, 'A avaliação abre quando a transcrição terminar.');
      const a = avs[m.id] || {}, nomes = [...new Set(Object.values(T.rotulos(m)))], eu = quem && nomes.includes(quem) ? quem : a.eu && nomes.includes(a.eu) ? a.eu : souEu(m);
      const pede = h('section', null, h('h2', null, a.r ? 'Avaliar de novo' : 'Quem é você nesta conversa?'), h('div.row', { role: 'group', 'aria-label': 'Quem é você' }, nomes.map(n => bt(n, () => { quem = n; desenha(); }, n === eu ? '' : 'q', { 'aria-pressed': String(n === eu) }))), h('div.row', null, bt(fazendo === 'av' ? 'Avaliando' : 'Avaliar minhas respostas', () => avalia(m, eu), 'rec', { disabled: !!fazendo || !eu })), falhou && h('p.erro', { role: 'alert' }, falhou)); if (!a.r) return pede;
      const r = a.r, n = a.nums, decide = async (i, sim) => { const c = r.cartas[i]; try { if (sim) await trocaCarta({ k: c.k, p: c.p, q: c.q, ap: c.ap, pt: c.pt, ae: c.ae, en: c.en }); const nv = { ...a, r: { ...r, cartas: r.cartas.map((x, j) => (j === i ? { ...x, fim: sim ? 'sim' : 'nao' } : x)) } }; await guarda('av_' + m.id, nv); avs[m.id] = nv; st(sim ? 'Cartão guardado. Já vale na próxima entrevista.' : 'Descartado.'); } catch (e) { st('Não salvou. Tente de novo.', true); } desenha(); };
      const l = (t, x) => x.length > 0 && h('section', null, h('h2', null, t), h('ul.pts', null, x.map(y => h('li', null, y))));
      // Avaliação antiga não tem nota por critério: a tela segue como era
      const cr = r.criterios || [], br = x => String(x).replace('.', ','), topo = cr.length > 2 && r.nota != null && h('section.placar', null, h('div', null, h('p.nota', null, h('b', null, br(r.nota)), ' de 10'), h('p.g', null, 'Média dos critérios, dada pela IA. Serve para comparar uma conversa com a outra.'), window.ReunioesGrafico.svg({ f: 'radial', t: 'Nota por critério', un: '', max: 10, p: cr.map(x => ({ r: x.c, v: x.n })) }, 300).no),
        h('ul.crit', null, cr.slice().sort((x, y) => x.n - y.n).map(x => h('li', null, h('b', null, x.c), h('span', null, br(x.n)), h('p', null, x.porque)))));
      return [topo, l('Mude na próxima', r.treinar), l('Seu plano até lá', r.plano || []), (r.proximas || []).length > 0 && h('section', null, h('h2', null, 'Podem perguntar na próxima'), h('ul.pts', null, r.proximas.map(x => h('li', null, x))), h('p', null, h('a.q', { href: '#/treino/geral' }, 'Treinar respostas'))), r.antes && h('p.g', null, r.antes), l('Funcionou', r.bom), r.estudar && r.estudar.length > 0 && h('section', null, h('h2', null, 'Estude antes da próxima'), h('ul.pts', null, r.estudar.map(x => h('li', null, h('b', null, x.t), h('p', null, x.x), levar('Estudar: ' + x.t))))),
        n && h('section', null, h('h2', null, 'Seu jeito de falar'), h('p', null, 'Você disse "né" ' + String(n.ne).replace('.', ',') + ' vezes a cada 100 palavras. Suas respostas duraram ' + n.media + ' segundos em média, e ' + n.longas + ' de ' + n.respostas + ' passaram de 90 segundos. Você citou número em ' + n.numero + ' de ' + n.respostas + '.'), h('p.g', null, 'Compare com as outras em ', h('a', { href: '#/preparo' }, 'Entrevistas'), '.')),
        r.perguntas.length > 0 && h('section', null, h('h2', null, 'Pergunta por pergunta'), r.perguntas.map(x => h('details.carta', null, h('summary', null, h('span', null, x.p, h('small.n_' + x.nota, null, NOTA[x.nota]))), h('div', null, h('p', null, x.porque), x.abre && [h('p.g', null, 'Uma resposta melhor'), resposta(x.abre, x.l)], x.t && bt('Ver na conversa, ' + x.t, () => vai(x.t.split(':').reduce((s, y) => s * 60 + +y, 0)), 'lk'))))),
        r.cartas.some(c => !c.fim) && h('section', null, h('h2', null, 'Cartões novos para você aprovar'), h('p.g', null, 'Só entram na sua memória se você guardar.'), r.cartas.map((c, i) => !c.fim && h('article.prop', null, h('h3', null, c.p), carta(c.k) && h('p.g', null, 'Hoje: ' + carta(c.k).ap), resposta(c.ap, c.pt), h('details', null, h('summary', null, 'Em inglês'), h('div', { lang: 'en' }, resposta(c.ae, c.en))), h('div.row', null, bt(carta(c.k) ? 'Trocar o cartão' : 'Guardar cartão', () => decide(i, true)), bt('Descartar', () => decide(i, false), 'q'))))), pede];
    }
    // O ponto que mais se repete nas avaliações dos últimos dois meses
    const temaForte = () => { const n = {}, NM = { influencia: 'convencer com resultado', curta: 'respostas curtas', numero: 'dizer um número', firmeza: 'fechar com segurança', tecnico: 'conhecimento técnico', ingles: 'inglês', escuta: 'responder ao que perguntaram', vicio: 'tirar o "né"', combinado: 'sair com dono e data', preparo: 'conhecer a empresa antes' }; for (const a of Object.values(avs)) if (a.r && Date.now() - Date.parse(a.em) < 60 * 864e5) for (const t of new Set(a.r.temas || [])) if (NM[t]) n[t] = (n[t] || 0) + 1; const [t, q] = Object.entries(n).sort((x, y) => y[1] - x[1])[0] || []; return q > 1 ? { t: NM[t], n: q } : null; };
    return { temaForte, semPreparo: ev => ev.filter(e => !e.dia && !prepDe(e)).length, av: id => avs[id] || null, acaoAg, daSemana, abaPreparar: () => { parte = ''; }, carrega, tela, nova, sozinha, poeEmDia, conhece, refaz, descansa, volta, fontes, prep: id => preps.find(p => p.id === id) || null, ouve, pinta, aoVivo, marca, depois, naCentral, eh: id => !!avs[id] && (avs[id].tipo || 'entrevista') === 'entrevista', nomes: id => { const p = avs[id] && preps.find(x => x.id === avs[id].prep); return (p && p.nomes) || []; }, limpa(k) { apagando = ''; quem = ''; if (!fazendo) falhou = ''; if (R && R.chave !== k) { paraTreino(); R = null; } }, titulo: p => (ehEnt(p) ? 'Entrevista: ' : '') + (p ? nomeVaga(p) : data(new Date())) };
  };
})();
