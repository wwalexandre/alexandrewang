// Reuniões (/reunioes): grava, transcreve, resume e guarda. Página privada, com o mesmo login da Central.
// Este arquivo é público: nenhum dado pessoal aqui. Tudo vem das tabelas reunioes e reuniao_chaves, que só abrem
// para o dono logado (RLS). Todo texto entra como texto, nunca como HTML.
(function () {
  'use strict';
  const sb = window.supabase.createClient('https://apezjjrpvlglaawvhqoo.supabase.co', 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', { auth: { persistSession: true, autoRefreshToken: true } });
  const T = window.ReunioesTexto, A = window.ReunioesAudio, $ = i => document.getElementById(i), app = $('app');
  const h = (t, p, ...c) => { const [tag, ...cl] = t.split('.'), n = document.createElement(tag); if (cl.length) n.className = cl.join(' '); for (const [k, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (typeof v === 'function') n.addEventListener(k, v); else if (k === 'value' || k === 'checked' || k === 'disabled') n[k] = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...c.flat(9).filter(x => x != null && x !== false && x !== '')); return n; };
  const bt = (t, f, cl, p) => h('button' + (cl ? '.' + cl : ''), { type: 'button', click: f, ...p }, t);
  const CAMPOS = 'id,titulo,tipo,estado,inicio,duracao_s,resumo', PADRAO = ['S&OP', 'S&OE', 'IBP', 'MRP', 'MAPE', 'SKU', 'SAP', 'FEFO', 'OTIF', 'forecast', 'lead time', 'Power BI', 'Databricks'];
  const fSP = o => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...o }), diaSP = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d), horaSP = d => fSP({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  const minutos = s => (s < 60 ? 'menos de 1 min' : s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(s / 3600) + 'h' + String(Math.round(s % 3600 / 60)).padStart(2, '0'));
  const nomeDia = d => { const x = diaSP(d), hj = diaSP(new Date()); return x === hj ? 'Hoje' : x === diaSP(new Date(Date.now() - 864e5)) ? 'Ontem' : fSP({ weekday: 'long', day: 'numeric', month: 'long', ...(x.slice(0, 4) !== hj.slice(0, 4) ? { year: 'numeric' } : {}) }).format(d); };
  let uid = '', L = null, M = null, G = null, ev = [], ligado = { pessoal: true, reservada: false }, vocab = PADRAO, busca = '', achados = null, form = { titulo: '', tipo: 'pessoal', sistema: false }, chaves = null, nova = null, aba = 'resumo', renomeia = '', apagar = false, conversaIA = [];
  const proc = {}; // o que está acontecendo com cada reunião: { fase, erro }
  let relog; const st = (t, fica) => { $('st').textContent = t; clearTimeout(relog); if (t && !fica) relog = setTimeout(() => { $('st').textContent = ''; }, 5000); };
  const ERROS = { cota: 'O limite gratuito de agora acabou. O áudio está guardado; tente de novo em alguns minutos.', tempo: 'O serviço demorou demais. O áudio está guardado; tente de novo.', servico: 'O serviço não respondeu. O áudio está guardado; tente de novo.', rede: 'Sem internet. O áudio está guardado neste aparelho e será transcrito quando ela voltar.', desligado: 'Falta a chave do serviço na Vercel.', 'reservada-desligada': 'A transcrição reservada ainda não foi ligada. O áudio está guardado neste aparelho.', sessao: 'Sua sessão venceu. Entre de novo; o áudio está guardado.', banco: 'O banco não respondeu. O áudio está guardado; tente de novo.', vazia: 'Não ouvi nenhuma fala.', audio: 'O serviço não conseguiu ler este áudio.' };
  const dizErro = e => ERROS[e && e.message] || ERROS[navigator.onLine ? 'servico' : 'rede'];

  // ---------- Banco e servidor ----------
  async function api(acao, id, mais) {
    const { data } = await sb.auth.getSession(), s = data && data.session; if (!s) throw new Error('sessao');
    let r; try { r = await fetch('/api/reuniao', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify({ acao, id, ...mais }) }); } catch (e) { throw new Error('rede'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'servico'); return j;
  }
  const certo = ({ data, error }) => { if (error) throw new Error(navigator.onLine ? 'banco' : 'rede'); return data; };
  async function muda(id, v) {
    if (M && M.id === id) Object.assign(M, v); const l = L && L.find(x => x.id === id); if (l) for (const k in v) if (k in l) l[k] = v[k];
    certo(await sb.from('reunioes').update(v).eq('id', id));
  }
  const salva = (id, v, ok) => muda(id, v).then(() => { if (ok) st(ok); }, e => st('Não salvou. ' + (e.message === 'rede' ? 'Sem internet.' : 'Tente de novo.'), true));
  // Reunião criada sem internet: fica na lista de espera e entra no banco depois
  const espera = { l() { try { return JSON.parse(localStorage.getItem('reunioes_criar') || '[]'); } catch (e) { return []; } }, g(l) { localStorage.setItem('reunioes_criar', JSON.stringify(l)); } };
  // Anotações e duração também: ficam no aparelho até o banco confirmar
  const muda_depois = { l() { try { return JSON.parse(localStorage.getItem('reunioes_mudar') || '{}'); } catch (e) { return {}; } }, g(id, v) { const l = this.l(); if (v) l[id] = { ...l[id], ...v }; else delete l[id]; try { localStorage.setItem('reunioes_mudar', JSON.stringify(l)); } catch (e) { /* sem espaço: segue no banco */ } } };
  async function cria(m) { espera.g(espera.l().filter(x => x.id !== m.id).concat(m)); await sobe(); }
  async function sobe() { for (const m of espera.l()) { const { error } = await sb.from('reunioes').insert(m); if (error && error.code !== '23505') throw new Error('banco'); espera.g(espera.l().filter(x => x.id !== m.id)); }
    for (const [id, v] of Object.entries(muda_depois.l())) { await muda(id, v); if (JSON.stringify(muda_depois.l()[id]) === JSON.stringify(v)) muda_depois.g(id); } }
  async function lista() { L = certo(await sb.from('reunioes').select(CAMPOS).order('inicio', { ascending: false }).limit(300)); }
  async function agendaDoDia() {
    const { data } = await sb.auth.getSession(); let l = null;
    try { const r = await fetch('/api/agenda', { method: 'POST', headers: { Authorization: 'Bearer ' + data.session.access_token } }); if (r.ok) l = (await r.json()).ev; } catch (e) { /* usa a cópia */ }
    if (!l) { const { data: c } = await sb.from('central_docs').select('dados').eq('id', 'agenda_copia').maybeSingle(); l = (c && c.dados && c.dados.ev) || []; }
    ev = l.filter(e => !e.dia && e.h);
  }

  // ---------- Do áudio ao texto ----------
  let vez = Promise.resolve();
  async function umaParte(r, p, reservada) {
    const audio = await A.guarda.audio(p); if (!audio) return A.guarda.parte({ ...p, estado: 'ok', em: Date.now() });
    const falas = await A.transcreve({ audio, mime: p.mime, reservada, vocab, api: (a, x) => api(a, r, x) });
    // Uma parte por vez no banco, para uma não apagar a outra
    const grava = vez.catch(() => {}).then(async () => { const m = certo(await sb.from('reunioes').select('falas').eq('id', r).single()); await muda(r, { falas: T.encaixa(m.falas, p.n, p.t0, falas) }); await A.guarda.parte({ ...p, estado: 'ok', em: Date.now() }); }); vez = grava; await grava;
  }
  const fase = (r, f, erro) => { proc[r] = f || erro ? { fase: f, erro } : null; if (M && M.id === r && !G) desenha(); else if (!M && !G) desenha(); };
  // Gravação em curso, nesta aba ou em outra: a trava some sozinha se a aba fechar
  const gravandoAgora = async r => !!(G && G.id === r) || (!!navigator.locks && (await navigator.locks.query()).held.some(k => k.name === 'gravando-' + r));
  // O que ainda não terminou: sobrevive a fechar a página, e a falha passageira tenta de novo sozinha
  const devo = { l() { try { return JSON.parse(localStorage.getItem('reunioes_devo') || '[]'); } catch (e) { return []; } }, g(r, sim) { const l = this.l().filter(x => x !== r); if (sim) l.push(r); try { localStorage.setItem('reunioes_devo', JSON.stringify(l)); } catch (e) { /* segue sem a lista */ } } }, vezes = {};
  const correndo = new Map(); // true: chegou outro pedido enquanto este rodava
  async function processa(r) {
    if (correndo.has(r)) { correndo.set(r, true); return; }
    correndo.set(r, false); try { await umaVez(r); } finally { const mais = correndo.get(r); correndo.delete(r); if (mais) await processa(r); }
  }
  async function umaVez(r) {
    const roda = async () => {
      fase(r, 'Transcrevendo'); devo.g(r, true);
      try {
        await sobe(); const m = certo(await sb.from('reunioes').select('tipo,titulo,duracao_s,estado').eq('id', r).maybeSingle()); if (!m) { devo.g(r); return fase(r); } let fiz = 0, erro = null;
        while (!erro) {
          const viva = await gravandoAgora(r), falta = (await A.guarda.partes(r)).filter(p => p.estado === 'fila' || (p.estado === 'gravando' && !viva)); if (!falta.length) break; fiz += falta.length;
          for (let i = 0; i < falta.length; i += 2) await Promise.all(falta.slice(i, i + 2).map(p => umaParte(r, p, m.tipo === 'reservada').catch(e => { erro = erro || e; })));
        }
        if (erro) throw erro; if (await gravandoAgora(r) || (!fiz && m.estado === 'pronta')) { devo.g(r); return fase(r); }
        const x = certo(await sb.from('reunioes').select('falas,notas,nomes').eq('id', r).single()), u = x.falas[x.falas.length - 1];
        if (!m.duracao_s && u) await muda(r, { duracao_s: Math.round(u.t + (u.d || 0)) });
        if (!x.falas.length && !x.notas) { await muda(r, { estado: 'pronta' }); devo.g(r); fase(r); return; }
        await resume(r, m.titulo, x.nomes); devo.g(r); delete vezes[r];
      } catch (e) {
        const passa = /^(cota|tempo|servico|banco)$/.test(e && e.message) && (vezes[r] = (vezes[r] || 0) + 1) <= 3; fase(r, '', dizErro(e) + (passa ? ' Vou tentar de novo sozinho.' : ''));
        if (passa) setTimeout(() => processa(r), 20000 * vezes[r]);
      }
    };
    return navigator.locks ? navigator.locks.request('reuniao-' + r, { ifAvailable: true }, k => (k ? roda() : null)) : roda();
  }
  async function resume(r, titulo, nomes) {
    fase(r, 'Resumindo'); const j = await api('resumir', r), v = { resumo: j.resumo, nomes: { ...j.nomes, ...nomes }, estado: 'pronta' };
    if (/^Reunião de \d/.test(titulo) && j.resumo.titulo) v.titulo = j.resumo.titulo; await muda(r, v); fase(r);
  }
  // Áudio que ficou para trás (página fechada, sem internet): retoma sozinho
  async function retoma() { const ids = [...new Set((await A.guarda.partes()).filter(p => p.estado !== 'ok' && !(G && G.id === p.r)).map(p => p.r).concat(devo.l()))]; for (const r of ids) await processa(r); }

  // ---------- Gravar ----------
  const GERRO = { 'sem-gravador': 'Este navegador não grava áudio. Use o Chrome, o Edge ou o Safari atualizado.', microfone: 'O navegador não liberou o microfone. Toque no cadeado ao lado do endereço, permita o microfone e tente de novo.', 'sem-microfone': 'Não achei microfone neste aparelho. Ligue um fone ou microfone e tente de novo.', tela: 'Você fechou a janela de compartilhar. Para gravar o som do computador, escolha a aba ou a tela da reunião.', 'sem-som': 'A tela foi escolhida sem o som. Tente de novo e ligue a opção de compartilhar o áudio, no rodapé da janela.' };
  async function comeca() {
    const agora = new Date(), id = crypto.randomUUID(), m = { id, titulo: form.titulo.trim().slice(0, 200) || 'Reunião de ' + fSP({ day: '2-digit', month: '2-digit' }).format(agora) + ', ' + horaSP(agora).replace(':', 'h'), tipo: form.tipo, inicio: agora.toISOString() }; let g;
    form.erro = ''; form.abrindo = true; desenha();
    const vivo = form.tipo === 'pessoal' ? { liga: null } : null; G = { id, titulo: m.titulo, tipo: m.tipo, notas: '', texto: '', parcial: '', aviso: '', av: '', onda: [] };
    try {
      if (vivo) vivo.som = p => { if (vivo.liga) vivo.liga.som(p); }; if (vivo) vivo.para = () => vivo.liga && vivo.liga.para();
      g = await A.grava({ r: id, sistema: form.sistema, vivo, nivel: v => { G && G.onda.push(v); }, aviso: q => { if (!G) return; G.aviso = { microfone: 'O microfone foi desligado. Encerre e grave de novo; o que já foi gravado está salvo.', mudo: 'O aparelho cortou o microfone, talvez por uma ligação.', sistema: 'O som do computador parou de ser compartilhado. O microfone continua gravando.', disco: 'Pouco espaço no aparelho. Encerre a gravação para não perder o que já foi dito.' }[q] || ''; pinta(); }, parte: () => { if (G && G.id === id && !G.fim) processa(id); } });
    } catch (e) { G = null; form.abrindo = false; form.erro = GERRO[e.message] || 'Não consegui começar a gravar. Tente de novo.'; return desenha(); }
    form.abrindo = false; G.g = g; desenha(); window.addEventListener('beforeunload', segura);
    try { await cria(m); if (L) L.unshift({ ...m, estado: 'gravando', duracao_s: 0, resumo: null }); if (vivo && G && G.id === id && !G.fim) vivo.liga = A.legenda({ token: () => api('vivo', id, { vocab, idiomas: ['pt-BR'] }), texto: (t, fim) => { if (!G || G.id !== id) return; if (fim) { G.texto = (G.texto + ' ' + t.trim()).slice(-6000); G.parcial = ''; } else G.parcial = t; pinta(); }, aviso: t => { if (G) { G.av = t; pinta(); } } }); }
    catch (e) { if (G) { G.av = 'Sem conexão com o banco. O áudio está sendo guardado neste aparelho.'; pinta(); } }
  }
  const segura = e => { e.preventDefault(); e.returnValue = ''; };
  async function encerra() {
    if (!G || G.fim) return; G.fim = true; const { id, notas, titulo } = G; $('gFim').disabled = true; $('gFim').textContent = 'Salvando';
    const s = await G.g.para(); window.removeEventListener('beforeunload', segura); muda_depois.g(id, { duracao_s: Math.round(s), titulo, notas });
    try { await Promise.race([sobe(), new Promise((ok, ruim) => setTimeout(() => ruim(new Error('tempo')), 8000))]); } catch (e) { st('Sem conexão. O áudio e as notas estão guardados neste aparelho.', true); }
    G = null; form = { titulo: '', tipo: form.tipo, sistema: form.sistema };
    location.hash = '#/r/' + id; processa(id);
  }
  async function traz(arq) {
    if (!arq) return; if (arq.size > 400e6) { form.erro = 'Arquivo maior que 400 MB. Corte em partes menores.'; return desenha(); }
    const id = crypto.randomUUID(), q = new Date(Math.min(arq.lastModified || Date.now(), Date.now())); form.erro = ''; form.lendo = true; desenha();
    try { const s = await A.importa(id, arq); await cria({ id, titulo: form.titulo.trim().slice(0, 200) || arq.name.replace(/\.[^.]+$/, '').slice(0, 200) || 'Áudio importado', tipo: form.tipo, inicio: q.toISOString(), duracao_s: Math.round(s) }); await lista(); form.titulo = ''; form.lendo = false; location.hash = '#/r/' + id; processa(id); }
    catch (e) { form.lendo = false; form.erro = e.message === 'arquivo' ? 'Não consegui abrir este arquivo. Use mp3, m4a, wav ou webm.' : dizErro(e); desenha(); }
  }

  // ---------- Telas ----------
  const opcao = (nome, val, atual, t, x, f, off) => h('label.op', null, h('input', { type: 'radio', name: nome, checked: val === atual, disabled: off, change: f }), h('span', null, h('b', null, t), h('small', null, x)));
  function painel() {
    const ja = T.agora(ev, diaSP(new Date()), horaSP(new Date())), res = form.tipo === 'reservada', pode = res ? ligado.reservada && form.pode : ligado.pessoal;
    return h('section.grava', { 'aria-labelledby': 'tit' }, h('h1', { id: 'tit', tabindex: '-1' }, 'Gravar uma reunião'),
      h('label', { for: 'gT' }, 'Assunto'), h('input', { id: 'gT', type: 'text', maxlength: 200, autocomplete: 'off', value: form.titulo, placeholder: 'Pode deixar em branco', input: e => { form.titulo = e.target.value; } }),
      ja && ja.t !== form.titulo && h('p.ja', null, 'Na agenda agora: ' + ja.t + ' ', bt('Usar este nome', () => { form.titulo = ja.t; desenha(); }, 'lk')),
      h('div.ops', null, h('fieldset', null, h('legend', null, 'Tipo de conversa'),
        opcao('tp', 'pessoal', form.tipo, 'Pessoal ou estudo', 'Não use para assunto da empresa: no plano grátis, o Google pode usar o conteúdo.', () => { form.tipo = 'pessoal'; desenha(); }),
        opcao('tp', 'reservada', form.tipo, 'Trabalho ou reservada', ligado.reservada ? 'Vai para um serviço que não usa o áudio para treinar.' : 'Ainda não ligada: falta a chave do Deepgram.', () => { form.tipo = 'reservada'; desenha(); })),
      A.podeSistema() && h('fieldset', null, h('legend', null, 'O que gravar'),
        opcao('so', false, form.sistema, 'Só o microfone', 'Reunião presencial, aula ou uma ideia sua.', () => { form.sistema = false; desenha(); }),
        opcao('so', true, form.sistema, 'Microfone e som do computador', 'Meet, Teams ou Zoom. Na janela que abrir, ligue o áudio.', () => { form.sistema = true; desenha(); }))),
      res && ligado.reservada && h('label.conf', null, h('input', { type: 'checkbox', checked: form.pode, change: e => { form.pode = e.target.checked; desenha(); } }), h('span', null, 'A empresa autoriza esta gravação e as pessoas sabem dela')),
      form.erro && h('p.erro', { role: 'alert' }, form.erro),
      h('div.row', null, bt(form.abrindo ? 'Abrindo o microfone' : 'Gravar', comeca, 'rec', { id: 'gVai', disabled: !pode || form.abrindo || form.lendo }), h('label.arq' + (pode && !form.lendo ? '' : '.off'), null, form.lendo ? 'Lendo o arquivo' : 'Importar um áudio', h('input', { type: 'file', accept: 'audio/*,video/mp4,video/webm,.m4a', disabled: !pode || form.lendo, change: e => traz(e.target.files[0]) }))),
      !res && h('p.g', null, 'Avise quem está na conversa que você vai gravar.'));
  }
  function inicio() {
    const hj = diaSP(new Date()), am = diaSP(new Date(Date.now() + 864e5)), hr = horaSP(new Date()), prox = ev.filter(e => (e.d === hj && e.a > hr) || e.d === am).slice(0, 5), l = achados || L || [], dias = [];
    for (const m of l) { const d = nomeDia(new Date(m.inicio)); if (!dias.length || dias[dias.length - 1][0] !== d) dias.push([d, []]); dias[dias.length - 1][1].push(m); }
    return [h('div.duas', null, painel(), h('section.ag', null, h('h2', null, 'Próximos na agenda'), prox.length ? h('ul', null, prox.map(e => h('li', null, h('span.hr', null, e.h), h('span', null, e.t, e.d === am && h('small', null, 'Amanhã')), bt('Preparar', () => { form.titulo = e.t.slice(0, 200); desenha(); $('gVai').focus(); }, 'lk', { 'aria-label': 'Preparar gravação de ' + e.t })))) : h('p.g', null, 'Nada marcado para hoje e amanhã.'))),
      h('section.arquivo', null, h('div.cab', null, h('h2', null, 'Suas reuniões'), h('input', { id: 'bus', type: 'search', 'aria-label': 'Buscar nas reuniões', placeholder: 'Buscar uma palavra dita', value: busca, input: e => { busca = e.target.value; clearTimeout(procura.t); procura.t = setTimeout(procura, 350); } })),
        !l.length && h('p.vazio', null, achados ? 'Nenhuma reunião tem essas palavras.' : L ? 'A primeira reunião gravada aparece aqui, com o resumo pronto.' : 'Carregando...'),
        dias.map(([d, x]) => h('div.dia', null, h('h3', null, d), h('ul', null, x.map(m => h('li', null, h('a', { href: '#/r/' + m.id }, h('span.hr', null, horaSP(new Date(m.inicio))), h('span.tx', null, h('b', null, m.titulo), h('span', null, (proc[m.id] && (proc[m.id].fase || 'Falta transcrever')) || (m.resumo && m.resumo.resumo) || (m.estado === 'gravando' ? 'Sem transcrição neste aparelho' : 'Sem resumo'))), h('small', null, minutos(m.duracao_s), m.tipo === 'reservada' && h('i', null, 'Reservada')))))))))];
  }
  async function procura() {
    const w = T.simples(busca).split(/\s+/).filter(x => x.length > 1); if (!w.length) achados = null;
    else { let q = sb.from('reunioes').select(CAMPOS).order('inicio', { ascending: false }).limit(60); for (const x of w.slice(0, 6)) q = q.like('texto', '%' + x.replace(/[\\%_]/g, '\\$&') + '%'); const { data } = await q; achados = data || []; }
    if (!M && !G) { const p = $('bus') && $('bus').selectionStart; desenha(); $('bus').focus(); $('bus').setSelectionRange(p, p); }
  }
  // Gravando: a tela é montada uma vez e só o que muda é pintado, para não atrapalhar quem está anotando
  function gravando() {
    const vivo = G.tipo === 'pessoal';
    return h('section.aovivo', null, h('div.topo', null, h('h1', { id: 'tit', tabindex: '-1' }, G.titulo), h('p', null, h('time', { id: 'gH' }, '0:00'), ' ', h('span', { id: 'gE' }, 'gravando'))),
      h('canvas', { id: 'gO', 'aria-hidden': 'true' }), h('p.erro', { id: 'gA', role: 'alert' }),
      h('div.par', null, h('div', null, h('h2', null, 'Suas notas'), h('textarea', { id: 'gN', maxlength: 20000, 'aria-label': 'Suas notas', placeholder: 'Anote só o que não pode esquecer. O resumo dá prioridade a isso.', input: e => { G.notas = e.target.value; muda_depois.g(G.id, { notas: G.notas }); } }, G.notas)),
        h('div', null, h('h2', null, 'Ao vivo'), h('p.leg', { id: 'gL' }, vivo ? 'Fale, e o texto aparece aqui.' : 'Na conversa reservada, o texto aparece ao encerrar.'), h('p.g', { id: 'gV' }))),
      h('div.row.fixo', null, bt('Encerrar e resumir', encerra, 'rec', { id: 'gFim' }), bt('Pausar', e => { const g = G.g; if (g.pausado()) g.continua(); else g.pausa(); e.target.textContent = g.pausado() ? 'Continuar' : 'Pausar'; $('gE').textContent = g.pausado() ? 'em pausa' : 'gravando'; }, 'q')),
      h('p.g', null, /iPhone|iPad|Android/.test(navigator.userAgent) ? 'Deixe esta tela aberta: se o celular bloquear ou você trocar de app, a gravação pode parar.' : 'Pode trocar de aba. Só não feche esta.'));
  }
  function pinta() {
    if (!G || !$('gL')) return; if (G.texto || G.parcial) { const p = $('gL'); p.replaceChildren(G.texto, ' ', h('span', null, G.parcial)); p.scrollTop = p.scrollHeight; } $('gV').textContent = G.av; $('gA').textContent = G.aviso;
  }
  function onda() {
    if (!G || !G.g || !$('gO')) return; $('gH').textContent = T.relogio(G.g.tempo());
    const c = $('gO'), r = devicePixelRatio || 1, w = c.clientWidth * r, a = c.clientHeight * r; if (c.width !== w || c.height !== a) { c.width = w; c.height = a; }
    const x = c.getContext('2d'), passo = 5 * r, q = Math.floor(w / passo); if (G.onda.length > q) G.onda.splice(0, G.onda.length - q); x.clearRect(0, 0, w, a); x.fillStyle = G.g.pausado() ? '#6b7a94' : '#f28c28';
    G.onda.forEach((v, i) => { const t = Math.max(3 * r, Math.min(1, Math.sqrt(v) * 1.2) * a); x.fillRect(w - (G.onda.length - i) * passo, (a - t) / 2, 3 * r, t); });
  }
  setInterval(onda, 100);

  const cor = (m, q) => { const l = [...new Set(Object.values(T.rotulos(m)))]; return 'c' + l.indexOf(q) % 8; };
  function faixa(m) {
    const f = T.faixas(m); if (!f.l.length) return null;
    return h('section.faixa', { 'aria-label': 'Quem falou e quando' }, f.l.map(x => h('div.fx.' + cor(m, x.quem), null, renomeia === x.quem ? h('form.ren', { submit: e => { e.preventDefault(); nomeia(m, x.quem, e.target.elements[0].value); } }, h('input', { type: 'text', id: 'ren', maxlength: 60, 'aria-label': 'Nome de ' + x.quem, value: /^Pessoa \d/.test(x.quem) ? '' : x.quem, placeholder: 'Quem é?' }), h('button', null, 'Salvar')) : bt([x.quem, h('small', null, x.pct + '%')], () => { renomeia = x.quem; desenha(); $('ren').focus(); }, 'nm', { title: 'Trocar o nome', 'aria-label': x.quem + ', ' + x.pct + '% da conversa. Trocar o nome' }),
      h('div.tr', { click: e => { const b = e.currentTarget.getBoundingClientRect(); vaiPara((e.clientX - b.left) / b.width * f.fim); } }, x.l.map(([t, d]) => h('i', { style: 'left:' + t / f.fim * 100 + '%;width:' + d / f.fim * 100 + '%' }))))),
      h('div.reg', { 'aria-hidden': 'true' }, [0, .25, .5, .75, 1].map(p => h('span', null, T.relogio(p * f.fim)))));
  }
  function nomeia(m, velho, nome) { nome = nome.trim(); renomeia = ''; if (nome) { const r = T.rotulos(m), n = { ...m.nomes }; for (const c in r) if (r[c] === velho) n[c] = nome; salva(m.id, { nomes: n }, 'Nome salvo.'); } desenha(); }
  function vaiPara(t) { aba = 'conversa'; desenha(); const l = [...document.querySelectorAll('.fala')], a = l.filter(x => +x.dataset.t <= t + 1).pop() || l[0]; if (a) { a.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); a.classList.add('foco'); setTimeout(() => a.classList.remove('foco'), 2000); } }
  let tocador = null, tocando = '';
  async function toca(m, p, b) {
    if (tocador) { tocador.pause(); URL.revokeObjectURL(tocador.src); tocador = null; document.querySelectorAll('.tq[aria-pressed=true]').forEach(x => x.setAttribute('aria-pressed', 'false')); if (tocando === p.t + '-' + p.n) { tocando = ''; return; } }
    const parte = (await A.guarda.partes(m.id)).find(x => x.n === p.n), audio = parte && await A.guarda.audio(parte); if (!audio) return st('O áudio não está neste aparelho. Ele fica 7 dias, só onde foi gravado.');
    const a = tocador = new Audio(URL.createObjectURL(audio)); tocando = p.t + '-' + p.n; b.setAttribute('aria-pressed', 'true'); a.onended = () => { b.setAttribute('aria-pressed', 'false'); tocando = ''; };
    a.onloadedmetadata = () => { a.currentTime = Math.max(0, p.t - parte.t0 - .3); a.play().catch(() => st('O navegador não tocou este áudio.')); };
  }
  function conversa(m) {
    if (!m.falas.length) return h('p.vazio', null, proc[m.id] && proc[m.id].fase ? 'A conversa aparece aqui em instantes.' : 'Não há texto nesta reunião.');
    return [h('p.g', null, 'Toque no texto para corrigir. Toque na hora para ouvir.'), T.paragrafos(m).map(p => h('article.fala.' + cor(m, p.quem), { 'data-t': p.t }, h('header', null, h('b', null, p.quem), bt(T.relogio(p.t), e => toca(m, p, e.currentTarget), 'tq', { 'aria-pressed': 'false', 'aria-label': 'Ouvir a partir de ' + T.relogio(p.t) })), h('p', null, p.l.map(({ f, i }) => [h('span', { contenteditable: 'plaintext-only', role: 'textbox', 'aria-label': 'Fala de ' + p.quem, spellcheck: 'false', blur: e => { const x = e.target.textContent.trim(); if (!x || x === f.x) { e.target.textContent = f.x; return; } salva(m.id, { falas: m.falas.map((y, k) => (k === i ? { ...y, x } : y)) }, 'Correção salva.'); f.x = x; }, keydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } } }, f.x), ' ']))))];
  }
  function resumo(m) {
    const s = m.resumo, bl = (t, l, f) => l && l.length > 0 && h('section', null, h('h2', null, t), f);
    const notas = h('section', null, h('h2', null, 'Suas notas'), h('textarea', { id: 'notas', 'aria-label': 'Suas notas', maxlength: 20000, change: e => salva(m.id, { notas: e.target.value }, 'Notas salvas.') }, m.notas || ''));
    if (!s) return [h('p.vazio', null, proc[m.id] && proc[m.id].fase ? 'O resumo aparece aqui em instantes.' : m.falas.length ? 'Esta reunião ainda não tem resumo.' : m.estado === 'pronta' ? 'Não ouvi nenhuma fala nesta gravação.' : 'A transcrição ainda não terminou. Se você gravou em outro aparelho, abra esta página nele.'), notas];
    return [h('p.lead', null, s.resumo),
      bl('Próximos passos', s.acoes, h('ul.ac', null, (s.acoes || []).map((a, i) => h('li' + (a.feito ? '.fez' : ''), null, h('label', null, h('input', { type: 'checkbox', checked: !!a.feito, change: e => { const l = s.acoes.map((x, k) => (k === i ? { ...x, feito: e.target.checked } : x)); salva(m.id, { resumo: { ...s, acoes: l } }); desenha(); } }), h('span', null, a.o, h('small', null, [a.quem || 'Sem responsável', a.ate ? 'até ' + T.dataBR(a.ate) : a.dito || 'sem prazo'].join(', ')))), a.ate && !a.feito && h('a', { href: T.agenda(a, m), target: '_blank', rel: 'noopener' }, 'Pôr na agenda'))))),
      bl('Decisões', s.decisoes, h('ul', null, (s.decisoes || []).map(x => h('li', null, x)))),
      bl('Ficou em aberto', s.abertas, h('ul', null, (s.abertas || []).map(x => h('li', null, x)))),
      bl('O que foi falado', s.pontos, h('dl', null, (s.pontos || []).map(x => [h('dt', null, x.t), h('dd', null, x.x)]))), notas,
      bl('Termos que apareceram', s.termos, h('dl', null, (s.termos || []).map(x => [h('dt', null, x.t), h('dd', null, x.x)])))];
  }
  function perguntar(m) {
    const f = async e => { e.preventDefault(); const i = $('per'), q = i.value.trim(); if (q.length < 3) return; conversaIA.push({ q, r: '' }); i.value = ''; desenha(); const k = conversaIA[conversaIA.length - 1]; try { k.r = (await api('perguntar', m.id, { pergunta: q })).resposta; } catch (x) { k.r = dizErro(x).replace(/ ?O áudio está guardado[^.]*\./, ''); } if (M === m) { desenha(); $('per').focus(); } };
    return [conversaIA.map(c => h('div.pr', null, h('p', null, h('b', null, c.q)), h('p', { role: 'status' }, c.r || 'Lendo a conversa...'))), h('form.per', { submit: f }, h('label', { for: 'per' }, 'Pergunte sobre esta conversa'), h('input', { id: 'per', type: 'text', maxlength: 600, autocomplete: 'off', placeholder: 'O que ficou combinado sobre o prazo?' }), h('button', null, 'Perguntar'))];
  }
  const copia = (t, o) => navigator.clipboard.writeText(t).then(() => st(o), () => st('O navegador não deixou copiar.'));
  function baixa(m) { const a = h('a', { href: URL.createObjectURL(new Blob([T.markdown(m)], { type: 'text/markdown' })), download: diaSP(new Date(m.inicio)) + ' ' + m.titulo.replace(/[\\/:*?"<>|#^[\]]/g, '').slice(0, 80) + '.md' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  function reuniao(m) {
    const p = proc[m.id], abas = [['resumo', 'Resumo', resumo], ['conversa', 'Conversa', conversa], ['perguntar', 'Perguntar', perguntar]];
    return [h('p', null, h('a.volta', { href: '#/' }, 'Todas as reuniões')), h('header.mt', null, h('h1', { id: 'tit', tabindex: '-1', contenteditable: 'plaintext-only', spellcheck: 'false', 'aria-label': 'Título, toque para mudar', blur: e => { const t = e.target.textContent.trim().slice(0, 200); if (t && t !== m.titulo) salva(m.id, { titulo: t }, 'Título salvo.'); else e.target.textContent = m.titulo; }, keydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } } }, m.titulo), h('p.g', null, [nomeDia(new Date(m.inicio)) + ' às ' + horaSP(new Date(m.inicio)), minutos(m.duracao_s), m.tipo === 'reservada' ? 'reservada' : ''].filter(Boolean).join(', '))),
      p && p.fase && h('p.anda', { role: 'status' }, p.fase + '...'), p && p.erro && h('p.erro', { role: 'alert' }, p.erro + ' ', bt('Tentar de novo', () => { proc[m.id] = null; processa(m.id); }, 'lk')),
      faixa(m), h('div.abas', { role: 'tablist' }, abas.map(([k, n]) => bt(n, () => { aba = k; desenha(); $('ab_' + k).focus(); }, '', { role: 'tab', id: 'ab_' + k, 'aria-selected': String(aba === k), 'aria-controls': 'pan' }))), h('div.pan', { id: 'pan', role: 'tabpanel', 'aria-labelledby': 'ab_' + aba }, abas.find(x => x[0] === aba)[2](m)),
      h('footer.row', null, bt('Copiar tudo', () => copia(T.markdown(m), 'Copiado. Cole em qualquer IA ou no Obsidian.'), 'q'), bt('Baixar para o Obsidian', () => baixa(m), 'q'), m.falas.length > 0 && !(p && p.fase) && bt(m.resumo ? 'Resumir de novo' : 'Resumir', () => resume(m.id, m.titulo, m.nomes).catch(e => fase(m.id, '', dizErro(e))), 'q'),
        apagar ? [h('span', null, 'Apagar o texto e o áudio? Não dá para desfazer.'), bt('Apagar', async () => { try { certo(await sb.from('reunioes').delete().eq('id', m.id)); await A.guarda.apaga(m.id); devo.g(m.id); muda_depois.g(m.id); L = L && L.filter(x => x.id !== m.id); location.hash = '#/'; st('Reunião apagada.'); } catch (e) { st('Não apagou. Tente de novo.'); } }, 'per'), bt('Manter', () => { apagar = false; desenha(); }, 'q')] : bt('Apagar', () => { apagar = true; desenha(); }, 'lk'))];
  }
  function conectar() {
    const url = location.origin + '/api/mcp', campo = (t, v) => h('div.copia', null, h('span', null, t), h('code', null, v), bt('Copiar', () => copia(v, 'Copiado.'), 'q'));
    const gera = async e => { e.preventDefault(); const b = crypto.getRandomValues(new Uint8Array(32)), k = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), hs = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)))].map(x => x.toString(16).padStart(2, '0')).join(''); const { error } = await sb.from('reuniao_chaves').insert({ nome: $('chN').value.trim().slice(0, 60) || 'Claude', hash: hs, reservadas: $('chR').checked }); if (error) return st('Não criou a chave. Tente de novo.'); nova = k; await leChaves(); desenha(); };
    return [h('p', null, h('a.volta', { href: '#/' }, 'Todas as reuniões')), h('h1', { id: 'tit', tabindex: '-1' }, 'Ligar às suas IAs'), h('p.lead', null, 'Com a chave, o Claude lê e busca nas suas reuniões de qualquer aparelho. Ele não apaga nem muda nada.'),
      nova ? h('section.nova', null, h('h2', null, 'Copie agora: a chave não aparece de novo'), campo('Endereço', url), campo('Chave', nova), h('h3', null, 'No Claude'), h('ol', null, ['Abra Configurações, Conectores, e toque em adicionar conector personalizado.', 'Cole o endereço.', 'Em Sign-in method, escolha API key, com Authorization: Bearer, e cole a chave.', 'Pergunte: o que ficou combinado na minha última reunião?'].map(x => h('li', null, x))), bt('Já copiei', () => { nova = null; desenha(); }, 'q')) :
        h('form.fch', { submit: gera }, h('label', { for: 'chN' }, 'Para qual IA'), h('input', { id: 'chN', type: 'text', maxlength: 60, value: 'Claude' }), h('label.conf', null, h('input', { type: 'checkbox', id: 'chR' }), h('span', null, 'Incluir as reuniões reservadas. O texto delas vai para essa IA quando ela consultar.')), h('button', null, 'Criar chave')),
      h('section', null, h('h2', null, 'Chaves ativas'), !(chaves || []).length ? h('p.g', null, 'Nenhuma ainda.') : h('ul.chs', null, chaves.map(c => h('li', null, h('span', null, h('b', null, c.nome), h('small', null, (c.reservadas ? 'Vê tudo' : 'Só pessoais') + ', ' + (c.usada_em ? 'usada em ' + fSP({ day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(c.usada_em)) : 'nunca usada'))), bt('Cortar acesso', async () => { await sb.from('reuniao_chaves').delete().eq('id', c.id); await leChaves(); desenha(); st('Acesso cortado.'); }, 'q'))))),
      h('section', null, h('h2', null, 'Nomes e siglas que ele deve acertar'), h('p.g', null, 'Um por linha. Colegas, empresas, produtos e siglas do seu trabalho.'), h('textarea', { 'aria-label': 'Nomes e siglas', id: 'voc', change: async e => { vocab = [...new Set(e.target.value.split('\n').map(x => x.trim().slice(0, 60)).filter(Boolean))].slice(0, 300); const { error } = await sb.from('central_docs').upsert({ user_id: uid, id: 'reunioes_cfg', dados: { vocab }, atualizado_em: new Date().toISOString() }, { onConflict: 'user_id,id' }); st(error ? 'Não salvou. Tente de novo.' : 'Lista salva.'); } }, vocab.join('\n')))];
  }
  const leChaves = async () => { const { data } = await sb.from('reuniao_chaves').select('id,nome,reservadas,criada_em,usada_em').order('criada_em'); chaves = data || []; };

  // ---------- Navegação ----------
  function desenha() {
    if (G && G.g) { if (!$('gN')) app.replaceChildren(gravando()); return; }
    // Quem está digitando não perde o texto: sair do campo salva, e o foco volta para o mesmo lugar
    const el = document.activeElement, f = el && el.id, sel = el && f && /^(notas|per)$/.test(f) ? [el.value, el.selectionStart] : null, y = scrollY; if (el && app.contains(el) && (f === 'notas' || el.isContentEditable)) el.blur();
    const k = location.hash; app.replaceChildren(...[!M && k !== '#/ligar' && h('nav.sobe', null, h('a', { href: '#/ligar' }, 'Ligar às suas IAs')), k === '#/ligar' ? conectar() : k.startsWith('#/r/') ? (M ? reuniao(M) : h('p.vazio', null, 'Abrindo a reunião...')) : inicio()].flat(9).filter(Boolean)); scrollTo(0, y); if (f && $(f) && f !== 'tit') { $(f).focus({ preventScroll: true }); if (sel) { $(f).value = sel[0]; $(f).setSelectionRange(sel[1], sel[1]); } }
  }
  async function rota() {
    if (G) { if (location.hash !== '#/') history.replaceState(null, '', '#/'); return; }
    const m = /^#\/r\/([0-9a-f-]{36})$/.exec(location.hash); if (tocador) { tocador.pause(); tocador = null; tocando = ''; } M = null; aba = 'resumo'; renomeia = ''; apagar = false; conversaIA = []; if (location.hash !== '#/ligar') nova = null;
    desenha(); scrollTo(0, 0);
    if (m) { const { data, error } = await sb.from('reunioes').select('*').eq('id', m[1]).maybeSingle(); if (location.hash !== m[0]) return; if (!data) { st(error ? 'Não consegui abrir. Confira a internet.' : 'Essa reunião não existe mais.'); location.hash = '#/'; return; } M = data; }
    else if (location.hash === '#/ligar') await leChaves(); else await lista().catch(() => st('Sem conexão. Você ainda pode gravar.', true));
    if (!G) desenha(); const t = $('tit'); if (t && !t.isContentEditable) t.focus({ preventScroll: true });
  }

  // ---------- Entrada ----------
  const tela = k => { ['boot', 'login', 'mfa', 'app'].forEach(x => { $(x).hidden = x !== k; }); };
  async function abre(s) {
    uid = s.user.id;
    try { const { data: n } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (n && n.nextLevel === 'aal2' && n.currentLevel !== 'aal2') { tela('mfa'); $('cod').focus(); return; } } catch (e) { /* sem internet: segue */ }
    if (navigator.onLine) { const { data: d } = await sb.rpc('is_admin'); if (d === false) { tela('login'); $('loginErr').textContent = 'Esta conta não tem acesso a esta página.'; return; } }
    tela('app'); rota(); A.guarda.limpa().catch(() => {}); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    await Promise.allSettled([api('estado').then(j => { ligado = j; }), agendaDoDia(), sb.from('central_docs').select('dados').eq('id', 'reunioes_cfg').maybeSingle().then(({ data }) => { if (data && Array.isArray(data.dados.vocab)) vocab = data.dados.vocab; })]);
    if (!G && !form.abrindo) desenha(); retoma().catch(() => {});
  }
  $('login').addEventListener('submit', async e => { e.preventDefault(); const b = e.target.querySelector('button'), er = $('loginErr'); er.textContent = ''; b.disabled = true; const { data, error } = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('se').value }); b.disabled = false; if (error || !data.session) { er.textContent = 'E-mail ou senha incorretos.'; return; } $('se').value = ''; abre(data.session); });
  $('mfa').addEventListener('submit', async e => { e.preventDefault(); const b = e.target.querySelector('button'), er = $('mfaErr'), code = $('cod').value.replace(/\D/g, ''); er.textContent = ''; if (code.length !== 6) { er.textContent = 'Digite os 6 números do app.'; return; } b.disabled = true; const { data } = await sb.auth.mfa.listFactors(), fa = data && data.totp && data.totp[0], { error } = fa ? await sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code }) : { error: true }; b.disabled = false; if (error) { er.textContent = 'Código inválido ou vencido. Tente o próximo.'; return; } $('cod').value = ''; const { data: q } = await sb.auth.getSession(); if (q.session) abre(q.session); });
  window.addEventListener('hashchange', rota); window.addEventListener('online', () => { if (uid) { st(''); retoma().catch(() => {}); } });
  sb.auth.getSession().then(({ data }) => { if (data && data.session) abre(data.session); else tela('login'); }, () => tela('login'));
})();
