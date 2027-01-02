// Reuniões (/reunioes): grava, transcreve, resume e guarda. Página privada, com o mesmo login da Central.
// Este arquivo é público: nenhum dado pessoal aqui. Tudo vem das tabelas reunioes e reuniao_chaves, que só abrem
// para o dono logado (RLS). Todo texto entra como texto, nunca como HTML.
(function () {
  'use strict';
  const sb = window.supabase.createClient('https://apezjjrpvlglaawvhqoo.supabase.co', 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', { auth: { persistSession: true, autoRefreshToken: true }, global: { fetch: (u, o) => fetch(u, { ...o, signal: (o && o.signal) || AbortSignal.timeout(/\/storage\//.test(String((u && u.url) || u)) ? 180000 : 20000) }) } });
  const T = window.ReunioesTexto, PA = window.ReunioesPastas, A = window.ReunioesAudio, LC = window.ReunioesLocal, $ = i => document.getElementById(i), app = $('app');
  const h = (t, p, ...c) => { const [tag, ...cl] = t.split('.'), n = document.createElement(tag); if (cl.length) n.className = cl.join(' '); for (const [k, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (typeof v === 'function') n.addEventListener(k, v); else if (k === 'value' || k === 'checked' || k === 'disabled') n[k] = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...c.flat(9).filter(x => x != null && x !== false && x !== '')); return n; };
  const bt = (t, f, cl, p) => h('button' + (cl ? '.' + cl : ''), { type: 'button', click: f, ...p }, t);
  const CAMPOS = 'id,titulo,estado,inicio,duracao_s,resumo,atualizado_em,assunto,assunto_meu,juntou,doc:documentos->em', PADRAO = ['S&OP', 'S&OE', 'IBP', 'MRP', 'MAPE', 'Bias', 'FVA', 'Lag 3', 'SKU', 'SAP', 'FEFO', 'SLOB', 'SIT', 'OTIF', 'forecast', 'sell-in', 'sell-out', 'lead time', 'shelf life', 'back order', 'Demand Review', 'Supply Review', 'root cause', 'Kinaxis', 'Power BI', 'Databricks'];
  const fSP = o => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...o }), diaSP = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d), horaSP = d => fSP({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  const minutos = s => (s < 60 ? 'menos de 1 min' : s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(s / 3600) + 'h' + String(Math.round(s % 3600 / 60)).padStart(2, '0'));
  const nomeDia = d => { const x = diaSP(d), hj = diaSP(new Date()); return x === hj ? 'Hoje' : x === diaSP(new Date(Date.now() - 864e5)) ? 'Ontem' : fSP({ weekday: 'long', day: 'numeric', month: 'long', ...(x.slice(0, 4) !== hj.slice(0, 4) ? { year: 'numeric' } : {}) }).format(d); };
  let uid = '', guardadas = new Set(), copiaEm = 0, L = null, M = null, G = null, ev = [], agenda = [], leuAg = 0, ligado = { google: true, deepgram: false, reserva: false }, vocab = PADRAO, aprendidos = [], nao = [], pares = [], minhas = [], daCentral = [], pasta = '', corr = null, busca = '', achados = null, form = { titulo: '', video: localStorage.getItem('reunioes_video') === 'sim', sistema: A.podeSistema() && localStorage.getItem('reunioes_som') !== 'mic', dica: localStorage.getItem('reunioes_dica') === 'nao' ? 'nao' : 'cartoes' }, chaves = null, nova = null, aba = 'resumo', renomeia = '', apagar = false, conversaIA = [];
  const revendo = new Set(); // partes sendo ouvidas de novo
  const proc = {}; // o que está acontecendo com cada reunião: { fase, erro }
  let relog; const st = (t, fica) => { $('st').textContent = t; clearTimeout(relog); if (t && !fica) relog = setTimeout(() => { $('st').textContent = ''; }, 5000); };
  const ERROS = { cota: 'O limite gratuito de todos os serviços acabou por agora. O áudio está guardado; tente de novo em alguns minutos.', tempo: 'O serviço demorou demais. O áudio está guardado; tente de novo.', servico: 'O serviço não respondeu. O áudio está guardado; tente de novo.', rede: 'Sem internet. O áudio está guardado neste aparelho e será transcrito quando ela voltar.', desligado: 'Falta a chave do serviço na Vercel.', sessao: 'Sua sessão venceu. Entre de novo; o áudio está guardado.', banco: 'O banco não respondeu. O áudio está guardado; tente de novo.', vazia: 'Não ouvi nenhuma fala.', audio: 'O serviço não conseguiu ler este áudio.' };
  const dizErro = e => ERROS[e && e.message] || ERROS[navigator.onLine ? 'servico' : 'rede'];

  // ---------- Banco e servidor ----------
  const semNet = () => navigator.onLine === false, sono = ms => new Promise(ok => setTimeout(ok, ms)), C = A.copia;
  // Login guardado neste aparelho. Só abre as cópias daqui; o banco continua exigindo a sessão válida
  const donoLocal = () => { try { let t = localStorage.getItem('sb-apezjjrpvlglaawvhqoo-auth-token') || ''; if (t.startsWith('base64-')) t = new TextDecoder().decode(Uint8Array.from(atob(t.slice(7).replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0))); const s = JSON.parse(t); return s && s.user && s.user.id ? { user: s.user } : null; } catch (e) { return null; } };
  async function token() { if (semNet()) throw new Error('rede'); const { data, error } = await sb.auth.getSession(), s = data && data.session; if (!s) throw new Error(error && !error.status ? 'rede' : 'sessao'); return s.access_token; }
  async function api(acao, id, mais) {
    const tk = await token(); let r; try { r = await fetch('/api/reuniao', { method: 'POST', signal: AbortSignal.timeout(acao === 'vivo' ? 12000 : 65000), headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk }, body: JSON.stringify({ acao, id, ...mais }) }); } catch (e) { throw new Error(e.name === 'TimeoutError' ? 'tempo' : 'rede'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'servico'); return j;
  }
  // Só a reserva manda áudio pelo servidor do site
  async function manda(id, p, mais, vocab) {
    const tk = await token(); let r; try { r = await fetch('/api/reuniao?' + new URLSearchParams({ acao: 'reserva', id, mime: p.mime, dur: Math.round(p.d), ...mais }), { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', Authorization: 'Bearer ' + tk, ...(vocab ? { 'X-Vocab': encodeURIComponent(JSON.stringify(vocab)) } : {}) }, body: p.b }); } catch (e) { throw new Error('rede'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'servico'); return j;
  }
  async function leImagem(id, b) {
    const tk = await token(); let r; try { r = await fetch('/api/reuniao?' + new URLSearchParams({ acao: 'imagem', id }), { method: 'POST', signal: AbortSignal.timeout(62000), headers: { 'Content-Type': 'application/octet-stream', Authorization: 'Bearer ' + tk }, body: b }); } catch (e) { throw new Error(e.name === 'TimeoutError' ? 'tempo' : 'rede'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'servico'); return j;
  }
  // Texto pela fila grátis do Google e, se ela falhar, pela reserva do OpenRouter
  // Fila: o serviço principal, a reserva e, se o limite por minuto acabou nos dois, mais uma vez depois de 15 segundos
  async function pensa(acao, id, mais) {
    const vai = v => api(acao, id, { vocab, ...mais, ...v }), passa = e => /^(cota|servico|tempo|desligado)$/.test(e.message); let ult;
    try { return await vai(); } catch (e) { if (!passa(e)) throw e; ult = e; } if (ligado.reserva) try { return await vai({ via: 'livre' }); } catch (e) { if (!passa(e)) throw e; }
    if (ult.message !== 'cota') throw ult; await new Promise(ok => setTimeout(ok, 15000)); return vai();
  }
  const certo = ({ data, error }) => { if (error) throw new Error(navigator.onLine ? 'banco' : 'rede'); return data; };
  async function muda(id, v) {
    if (M && M.id === id) Object.assign(M, v); const l = L && L.find(x => x.id === id); if (l) { for (const k in v) if (k in l) l[k] = v[k]; if (v.documentos) l.doc = v.documentos.em; }
    if (semNet()) throw new Error('rede'); certo(await sb.from('reunioes').update(v).eq('id', id));
  }
  // Sem internet, título, notas e nomes esperam no aparelho. Correção no texto não espera: a versão final pode ter mudado as falas
  const salva = (id, v, ok) => muda(id, v).then(() => { if (ok) st(ok); }, e => { if (e.message === 'rede' && !v.falas) { muda_depois.g(id, v); return st('Guardado neste aparelho. Vai para a nuvem quando a internet voltar.'); } st('Não salvou. ' + (e.message === 'rede' ? 'Sem internet.' : 'Tente de novo.'), true); });
  // Reunião criada sem internet: fica na lista de espera e entra no banco depois
  const espera = { l() { try { return JSON.parse(localStorage.getItem('reunioes_criar') || '[]'); } catch (e) { return []; } }, g(l) { localStorage.setItem('reunioes_criar', JSON.stringify(l)); } };
  // Anotações e duração também: ficam no aparelho até o banco confirmar
  const muda_depois = { l() { try { return JSON.parse(localStorage.getItem('reunioes_mudar') || '{}'); } catch (e) { return {}; } }, g(id, v) { const l = this.l(); if (v) l[id] = { ...l[id], ...v }; else delete l[id]; try { localStorage.setItem('reunioes_mudar', JSON.stringify(l)); } catch (e) { /* sem espaço: segue no banco */ } } };
  // Usada pelo áudio importado
  async function cria(m) { espera.g(espera.l().filter(x => x.id !== m.id).concat(m)); await sobe(); }
  async function sobe() { if (semNet()) throw new Error('rede'); for (const m of espera.l()) { const { error } = await sb.from('reunioes').insert(m); if (error && error.code !== '23505') throw new Error('banco'); espera.g(espera.l().filter(x => x.id !== m.id)); }
    for (const [id, v] of Object.entries(muda_depois.l())) { await muda(id, v); if (JSON.stringify(muda_depois.l()[id]) === JSON.stringify(v)) muda_depois.g(id); } }
  // Gravação feita sem internet ainda não está no banco: entra na lista do mesmo jeito
  const comEspera = () => { L = L || []; const novas = espera.l().filter(m => !L.some(x => x.id === m.id)).map(m => ({ estado: 'gravando', duracao_s: 0, resumo: null, ...m, ...muda_depois.l()[m.id] })); if (novas.length) L = L.concat(novas).sort((a, b) => (Date.parse(a.inicio) < Date.parse(b.inicio) ? 1 : -1)); };
  async function lista() {
    try { if (semNet()) throw new Error('rede'); L = certo(await sb.from('reunioes').select(CAMPOS).order('inicio', { ascending: false }).limit(300)); C.poe('lista', L.slice()); copias().catch(() => {}); }
    catch (e) { L = (await C.le('lista')) || L; throw e; } finally { comEspera(); contaGuardadas().catch(() => {}); }
  }
  // As 60 últimas ficam inteiras no aparelho, para ler e buscar sem internet. Só baixa a que mudou.
  // É cópia de leitura: sair daqui nunca apaga a reunião da nuvem.
  const GUARDA_TEXTO = 60;
  let copiando = false;
  async function contaGuardadas() { const ks = await C.chaves(); guardadas = new Set(ks.filter(k => /^r:/.test(k)).map(k => k.slice(2))); const i = await C.le('copia_info'); copiaEm = i && i.em || 0; return guardadas.size; }
  async function copias() {
    if (copiando || !L) return; copiando = true;
    try { await sono(1200); const l = L.slice(0, GUARDA_TEXTO); for (const k of await C.chaves()) if (/^r:/.test(k) && !l.some(x => 'r:' + x.id === k)) await C.tira(k); for (const x of l) { const c = await C.le('r:' + x.id); if (c && c.atualizado_em === x.atualizado_em) continue; if (semNet() || G) return; const { data } = await sb.from('reunioes').select('*').eq('id', x.id).maybeSingle(); if (data) await C.poe('r:' + x.id, data); }
      await contaGuardadas(); copiaEm = Date.now(); await C.poe('copia_info', { n: guardadas.size, em: copiaEm, limite: GUARDA_TEXTO });
      if (!G && !M && !digitando() && /^(#\/?(reunioes)?)?$/.test(location.hash)) desenha();
    } finally { copiando = false; }
  }
  // Aviso claro do que dá para ler sem internet, e do que ainda não subiu
  function avisoGuardadas() {
    const esperaN = espera.l().length, mudaN = Object.keys(muda_depois.l()).length, n = guardadas.size;
    const quando = copiaEm ? ' Última cópia: ' + nomeDia(new Date(copiaEm)).toLowerCase() + ' às ' + horaSP(new Date(copiaEm)) + '.' : '';
    return h('section.guardadas', { role: 'status' }, h('p', null, h('b', null, semNet() ? 'Sem internet, mas suas transcrições estão aqui. ' : 'Pronto para ficar sem internet. '),
      n ? n + (n === 1 ? ' transcrição guardada' : ' transcrições guardadas') + ' neste aparelho, as ' + GUARDA_TEXTO + ' mais recentes, com texto e resumo. Dá para abrir, ler e buscar nelas sem internet.' + quando : 'Abra esta página com internet uma vez e as ' + GUARDA_TEXTO + ' transcrições mais recentes ficam guardadas neste aparelho para ler sem internet.'),
      (esperaN || mudaN) && h('p.pendente', null, 'Ainda não subiu: ' + [esperaN && esperaN + (esperaN === 1 ? ' gravação esperando' : ' gravações esperando'), mudaN && mudaN + (mudaN === 1 ? ' mudança esperando' : ' mudanças esperando')].filter(Boolean).join(' e ') + '. Sobe sozinho quando a internet voltar.'));
  }
  // A reunião como este aparelho a conhece: a cópia, ou o que foi gravado sem internet com o texto ao vivo
  async function local(id) {
    const c = await C.le('r:' + id), e = espera.l().find(x => x.id === id), l = (L || []).find(x => x.id === id); if (!c && !e && !l) return null;
    const m = { falas: [], nomes: {}, notas: '', resumo: null, duracao_s: 0, estado: 'gravando', ...l, ...e, ...c, ...muda_depois.l()[id] }; if (!m.falas.length) m.falas = (await leVivo(id)).map(x => ({ n: 1, p: '0', t: x.t, d: x.d, x: x.x, v: 1 })); return m;
  }
  async function agendaDoDia() {
    const poe = l => { agenda = l; ev = l.filter(e => !e.dia && e.h); }; if (semNet()) return poe((await C.le('agenda')) || []); let l = null; leuAg = Date.now();
    try { const r = await fetch('/api/agenda', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { Authorization: 'Bearer ' + await token() } }); if (r.ok) l = (await r.json()).ev; } catch (e) { /* usa a cópia */ }
    if (!l) { const { data: c } = await sb.from('central_docs').select('dados').eq('id', 'agenda_copia').maybeSingle(); l = (c && c.dados && c.dados.ev) || []; }
    poe(l); C.poe('agenda', l);
  }
  // Todos os próximos compromissos, com o preparo ao lado
  const pode = () => !G && !form.abrindo && !form.lendo && !semNet(), futuros = () => T.proximos(agenda, diaSP(new Date()), horaSP(new Date()));
  const preparaAg = () => { if (pode()) EN.daSemana(futuros(), pode).catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.hidden || !uid || !prontas || G || semNet() || Date.now() - leuAg < 18e5) return; agendaDoDia().then(() => { if (!G && !M && !digitando() && /^(#\/?)?$/.test(location.hash)) desenha(); preparaAg(); }).catch(() => {}); });
  let todosAg = false;
  function proximos() {
    const l = futuros(), hj = diaSP(new Date()), am = diaSP(new Date(Date.now() + 864e5)), sem = d => new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
    const li = e => h('li', null, h('span.hr', null, e.d <= hj ? 'Hoje' : e.d === am ? 'Amanhã' : T.dataBR(e.d).slice(0, 5)), h('span', null, e.t, h('small', null, [e.d > am && sem(e.d), e.dia ? 'dia inteiro' : e.h + ' às ' + e.a].filter(Boolean).join(', '))), EN.acaoAg(e));
    const perto = l.filter(e => !e.dia).slice(0, 5), resto = l.length - perto.length;
    return h('section.ag', null, h('h2', null, 'Próximos na agenda'), l.length ? h('ul', null, (todosAg ? l : perto).map(li)) : h('p.g', null, 'Nada marcado nos próximos meses.'), (resto > 0 || todosAg) && h('p', null, bt(todosAg ? 'Ver menos' : 'Ver todos os ' + l.length, () => { todosAg = !todosAg; desenha(); $('agV').focus({ preventScroll: true }); }, 'lk', { id: 'agV', 'aria-expanded': String(todosAg) })));
  }

  // Quantas vezes cada função foi usada neste aparelho. Só serve para a recomendação da semana e não sai daqui
  const guardado = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || '{}') || {}; localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return {}; } }, usou = k => { const u = guardado('reunioes_uso'); u[k] = (u[k] || 0) + 1; guardado('reunioes_uso', u); };
  const EN = window.EntrevistaTela({ usou, h, bt, st, sb, api: async (a, i, v) => { if (a === 'ajudar' && v.pedido === 'fundo') { await FOTOS.espera(5000); const tela = await FOTOS.vista(i); if (tela) v = { ...v, tela }; } return api(a, i, v); }, pensa, copia: C, semNet, dono: () => uid, desenha: () => desenha(), antigas: async () => { if (!L) await lista().catch(() => {}); return (L || []).filter(m => m.resumo && !(G && m.id === G.id) && !/^(vida|outros|sem-fala)$/.test(m.assunto || '')); }, grava: p => { form.titulo = EN.titulo(p); comeca({ prep: p }); }, som: () => [somOps(), form.erro && h('p.erro', { role: 'alert' }, form.erro)], erro: e => dizErro(e).replace(/ ?O áudio está guardado[^.]*\./, '').replace(/^Não ouvi nenhuma fala\.$/, 'A conversa é curta demais para avaliar.'), data: d => fSP({ day: '2-digit', month: '2-digit' }).format(d), hoje: () => diaSP(new Date()) });
  const palavras = r => [...new Set(vocab.concat(aprendidos, EN.nomes(r)))].slice(0, 300); // nomes dos arquivos preparados ajudam a transcrição

  // ---------- Do áudio ao texto ----------
  // O vídeo da tela fica só no computador
  const VIDEO = window.ReunioesVideo.monta({ h, bt, st, quadro: t => FOTOS.quadro(t), dataHora: d => ({ dia: diaSP(d), hora: horaSP(d) }), mudou: () => { const b = $('gVd'); if (b) b.setAttribute('aria-pressed', String(VIDEO.ligado())); if (prontas && !G && !form.abrindo && !digitando()) desenha(); } });
  const FOTOS = window.ReunioesFotos.monta({ h, bt, sb, dono: () => uid, copia: C, st, semNet, relogio: T.relogio, segundo: id => (G && G.id === id && G.g ? G.g.tempo() : null),
    ler: leImagem, podeLer: () => localStorage.getItem('reunioes_leimg') !== 'nao', tela: id => (G && G.id === id && G.g ? G.g.tela() : null), podeTela: () => A.podeSistema(),
    textos: async r => { const x = certo(await sb.from('reunioes').select('imagens').eq('id', r).maybeSingle()); return x && (x.imagens || {}); },
    grava: async (r, n, v) => { const x = certo(await sb.from('reunioes').select('imagens').eq('id', r).maybeSingle()); if (!x) return; const o = { ...x.imagens }; if (v) o[n] = v; else delete o[n]; await muda(r, { imagens: o }); },
    refaz: r => (M && M.id === r && M.resumo && !(proc[r] && proc[r].fase) ? () => resume(M.id, M.titulo, M.nomes).catch(e => fase(r, '', dizErro(e))) : null) });
  const DOC = window.DocumentoTela({ h, bt, st, api, pensa, copia: C, semNet, salva: (id, v, ok) => salva(id, v, ok), desenha: () => { if (!G) desenha(); }, fotos: FOTOS, av: id => EN.av(id), avaliar: () => { aba = 'entrevista'; desenha(); }, ouvir: (m, t) => SOM.de(m, t), dizErro: e => dizErro(e).replace(/ ?O áudio está guardado[^.]*\./, ''), vocab: () => vocab, usou, balde: () => sb.storage.from('reunioes-pdf'), dono: () => uid });
  const SOM = window.ReunioesSom.monta({ h, bt, sb, dono: () => uid, guarda: A.guarda, relogio: T.relogio, st, semNet, gravando: r => gravandoAgora(r) });
  // Some de todo lugar: banco, nuvem e aparelho. A linha do banco sai primeiro; se ela falhar, nada mais é tocado
  async function apagaUma(m) {
    certo(await sb.from('reunioes').delete().eq('id', m.id)); SOM.fecha(); await SOM.apaga(m.id).catch(() => st('O texto foi apagado. A cópia do áudio na nuvem some sozinha em até 25 dias.', true)); await FOTOS.apaga(m.id); await VIDEO.apaga(m.id).catch(() => {}); await A.guarda.apaga(m.id);
    C.tira('r:' + m.id); C.tira('vivo:' + m.id); espera.g(espera.l().filter(x => x.id !== m.id)); sb.from('entrevista').delete().eq('id', 'av_' + m.id).then(() => {}); devo.g(m.id); muda_depois.g(m.id); L = L && L.filter(x => x.id !== m.id); if (achados) achados = achados.filter(x => x.id !== m.id);
  }
  const VR = window.ReunioesVarias, VAR = VR.monta({ h, bt, st, sb, T, certo, semNet, desenha: () => desenha(), pastas: () => pastas(), muda, apaga: apagaUma, copia: (t, o) => copia(t, o), md: m => tudoMd(m), id: () => crypto.randomUUID(), dia: m => [T.dataBR(diaSP(new Date(m.inicio))) + ' às ' + horaSP(new Date(m.inicio)), minutos(m.duracao_s)].filter(Boolean).join(', '), resume: (m, n) => resume(m.id, /^\d+ gravações: /.test(m.titulo) ? 'Reunião de 0' : m.titulo, n).catch(e => fase(m.id, '', dizErro(e))) });
  let vez = Promise.resolve();
  // Muda as falas de uma vez por vez, para uma parte não apagar a outra
  const mudaFalas = (r, f) => { const g = vez.catch(() => {}).then(async () => { const m = certo(await sb.from('reunioes').select('falas').eq('id', r).single()), n = f(m.falas); if (n) await muda(r, { falas: n }); }); vez = g; return g; };
  // O texto ao vivo entra na hora, como rascunho. A versão final de cada parte troca o rascunho dela.
  async function rascunho(r, linhas) {
    const ps = (await A.guarda.partes(r)).sort((a, b) => a.n - b.n); if (!linhas.length || !ps.length) return;
    await mudaFalas(r, falas => { let l = falas; ps.forEach((p, i) => { if (p.estado === 'ok' || falas.some(f => f.n === p.n && !f.v)) return; const fim = ps[i + 1] ? ps[i + 1].t0 : 1e9, q = linhas.filter(x => x.t >= p.t0 && x.t < fim); if (q.length) l = T.encaixa(l, p.n, 0, q.map(x => ({ p: '0', t: x.t, d: x.d, x: x.x, v: 1 }))); }); return l === falas ? null : l; });
  }
  // Segunda escuta: troca só palavra que passou nas travas do servidor, e guarda a original para desfazer
  async function revisa(r, p, uri, volta) {
    const k = r + p.n; revendo.add(k); if (M && M.id === r && !(proc[r] && proc[r].fase)) desenha();
    try {
      const { trocas } = await api('revisar', r, { uri, mime: p.mime, parte: p.n, vocab: vocab.concat(aprendidos).slice(0, 300) });
      if (trocas.length) await mudaFalas(r, falas => T.troca(falas, p.n, trocas));
    } catch (e) { if (!volta && /^(cota|servico)$/.test(e.message)) { await new Promise(ok => setTimeout(ok, 15000)); return revisa(r, p, uri, true); } }
    finally { revendo.delete(k); if (M && M.id === r && !(proc[r] && proc[r].fase)) desenha(); }
  }
  async function umaParte(r, p, dur) {
    const audio = await A.guarda.audio(p); if (!audio) return A.guarda.parte({ ...p, estado: 'ok', em: Date.now() });
    const viu = (G && G.id === r ? G.linhas.filter(f => f.t >= p.t0 && f.t < p.t0 + dur) : certo(await sb.from('reunioes').select('falas').eq('id', r).single()).falas.filter(f => f.n === p.n && f.v)).map(f => ({ ...f, t: f.t - p.t0 }));
    const { falas, uri } = await A.transcreve({ pista: viu, audio, mime: p.mime, dur, vocab: palavras(r), liga: ligado, api: (a, x) => api(a, r, x), manda: (x, y, z) => manda(r, x, y, z) });
    await mudaFalas(r, l => T.encaixa(l, p.n, p.t0, T.corrige(T.emenda(falas).map(f => ({ ...f, x: T.grafia(f.x) })), pares).falas)); await A.guarda.parte({ ...p, estado: 'ok', em: Date.now() }); if (uri && falas.length) revisa(r, p, uri);
  }
  const fase = (r, f, erro) => { proc[r] = f || erro ? { fase: f, erro } : null; if (M && M.id === r) desenha(); else if (!M && !naTela() && !/^#\/(preparo|treino)/.test(location.hash)) desenha(); };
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
        await sobe(); const m = certo(await sb.from('reunioes').select('titulo,duracao_s,estado').eq('id', r).maybeSingle()); if (!m) { devo.g(r); return fase(r); }
        const viv = await leVivo(r); if (viv.length && !await gravandoAgora(r)) { await rascunho(r, viv); await C.tira('vivo:' + r); if (solto.le(r)) solto.tira(); } let fiz = 0, erro = null;
        while (!erro) {
          const viva = await gravandoAgora(r), falta = (await A.guarda.partes(r)).filter(p => p.estado === 'fila' || (p.estado === 'gravando' && !viva)); if (!falta.length) break; fiz += falta.length;
          for (let i = 0; i < falta.length; i += 2) await Promise.all(falta.slice(i, i + 2).map(p => umaParte(r, p, p.fim > p.t0 ? Math.max(1, p.fim - p.t0) : Math.max(1, Math.min(785, (m.duracao_s || p.t0 + 785) - p.t0))).catch(e => { erro = erro || e; })));
        }
        if (erro) throw erro; if (await gravandoAgora(r) || (!fiz && m.estado === 'pronta')) { devo.g(r); return fase(r); }
        const x = certo(await sb.from('reunioes').select('falas,notas,nomes').eq('id', r).single()), u = x.falas[x.falas.length - 1];
        if (!m.duracao_s && u) await muda(r, { duracao_s: Math.round(u.t + (u.d || 0)) });
        if (!x.falas.length && !x.notas) { await muda(r, { estado: 'pronta' }); devo.g(r); fase(r); return; }
        await resume(r, m.titulo, x.nomes); devo.g(r); delete vezes[r]; SOM.sobe();
      } catch (e) {
        const passa = /^(cota|tempo|servico|banco)$/.test(e && e.message) && (vezes[r] = (vezes[r] || 0) + 1) <= 11; if (e && e.message === 'rede' && !semNet()) setTimeout(() => processa(r), 30000); fase(r, '', dizErro(e) + (passa ? ' Vou tentar de novo sozinho.' : ''));
        if (passa) setTimeout(() => processa(r), Math.min(3e5, 2500 * 2 ** vezes[r]));
      }
    };
    return navigator.locks ? navigator.locks.request('reuniao-' + r, { ifAvailable: true }, k => (k ? roda() : null)) : roda();
  }
  async function resume(r, titulo, nomes) {
    await FOTOS.espera(25000); fase(r, 'Resumindo'); let j; try { j = await pensa('resumir', r); } catch (e) { if (e.message !== 'vazia') throw e; await muda(r, { estado: 'pronta' }); return fase(r); } const v = { resumo: j.resumo, nomes: { ...nomes, ...j.nomes, ...VR.reais(nomes || {}) }, estado: 'pronta' }; // nome dado por você vence o da IA; "Pessoa 1, gravação 2" não
    if (/^Reunião de \d/.test(titulo) && j.resumo.titulo) v.titulo = j.resumo.titulo; const an = (L || []).find(x => x.id === r); if (an && an.assunto === PA.MUDA.id) v.assunto = null; await muda(r, v); fase(r); lista().catch(() => {}).then(() => separa());
    // Com o resumo pronto, a conversa vira melhoria. Se falhar, o botão da aba continua lá
    setTimeout(async () => { try { const m = certo(await sb.from('reunioes').select('*').eq('id', r).single()); await EN.sozinha(m).catch(() => {}); if (!G) await DOC.sozinho(M && M.id === r ? M : m); } catch (e) { /* fica para o botão */ } }, 3000);
  }
  // Áudio que ficou para trás (página fechada, sem internet): retoma sozinho
  async function retoma() { try { await sobe(); } catch (e) { /* tenta de novo na próxima */ } const ids = [...new Set((await A.guarda.partes()).filter(p => p.estado !== 'ok' && !(G && G.id === p.r)).map(p => p.r).concat(devo.l()))].filter(r => !(parou && parou.id === r)); FOTOS.sobe().then(FOTOS.leitura); for (const r of ids) await processa(r); SOM.sobe(); }

  // ---------- Gravar ----------
  const SOM_RUIM = { longe: 'A voz está chegando baixa. Ponha o celular mais perto de quem fala.', ruido: 'Muito barulho: a transcrição pode sair com falhas. Chegue mais perto de quem fala ou saia de perto do barulho.', morto: 'O microfone não está captando nada. Veja se ele está tapado ou em uso por outro app. Se não voltar, encerre e reinicie o celular. O que já foi gravado está salvo.' };
  const GERRO = { 'sem-gravador': 'Este navegador não grava áudio. Use o Chrome, o Edge ou o Safari atualizado.', microfone: 'O navegador não liberou o microfone. Toque no cadeado ao lado do endereço, permita o microfone e tente de novo.', 'sem-microfone': 'Não achei microfone neste aparelho. Ligue um fone ou microfone e tente de novo.', tela: 'Você fechou a janela de compartilhar. Para gravar o som do computador, escolha a aba ou a tela da reunião.', 'sem-som': 'A tela foi escolhida sem o som. Tente de novo e ligue a opção de compartilhar o áudio, no rodapé da janela.' };
  // A gravação aberta fica anotada no aparelho: se a página sair no meio, dá para seguir na mesma
  const aberta = { le() { try { return JSON.parse(localStorage.getItem('reunioes_aberta') || 'null'); } catch (e) { return null; } }, poe(v) { try { localStorage.setItem('reunioes_aberta', JSON.stringify(v)); } catch (e) { /* segue sem */ } }, tira() { localStorage.removeItem('reunioes_aberta'); } };
  let parou = null;
  async function achaParada() {
    const a = aberta.le(); if (!a || G || await gravandoAgora(a.id)) return; const ps = await A.guarda.partes(a.id); if (!ps.length) return aberta.tira();
    parou = { ...a, n: Math.max(...ps.map(p => p.n)), s: Math.max(...ps.map(p => p.fim || p.t0)), em: Math.max(...ps.map(p => p.em)), dito: (await leVivo(a.id)).map(x => x.x).join(' ') }; const id = a.id;
    // Quem não responde não fica sem o texto: depois de 2 minutos, ou se já faz meia hora, ela vira texto sozinha
    if (Date.now() - parou.em > 18e5) return salvaParada(); setTimeout(() => { if (parou && parou.id === id && !form.abrindo) { salvaParada(); if (!M && !G) desenha(); } }, 12e4);
  }
  function salvaParada(abre) { const p = parou; if (!p) return; parou = null; aberta.tira(); muda_depois.g(p.id, { duracao_s: Math.round(p.s) }); if (abre) location.hash = '#/r/' + p.id; processa(p.id); }
  const avisoParada = () => parou && !form.abrindo && h('section.parou', { role: 'alert' }, h('h2', null, 'Sua gravação parou às ' + horaSP(new Date(parou.em)).replace(':', 'h')), h('p', null, parou.titulo + '. ' + (parou.s < 60 ? Math.round(parou.s) + ' segundos' : minutos(parou.s)) + ' já estão guardados.'), parou.dito && h('blockquote.dito', { 'aria-label': 'Última transcrição' }, parou.dito.length > 420 ? '... ' + parou.dito.slice(-420).replace(/^\S*\s/, '') : parou.dito), h('div.row', null, bt('Continuar gravando', () => comeca(null, parou), 'rec', { id: 'gVolta' }), bt('Encerrar e resumir', () => salvaParada(true), 'q')));
  // Voltar sem querer: a página segura uma volta, continua gravando e pergunta
  const tranca = () => history.pushState({ gravando: 1 }, '', '#/');
  let some; const tiraAviso = () => { clearTimeout(some); const n = $('volta'); if (n) n.remove(); };
  function segurou() { tranca(); tiraAviso(); document.body.append(h('div.segurou', { id: 'volta', role: 'alertdialog', 'aria-label': 'Você ainda está gravando' }, h('p', null, 'Você ainda está gravando. Nada se perdeu.'), h('div.row', null, bt('Continuar gravando', tiraAviso, 'rec'), bt('Encerrar e salvar', () => { tiraAviso(); encerra(); }, 'q')))); some = setTimeout(tiraAviso, 12000); }
  // Pausar e encerrar pedem um segundo toque. Enquanto você não responde, continua gravando
  function certeza(t, sim, f) { tiraAviso(); document.body.append(h('div.segurou', { id: 'volta', role: 'alertdialog', 'aria-label': t }, h('p', null, t + ' Continua gravando até você confirmar.'), h('div.row', null, bt('Continuar gravando', tiraAviso, 'rec'), bt(sim, () => { tiraAviso(); if (G && G.g && !G.fim) f(); }, 'q', { id: 'sim' })))); some = setTimeout(tiraAviso, 8000); }
  const pausaJa = () => { G.g.pausa(); VIDEO.pausa(); G.pausou = new Date(); guardaVivo(true); pinta(); comRede(); salvaTexto(); }, fimJa = () => { VIDEO.desliga('', true); encerra(); }, pausar = () => certeza('Quer pausar?', 'Pausar', pausaJa), seguir = () => { if (!G || !G.g) return; G.g.continua(); VIDEO.continua(); G.pausou = null; pinta(); comRede(); }, encerrar = () => certeza('Quer encerrar?', 'Encerrar e salvar', fimJa);
  // Botões do aviso no app Android. O aviso já pede o segundo toque para encerrar
  window.reunioesControla = q => { if (!G || !G.g || G.fim) return; tiraAviso(); if (q === 'encerrar') fimJa(); else if (q === 'pausar' && !G.g.pausado()) pausaJa(); else if (q === 'continuar' && G.g.pausado()) seguir(); };
  // Gravando dá para abrir o resto do app: a gravação segue, e a tela dela volta igual. Só o botão Voltar, na tela da gravação, é segurado
  const naTela = () => !!(G && G.g && /^(#\/?)?$/.test(location.hash)); let noVivo = false, tocou = 0;
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') !== location.hash) tocou = Date.now(); }, true);
  window.addEventListener('popstate', () => { if (!G || !G.g || G.fim) return; const foi = Date.now() - tocou < 700; tocou = 0; if (noVivo && !foi) segurou(); noVivo = naTela(); });
  const comRede = () => { const n = $('gE'); if (G && G.g && n) n.textContent = G.g.pausado() ? 'em pausa' : semNet() ? 'gravando sem internet' : 'gravando'; };
  // Fechar a página não espera o banco do aparelho terminar de gravar. Por isso a nota e a fala em andamento vão para o localStorage, que grava na hora
  const solto = { le(id) { try { const v = JSON.parse(localStorage.getItem('reunioes_solto') || 'null'); return v && v.id === id ? v : null; } catch (e) { return null; } }, tira() { localStorage.removeItem('reunioes_solto'); } }; let soltoEm = 0;
  function guardaVivo(ja) {
    if (!G || (!ja && Date.now() - soltoEm < 1000)) return; soltoEm = Date.now(); const x = G.parcial.trim();
    try { localStorage.setItem('reunioes_solto', JSON.stringify({ id: G.id, notas: G.notas, fala: x ? { t: Math.round((G.comeco || 0) * 10) / 10, d: 2, x } : null })); } catch (e) { /* o áudio continua guardado */ }
  }
  // Além do aparelho, o texto ao vivo sobe para a nuvem enquanto grava: se o celular cair ou quebrar, ele já está lá
  let subindo = false, subiu = 0;
  async function salvaTexto() {
    if (!G || !G.g || G.fim || subindo || semNet() || !G.linhas.length || G.linhas.length === G.subiu || espera.l().some(m => m.id === G.id)) return; subindo = true; subiu = Date.now(); const g = G, n = g.linhas.length;
    try { await rascunho(g.id, g.linhas.slice()); g.subiu = n; } catch (e) { /* tenta de novo na próxima volta */ } finally { subindo = false; }
  }
  setInterval(() => { if (G && Date.now() - subiu > 2e4 + G.linhas.length * 40) salvaTexto(); }, 5000);
  const leVivo = async id => { const l = (await C.le('vivo:' + id)) || [], v = solto.le(id); return v && v.fala && !l.some(x => x.t >= v.fala.t) ? l.concat(v.fala) : l; };
  window.addEventListener('pagehide', () => guardaVivo(true)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardaVivo(true); });
  async function comeca(ent, segue) {
    if (G) { st('Você já está gravando.'); location.hash = '#/'; return; }
    if (segue) { form.sistema = segue.sistema && A.podeSistema(); const p = segue.prep && EN.prep(segue.prep); if (segue.ent || p) ent = { prep: p }; }
    const pr = !ent && !segue && EN.prep(form.dica); if (pr) { ent = { prep: pr }; if (!form.titulo.trim()) form.titulo = EN.titulo(pr); } const dica = segue ? segue.dica : ent ? 'ent' : form.dica === 'nao' ? '' : 'leve';
    const agora = new Date(), id = segue ? segue.id : crypto.randomUUID(), m = segue ? { id, titulo: segue.titulo, inicio: segue.inicio } : { id, titulo: form.titulo.trim().slice(0, 200) || 'Reunião de ' + fSP({ day: '2-digit', month: '2-digit' }).format(agora) + ', ' + horaSP(agora).replace(':', 'h'), inicio: agora.toISOString() }; let g;
    if (form.video && !form.sistema && podeVideo() && (!navigator.userActivation || navigator.userActivation.isActive)) await FOTOS.pega('');
    LC.para(); form.erro = ''; form.abrindo = true; desenha(); const ja = segue ? await leVivo(id) : [];
    const vivo = { liga: null }; G = { id, titulo: m.titulo, segue: !!segue, notas: segue ? (solto.le(id) || muda_depois.l()[id] || {}).notas || '' : '', linhas: ja, comeco: null, texto: ja.map(x => x.x).join(' ').slice(-6000), parcial: '', aviso: '', av: '', onda: [], ent: ent || null, dica }; if (dica) EN.nova(G, ent ? ent.prep : null, !ent);
    try {
      vivo.som = p => { if (vivo.liga) vivo.liga.som(p); if (TV.it) TV.it.som(p); }; vivo.para = () => { calaInt(); return vivo.liga && vivo.liga.para(); }; vivo.pausa = () => vivo.liga && vivo.liga.pausa();
      const som = T.medidor(); g = await A.grava({ r: id, de: segue ? { n: segue.n, t: segue.s } : null, sistema: form.sistema, vivo, nivel: (v, pcm) => { if (!G) return; G.onda.push(v); const q = som(pcm); if (q !== (G.som || '')) { G.som = q; if (q && navigator.vibrate) navigator.vibrate([200, 100, 200]); pinta(); } }, aviso: q => { if (!G) return; if (q === 'falando') { G.ouvi = true; if (navigator.vibrate) navigator.vibrate([300, 150, 300]); return pinta(); } G.aviso = { microfone: 'O microfone foi desligado. Encerre e grave de novo; o que já foi gravado está salvo.', mudo: 'O aparelho cortou o microfone, talvez por uma ligação.', sistema: 'O som do computador parou de ser compartilhado. O microfone continua gravando.', disco: 'Pouco espaço no aparelho. Encerre a gravação para não perder o que já foi dito.' }[q] || ''; pinta(); }, parte: () => { if (G && G.id === id && !G.fim) processa(id); } });
    } catch (e) { G = null; FOTOS.fecha(); form.abrindo = false; form.erro = GERRO[e.message] || 'Não consegui começar a gravar. Tente de novo.'; return desenha(); }
    form.abrindo = false; G.g = g; const anota = () => aberta.poe({ id, titulo: m.titulo, inicio: m.inicio, dica: G.dica, sistema: form.sistema, ent: !!ent, prep: (ent && ent.prep && ent.prep.id) || '' }); G.anota = anota; anota(); parou = null; tranca(); desenha(); document.documentElement.classList.add('grav'); window.addEventListener('beforeunload', segura);
    TV.s = []; ligaInt();
    if (form.video && podeVideo() && (g.tela() || FOTOS.aberta())) ligaVideo();
    // O texto ao vivo começa já. Não espera o banco, que numa rede ruim demora
    vivo.liga = A.legenda({ token: () => api('vivo', null, { vocab: palavras(id), idiomas: A.IDIOMAS }), reserva: async x => (await A.transcreve({ curto: true, audio: new Blob([T.wav(x)], { type: 'audio/wav' }), mime: 'audio/wav', dur: x.length / 16000, vocab: palavras(id), liga: ligado, api: (a, y) => api(a, id, y), manda: y => manda(id, y) })).falas.map(f => f.x).join(' '), texto: (t, fim) => { if (!G || G.id !== id) return; if (t) TV.mexeu = TV.mexeu.slice(-400).concat(performance.now()); if (!t && !fim) { G.parcial = ''; G.comeco = null; return pinta(); } t = T.trocaTexto(T.grafia(t), pares); const s = G.g.tempo(); if (G.comeco === null) G.comeco = Math.max(0, s - 1); if (fim) { G.linhas.push({ t: Math.round(G.comeco * 10) / 10, d: Math.round((s - G.comeco) * 10) / 10, x: t.trim() }); G.comeco = null; G.texto = (G.texto + ' ' + t.trim()).slice(-6000); G.parcial = ''; if (!G.fim) C.poe('vivo:' + id, G.linhas.slice()); } else G.parcial = t; guardaVivo(fim); pinta(); if (G.dica) EN.ouve(); }, aviso: t => { if (G) { G.av = t; pinta(); } } });
    if (ent) EN.marca(id, m.titulo.replace(/^Entrevista: /, ''), ent.prep).catch(() => {});
    if (segue) { processa(id); return; } try { espera.g(espera.l().filter(x => x.id !== m.id).concat(m)); if (L) L.unshift({ ...m, estado: 'gravando', duracao_s: 0, resumo: null }); await sobe(); } catch (e) { /* fica na lista de espera e sobe quando der */ }
  }
  const segura = e => { e.preventDefault(); e.returnValue = ''; };
  async function encerra() { usou('gravou');
    if (!G || G.fim) return; resgata(true); G.fim = true; tiraAviso(); const { id, notas, titulo, linhas, segue } = G; guardaVivo(true); if ($('gFim')) { $('gFim').disabled = true; $('gFim').textContent = 'Salvando'; }
    VIDEO.desliga(); const s = await G.g.para(), ult = G.parcial.trim(); if (ult) linhas.push({ t: Math.round((G.comeco || 0) * 10) / 10, d: 2, x: ult }); window.removeEventListener('beforeunload', segura); muda_depois.g(id, { duracao_s: Math.round(s), notas, ...(segue ? {} : { titulo }) }); await C.poe('vivo:' + id, linhas); solto.tira(); aberta.tira(); document.documentElement.classList.remove('grav');
    try { await Promise.race([sobe(), new Promise((ok, ruim) => setTimeout(() => ruim(new Error('tempo')), 8000))]); await rascunho(id, linhas); await C.tira('vivo:' + id); } catch (e) { st('Sem conexão. O áudio e as notas estão guardados neste aparelho.', true); }
    G = null; FOTOS.fecha(); form = { titulo: '', sistema: form.sistema, video: form.video, dica: form.dica === 'nao' ? 'nao' : 'cartoes' };
    location.hash = '#/r/' + id; processa(id); setTimeout(talvezBaixe, 15000);
  }
  const FI = window.ReunioesFila, FILA = FI.monta({ h, bt, st, A, dono: () => uid, semNet, gravando: () => !!G, desenha: () => { if (!G && !digitando() && /^(#\/?(reunioes)?)?$/.test(location.hash)) desenha(); }, lista: () => lista(), atual: () => L, cria, processa, deve: async r => devo.l().includes(r) || (await A.guarda.partes(r)).some(p => p.estado !== 'ok'), ativa: r => !!(proc[r] && proc[r].fase), celular: () => !!window.AppReunioes || matchMedia('(pointer:coarse) and (max-width:900px)').matches, sb });
  async function traz(arqs) {
    arqs = [...(arqs || [])]; if (arqs.length > 1 || (arqs.length && FILA.tem())) return FILA.poe(arqs); let arq = arqs[0]; if (arq && arq.le) { const nome = arq.name, mod = arq.lastModified; try { arq = new File([await arq.le()], nome, { lastModified: mod || Date.now() }); } catch (e) { return st('Não consegui abrir o áudio compartilhado.', true); } }
    if (!arq) return; if (arq.size > 400e6) { form.erro = 'Arquivo maior que 400 MB. Corte em partes menores.'; return desenha(); }
    const id = crypto.randomUUID(), q = new Date(await FI.quando(arq, arq.name, arq.lastModified, Date.now())); form.erro = ''; form.lendo = true; desenha();
    try { const s = await A.importa(id, arq); await cria({ id, titulo: form.titulo.trim().slice(0, 200) || arq.name.replace(/\.[^.]+$/, '').slice(0, 200) || 'Áudio importado', inicio: q.toISOString(), duracao_s: Math.round(s) }).catch(e => { if (e.message !== 'rede') throw e; }); await lista().catch(() => {}); form.titulo = ''; form.lendo = false; location.hash = '#/r/' + id; processa(id); }
    catch (e) { form.lendo = false; form.erro = e.message === 'arquivo' ? 'Não consegui abrir este arquivo. Use mp3, m4a, wav ou webm.' : dizErro(e); desenha(); }
  }

  // ---------- Telas ----------
  const opcao = (nome, val, atual, t, x, f, off) => h('label.op', null, h('input', { type: 'radio', name: nome, checked: val === atual, disabled: off, change: f }), h('span', null, h('b', null, t), h('small', null, x)));
  function somOps() {
    const som = v => () => { form.sistema = v; localStorage.setItem('reunioes_som', v ? 'tudo' : 'mic'); desenha(); };
    return A.podeSistema() && h('fieldset.ops', null, h('legend', null, 'O que gravar'),
        opcao('so', true, form.sistema, 'Microfone e som do computador', 'Meet, Teams, Zoom ou vídeo. Na janela que abrir, ligue o áudio.', som(true)),
        opcao('so', false, form.sistema, 'Só o microfone', 'Reunião presencial, aula ou uma ideia sua.', som(false)),
        VIDEO.pode() && h('label.op.filma', null, h('input', { type: 'checkbox', id: 'gFv', checked: !!form.video, change: e => { form.video = e.target.checked; localStorage.setItem('reunioes_video', form.video ? 'sim' : ''); desenha(); if ($('gFv')) $('gFv').focus(); } }), h('span', null, h('b', null, 'Gravar a tela também'), h('small', null, VIDEO.tem() ? 'Salvo só neste computador, na pasta ' + VIDEO.PASTA + '.' : 'Salvo só neste computador, em Downloads.'))),
        form.video && VIDEO.pode() && !VIDEO.tem() && VIDEO.podePasta() && h('p.g.filma', null, 'Primeira vez neste computador: na janela que abrir, entre em Downloads, crie a pasta ' + VIDEO.PASTA + ', se ela não existir, e selecione. Sem isso, o vídeo vai solto em Downloads. ', VIDEO.botaoPasta()));
  }
  function painel() {
    const ja = T.agora(ev, diaSP(new Date()), horaSP(new Date())), pode = ligado.google || ligado.deepgram || ligado.reserva || ligado.assembly, vai = !pode || form.abrindo || form.lendo;
    return h('section.grava', { 'aria-labelledby': 'tit' }, h('h1', { id: 'tit', tabindex: '-1' }, 'Gravar'), avisoParada(), semNet() && h('p.semnet', { role: 'status' }, LC.tem() ? 'Sem internet. Pode gravar: o texto aparece ao vivo, feito neste aparelho, e melhora quando ela voltar.' : 'Sem internet. Pode gravar: o áudio fica neste aparelho e vira texto quando ela voltar.'),
      ja && ja.t !== form.titulo && h('p.ja', null, 'Na agenda agora: ' + ja.t + ' ', bt('Usar este nome', () => { form.titulo = ja.t; desenha(); }, 'lk')),
      form.erro && h('p.erro', { role: 'alert' }, form.erro),
      bt([h('span.bola', { 'aria-hidden': 'true' }), form.abrindo ? 'Abrindo o microfone' : 'Gravar agora'], () => comeca(), 'rec ja1', { id: 'gVai', disabled: vai }),
      h('div.duo', null, h('a.q', { href: '#/preparo', click: () => EN.abaPreparar() }, 'Preparar conversa'), h('label.arq.q' + (pode && !form.lendo ? '' : '.off'), null, form.lendo ? 'Lendo o arquivo' : 'Importar gravações', h('input', { type: 'file', multiple: true, accept: 'audio/*,video/mp4,video/webm,.m4a', disabled: !pode || form.lendo, change: e => traz(e.target.files) }))),
      !LC.tem() && LC.cabe() && !semNet() && LC.redePaga() && LC.baixando() === null && h('p.semnet', null, 'Para ter texto ao vivo sem internet, baixe ' + LC.MB + ' MB uma vez. ', bt('Baixar', e => { e.target.disabled = true; baixaLC(); }, 'lk')),
      FILA.tela(), somOps(), VIDEO.aviso(),
      h('details.mais', { open: form.mais, toggle: e => { form.mais = e.target.open; } }, h('summary', null, 'Assunto e dicas'), h('label', { for: 'gT' }, 'Assunto'), h('input', { id: 'gT', type: 'text', maxlength: 200, autocomplete: 'off', value: form.titulo, placeholder: 'Pode deixar em branco', input: e => { form.titulo = e.target.value; } }),
        h('label', { for: 'gD' }, 'Dicas para responder'), h('select', { id: 'gD', change: e => { form.dica = e.target.value; localStorage.setItem('reunioes_dica', form.dica === 'nao' ? 'nao' : 'sim'); } }, EN.fontes().map(([v, t]) => h('option', { value: v, selected: v === form.dica }, t))), h('p.g.dic', null, 'Quando alguém faz uma pergunta, a resposta aparece na tela enquanto grava.')),
      h('p.g', null, 'Avise quem está na conversa. O áudio e os prints vão para serviços gratuitos, que podem usá-los para melhorar os produtos deles.'));
  }
  function inicio() {
    return [h('div.duas', null, painel(), proximos()),
      h('section.arquivo', null, h('div.cab', null, h('h2', null, 'Últimas reuniões'), (L || []).length > 0 && h('a.volta', { href: '#/reunioes' }, 'Ver todas')), avisoGuardadas(), !(L || []).length && h('p.vazio', null, L ? 'A primeira reunião gravada aparece aqui, com o resumo pronto.' : 'Carregando...'), porDia((L || []).filter(comFala).slice(0, 3)))];
  }
  // As reuniões por período, em linhas curtas. Gravação sem fala não ocupa a lista: fica só na pasta dela
  const comFala = m => m.assunto !== PA.MUDA.id;
  function porDia(l, marcar) {
    const hj = diaSP(new Date()), on = diaSP(new Date(Date.now() - 864e5)), sem = diaSP(new Date(Date.now() - 6 * 864e5)), nome = m => { const x = new Date(m.inicio), d = diaSP(x); return d === hj ? 'Hoje' : d === on ? 'Ontem' : d >= sem ? 'Nos últimos 7 dias' : fSP({ month: 'long', year: 'numeric' }).format(x).replace(/^./, z => z.toUpperCase()); };
    const dias = []; for (const m of l) { const d = nome(m); if (!dias.length || dias[dias.length - 1][0] !== d) dias.push([d, []]); dias[dias.length - 1][1].push(m); }
    return dias.map(([d, x]) => h('div.dia', null, h('h3', null, d), h('ul', null, x.map(m => h('li', null, (marcar ? f => VAR.caixa(m, f) : f => h('a', { href: '#/r/' + m.id }, f))([h('span.hr', null, /^(Hoje|Ontem)$/.test(d) ? horaSP(new Date(m.inicio)) : fSP({ day: '2-digit', month: '2-digit' }).format(new Date(m.inicio))), h('span.tx', null, h('b', null, m.titulo), h('span', null, (proc[m.id] && (proc[m.id].fase || 'Falta transcrever')) || (m.resumo && m.resumo.resumo) || (FILA.naNoite(m.id) ? 'Na fila da madrugada' : m.estado === 'gravando' ? 'Sem transcrição neste aparelho' : 'Sem resumo')), h('small', null, marca(m), (guardadas.has(m.id) || espera.l().some(x => x.id === m.id)) && h('span.noaparelho', null, 'Guardada no aparelho'), minutos(m.duracao_s), m.juntou && h('span', null, m.juntou.length + ' juntadas'), m.doc && h('span', null, 'Com documento')))])))))); 
  }
  // Uma recomendação por semana, com o motivo e o botão que resolve
  const MEL = window.ReunioesMelhoria; let bytes = null, medindo = false;
  const mede = () => { if (bytes !== null || medindo || semNet()) return; medindo = true; SOM.tamanho().then(b => { bytes = b; const k = location.hash; if ((k === '#/reunioes' || k === '#/ligar') && !G && !digitando()) desenha(); }, () => {}).finally(() => { medindo = false; }); };
  function daSemana() {
    if (!L || !L.length || achados || pasta || G) return null; mede(); const hj = diaSP(new Date()), sete = diaSP(new Date(Date.now() + 7 * 864e5));
    const l = MEL.ideias({ hoje: hj, agora: Date.now(), l: L.filter(comFala), semPreparo: EN.semPreparo(futuros().filter(e => e.d <= sete)), fora: LC.tem(), podeFora: LC.cabe(), audio: { bytes: bytes || 0, teto: window.ReunioesSom.TETO, dias: window.ReunioesSom.DIAS }, sozinho: localStorage.getItem('reunioes_autodoc') === 'sim', tema: EN.temaForte(), uso: guardado('reunioes_uso') });
    const { g, r } = MEL.daSemana(l, guardado('reunioes_semana'), hj); guardado('reunioes_semana', g); if (!r) return null; const fim = v => { guardado('reunioes_semana', v); };
    return h('section.semana', { 'aria-labelledby': 'smT' }, h('div', null, h('h2', { id: 'smT' }, r.t), h('p', null, r.x)), h('div.row', null, bt(r.b, () => { fim(r.vai ? { ...g, fim: 1 } : MEL.recusa(g, hj)); if (r.vai) location.hash = r.vai; else desenha(); }), bt('Agora não', () => { fim(MEL.recusa(g, hj)); desenha(); st('Certo. Semana que vem tem outra.'); }, 'lk')));
  }
  function todas() {
    const l = achados || L || [], v = naPasta(l), pn = VAR.painel(); if (pn) return h('section.arquivo', null, h('h1', { id: 'tit', tabindex: '-1' }, 'Suas reuniões'), pn);
    return h('section.arquivo', null, h('div.cab', null, h('h1', { id: 'tit', tabindex: '-1' }, 'Suas reuniões'), l.length > 0 && VAR.liga(), h('input', { id: 'bus', type: 'search', 'aria-label': 'Buscar nas reuniões', placeholder: 'Buscar uma palavra dita', value: busca, input: e => { busca = e.target.value; clearTimeout(procura.t); procura.t = setTimeout(procura, 350); } })),
      avisoGuardadas(), FILA.tela(), !VAR.ligado() && daSemana(), !l.length && h('p.vazio', null, achados ? 'Nenhuma reunião tem essas palavras.' : L ? 'A primeira reunião gravada aparece aqui, com o resumo pronto.' : 'Carregando...'), l.length > 0 && filtros(l), l.length > 0 && !v.length && h('p.vazio', null, 'Nada nesta pasta.', ' ', bt('Ver todas', () => { pasta = ''; desenha(); }, 'lk')), porDia(v, VAR.ligado()), VAR.barra(l, v));
  }
  // Sem internet, a busca lê as cópias guardadas neste aparelho: título, resumo e texto falado
  async function procuraNoAparelho(w) {
    const l = L || await C.le('lista') || [], achou = [];
    for (const m of l) { const c = await C.le('r:' + m.id); const texto = T.simples([m.titulo, m.resumo && m.resumo.resumo, c && c.texto, c && (c.falas || []).map(f => f.x).join(' '), c && c.notas].filter(Boolean).join(' ')); if (w.every(x => texto.includes(x))) achou.push(m); }
    return achou;
  }
  async function procura() {
    const w = T.simples(busca).split(/\s+/).filter(x => x.length > 1); if (!w.length) achados = null;
    else if (semNet()) achados = await procuraNoAparelho(w.slice(0, 6));
    else { let q = sb.from('reunioes').select(CAMPOS).order('inicio', { ascending: false }).limit(60); for (const x of w.slice(0, 6)) q = q.like('texto', '%' + x.replace(/[\\%_]/g, '\\$&') + '%'); const { data, error } = await q; achados = error ? await procuraNoAparelho(w.slice(0, 6)) : data || []; }
    if (!M && $('bus')) { const p = $('bus') && $('bus').selectionStart; desenha(); $('bus').focus(); $('bus').setSelectionRange(p, p); }
  }
  // Gravando: a tela é montada uma vez e só o que muda é pintado, para não atrapalhar quem está anotando
  function gravando() {
    const pausa = bt('Pausar', () => (G.g.pausado() ? seguir() : pausar()), 'q', { id: 'gP' });
    return h('section.aovivo.comdica', null, h('div.topo', null, h('h1', { id: 'tit', tabindex: '-1' }, G.titulo), h('p', null, h('time', { id: 'gH' }, '0:00'), ' ', h('span', { id: 'gE' }, 'gravando')), h('div.row.ctl', null, A.podeSistema() && bt('Print', () => FOTOS.print(G.id), 'q', { id: 'gPr', title: 'Tira uma foto da tela compartilhada e põe nas notas' }), FOTOS.podeFlutuar() && bt('Janelinha de print', () => FOTOS.flutua(G.id), 'q', { id: 'gFl', title: 'Abre uma janelinha com o botão de print. Ela fica por cima do Teams, do Meet ou do Zoom, na mesma tela ou na outra' }), pausa, bt('Encerrar', encerrar, 'q', { id: 'gFim' }))), h('div.pausada', { id: 'gZ', role: 'alert', hidden: true }),
      h('div.onda', null, podeVideo() && botaoVideo(), h('canvas', { id: 'gO', 'aria-hidden': 'true' })), h('p.erro', { id: 'gA', role: 'alert' }),
      h('div.cena' + (G.dica ? '' : '.so'), null, h('section.dito-v' + (TV.on ? '.comtra' : ''), null, h('div.cabv', null, h('h2', null, 'Ao vivo'), h('div.chaves', null, !G.ent && botaoDica(), botaoTraduz())), h('p.cabt', { 'aria-hidden': 'true' }, h('span', null, 'Original'), h('span', null, 'Português')), h('p.leg', { id: 'gL' }, 'Fale, e o texto aparece aqui.'), h('p.g', { id: 'gV' })),
        G.dica && dicasV()),
      h('section.nts', null, h('h2', null, 'Suas notas'), h('textarea', { id: 'gN', maxlength: 20000, 'aria-label': 'Suas notas', placeholder: 'Anote só o que não pode esquecer. O resumo dá prioridade a isso.', input: e => { G.notas = e.target.value; muda_depois.g(G.id, { notas: G.notas }); guardaVivo(true); } }, G.notas), FOTOS.area(G.id)),
      h('p.g', null, window.AppReunioes ? 'O app segue gravando com a tela apagada enquanto o aviso estiver no topo. Faça um teste curto antes da primeira reunião importante.' : /iPhone|iPad|Android/.test(navigator.userAgent) ? 'Deixe o app aberto: se o celular bloquear ou você trocar de app, a gravação pode parar. Dentro dele, pode usar o menu à vontade.' : 'Pode trocar de aba ou usar o menu. Só não feche esta página.'));
  }
  // ---------- Traduzir ao vivo ----------
  // Uma opção só, desligada de início. Muda o que aparece aqui, nunca o texto guardado
  // O intérprete traduz enquanto a pessoa fala. s: trechos da tela, em ordem, do intérprete (P) ou da tradução por texto (de, ate), que é a reserva
  const TV = { on: false, m: new Map(), indo: false, livre: 0, av: '', it: null, s: [], ab: { n: 0 }, mexeu: [] }; try { TV.on = localStorage.getItem('reunioes_traduz') === '1'; } catch (e) { /* começa desligada */ }
  const comInt = () => { const u = TV.s[TV.s.length - 1]; return u && u.P; };
  function calaInt() { if (TV.it) TV.it.para(); TV.it = null; }
  function ligaInt() {
    if (!TV.on || !G || !G.g || TV.it) return; const g = G, vale = () => G === g && TV.it; if (!TV.s.length) TV.s = [{ de: Math.max(0, G.linhas.length - 40) }];
    const c = navigator.connection; if (c && c.saveData) return; // economia de dados ligada no aparelho: fica a tradução por texto, que gasta quase nada
    TV.it = A.interprete({
      token: () => { if (semNet()) throw new Error('rede'); return api('vivo', null, { traduz: true, vocab: palavras(g.id) }); },
      ouviu: (x, id, em) => { const P = vale() && comInt(); if (P) { P.ouviu(x, id, em); pinta(); } },
      traduziu: (x, em) => { const P = vale() && comInt(); if (P) { P.traduziu(x, em); pinta(); } },
      estado: ok => { if (!vale()) return; const u = TV.s[TV.s.length - 1]; if (ok && !(u && u.P)) { if (u) { u.ate = G.linhas.length; u.resto = G.parcial; } TV.s.push({ P: T.pares() }); TV.av = ''; } else if (!ok && u && u.P) TV.s.push({ de: G.linhas.length, pula: G.parcial }); if (TV.s.length > 12) TV.s.shift(); pinta(); }
    });
  }
  // O que só o intérprete ouviu entra no texto guardado, e mostra à versão final onde escutar de novo
  // Espera o transcritor principal seguir adiante: numa queda ele ouve de novo, e a frase não pode entrar duas vezes
  function resgata(tudo) {
    const P = G && G.g && TV.it && comInt(); if (!P) return; const ja = performance.now();
    for (const u of P.l) {
      if (u.visto || (tudo !== true && (ja - u.em < 15000 || !(TV.mexeu[TV.mexeu.length - 1] > u.em + 3000)))) continue; u.visto = true; const x = T.trocaTexto(T.grafia(u.o), pares).trim(); if ((x.match(/\S+/g) || []).length < 4 || TV.mexeu.some(m => m > u.ini - 1500 && m < u.em + 1500) || T.lembra(x, G.linhas.slice(-6).map(l => l.x).join(' ') + ' ' + G.parcial) > 0.4) continue;
      const s = G.g.tempo(), t = Math.max(0, s - (ja - u.ini) / 1000 - 1), n = { t: Math.round(t * 10) / 10, d: Math.round((u.em - u.ini) / 100) / 10 + 1, x }; let i = G.linhas.length; while (i && G.linhas[i - 1].t > n.t) i--; G.linhas.splice(i, 0, n); G.texto = (G.texto + ' ' + x).slice(-6000); if (!G.fim) C.poe('vivo:' + G.id, G.linhas.slice()); if (G.dica) EN.ouve();
    }
  }
  setInterval(resgata, 1000);
  function falado(s = { de: G.linhas.length - 40 }) {
    let id = 'pt', p = s.ate === undefined ? G.parcial : s.resto || ''; const o = [], poe = (x, aberta) => { id = window.ReunioesEntrevista.falaEm(x, id); o.push({ x, id, aberta }); }, l = G.linhas.slice(Math.max(0, s.de), s.ate).slice(-40).map(x => x.x);
    // O começo desta frase já apareceu pelo intérprete
    if (s.pula) { const n = s.pula.trim().split(/\s+/).length, corta = x => (T.lembra(s.pula, x) > 0.6 ? x.trim().split(/\s+/).slice(n).join(' ') : x); if (l.length) l[0] = corta(l[0]); else p = corta(p); }
    l.forEach(x => T.frases(x).forEach(y => poe(y, false))); p = T.frases(p); p.forEach((x, i) => poe(x, i === p.length - 1 && !/[.!?…]$/.test(x))); return o;
  }
  const daAberta = u => !!TV.ab.x && T.simples(u.x).split(/\s+/).slice(0, 3).join(' ') === T.simples(TV.ab.x).split(/\s+/).slice(0, 3).join(' '); // a tradução guardada é desta frase, e não da anterior
  async function traduz() {
    if (!TV.on || !G || !G.g || TV.indo || comInt() || semNet() || Date.now() < TV.livre) return; const n = u => (u.x.match(/\S+/g) || []).length, g = G, l = falado(TV.s[TV.s.length - 1]), falta = l.filter(u => u.id !== 'pt' && !u.aberta && !TV.m.has(u.x)).slice(-10), ab = l[l.length - 1];
    // Fala corrida: não espera a frase fechar, traduz o que já deu a cada 6 palavras novas
    if (ab && ab.aberta && ab.id !== 'pt' && n(ab) >= 6 && (!daAberta(ab) || n(ab) >= TV.ab.n + 6)) falta.push(ab); if (!falta.length) return;
    TV.indo = true; TV.livre = Date.now() + 2000;
    try { const fr = [...new Set(falta.map(u => u.x))], { r } = await api('traduzir', g.id, { frases: fr, antes: l.slice(0, l.indexOf(falta[0])).slice(-3).map(u => u.x).join(' ').slice(-400), vocab: palavras(g.id) }); fr.forEach((x, i) => TV.m.set(x, r[i])); if (falta.includes(ab) && ab.aberta) TV.ab = { n: n(ab), x: ab.x, r: r[fr.indexOf(ab.x)] }; else if (!ab || !ab.aberta) TV.ab = { n: 0 }; TV.av = ''; }
    catch (e) { TV.livre = Date.now() + (e.message === 'dono' ? 1500 : 9000); if (e.message !== 'dono') TV.av = 'A tradução parou. Tento de novo sozinho.'; }
    TV.indo = false; if (G === g) pinta();
  }
  setInterval(traduz, 800);
  // Original à esquerda e português à direita. O que já foi dito em português ocupa a linha inteira
  const lado = (o, id, p) => h('span.tra', null, h('span', { lang: id }, o), h('b', null, p || '…'));
  const traduzido = () => (TV.s.length ? TV.s : [undefined]).slice(-6).flatMap(s => s && s.P ? s.P.l.slice(-40).map(u => u.id === 'pt' ? h('span.dpt', null, T.trocaTexto(T.grafia(u.o), pares)) : lado(T.trocaTexto(T.grafia(u.o), pares), u.id, u.p)) : falado(s).map(u => u.id === 'pt' ? h('span.dpt', null, u.x) : lado(u.x, u.id, TV.m.get(u.x) || (u.aberta && daAberta(u) && TV.ab.r) || '')));
  const dicasV = () => h('section.dicas', { 'aria-label': 'Dicas para responder' }, EN.aoVivo());
  // Fica sempre no mesmo lugar: um toque sem querer se desfaz com outro, e as respostas que já saíram voltam
  const botaoDica = () => bt('Dicas', e => {
    if (!G) return; G.dica = G.dica ? '' : 'leve'; const on = !!G.dica, c = e.target.closest('.cena'), v = c.querySelector('.dicas'); e.target.setAttribute('aria-pressed', String(on)); c.classList.toggle('so', !on);
    if (v) v.remove(); if (on) { EN.volta(G); c.append(dicasV()); EN.pinta(); EN.ouve(); } else EN.descansa(); if (G.anota) G.anota();
  }, 'trd', { id: 'gDc', 'aria-pressed': String(!!G.dica), title: 'Mostra ou esconde as dicas e o botão Mandar para a IA' });
  const podeVideo = () => A.podeSistema() && VIDEO.pode();
  const botaoVideo = () => bt('Gravar tela', () => { if (!G || !G.g || G.fim) return; if (VIDEO.ligado()) VIDEO.desliga('', true); else ligaVideo(); }, 'trd', { id: 'gVd', 'aria-pressed': String(VIDEO.ligado()), title: 'Grava o vídeo da tela num arquivo deste computador' });
  // Com o som do computador, a tela já está compartilhada. Só com o microfone, o navegador pergunta qual tela
  async function ligaVideo() { const g = G, t = await FOTOS.pega(g.id); if (!G || G !== g || !g.g || g.fim) return; if (!t) return st('Nenhuma tela foi escolhida. O áudio continua gravando.'); await VIDEO.liga({ r: g.id, titulo: g.titulo, inicio: Date.now(), tela: t, som: g.g.som() }); if (G === g && g.pausou) VIDEO.pausa(); }
  const botaoTraduz = () => bt('Traduzir', e => { TV.on = !TV.on; TV.av = ''; TV.livre = 0; try { localStorage.setItem('reunioes_traduz', TV.on ? '1' : ''); } catch (x) { /* vale só agora */ } e.target.setAttribute('aria-pressed', String(TV.on)); e.target.closest('.dito-v').classList.toggle('comtra', TV.on); if (TV.on) ligaInt(); else { calaInt(); TV.s = []; } pinta(); traduz(); }, 'trd', { id: 'gT', 'aria-pressed': String(TV.on), title: 'Mostra em português o que for dito em inglês ou espanhol' });
  function pinta() {
    if (!G || !$('gL')) return; const z = $('gZ'), em = !!G.pausou; if (!em) G.ouvi = false; if (z && (z.hidden === em || (G.ouvi && !z.dataset.o))) { z.hidden = !em; z.dataset.o = G.ouvi ? '1' : ''; $('gP').textContent = em ? 'Continuar' : 'Pausar'; z.replaceChildren(...(em ? [h('p', null, h('b', null, G.ouvi ? 'Tem gente falando e a gravação está em pausa.' : 'Em pausa desde ' + horaSP(G.pausou).replace(':', 'h') + '.'), ' O que for dito agora não é gravado. O texto até aqui está guardado.'), bt('Continuar gravando', seguir, 'rec', { id: 'gSeg' })] : [])); } if (G.texto || G.parcial || comInt()) { const p = $('gL'); p.replaceChildren(...(TV.on ? traduzido() : [G.texto, ' ', h('span', null, G.parcial)])); p.scrollTop = p.scrollHeight; } $('gV').textContent = [G.av, TV.on && (semNet() ? 'A tradução volta com a internet.' : TV.av)].filter(Boolean).join(' '); $('gA').textContent = [!G.pausou && SOM_RUIM[G.som], G.aviso].filter(Boolean).join(' '); if (G.dica && $('eA') && !$('eA').firstChild) EN.pinta();
  }
  function onda() {
    if (!G || !G.g) return; const fora = $('gH2'); if (fora) { fora.textContent = T.relogio(G.g.tempo()); $('gE2').textContent = G.g.pausado() ? 'Em pausa' : 'Gravando'; }
    if (!$('gO')) { if (G.onda.length > 600) G.onda.splice(0, G.onda.length - 400); return; } $('gH').textContent = T.relogio(G.g.tempo());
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
  // ---------- Conversa gravada: só o texto e tradução ao lado ----------
  const limpo = () => { try { return localStorage.getItem('reunioes_limpo') === '1'; } catch (e) { return false; } };
  const TP = { on: new Map(), faz: new Set(), av: new Map() }, ligadaT = m => (TP.on.has(m.id) ? TP.on.get(m.id) : Object.keys(m.traducao || {}).length > 0);
  const trechos = m => T.emTrechos(m.falas, window.ReunioesEntrevista.falaEm, window.ReunioesEntrevista.idioma(m.falas.slice(0, 12).map(f => f.x).join(' ').slice(0, 3000)));
  const chaveL = (t, on, f, id, dica) => bt(t, e => { f(!on); desenha(); const n = $(id); if (n) n.focus({ preventScroll: true }); }, 'trd', { id, 'aria-pressed': String(on), title: dica });
  const modos = (m, tem) => h('div.modos', null, chaveL('Só o texto', limpo(), v => { try { localStorage.setItem('reunioes_limpo', v ? '1' : ''); } catch (e) { /* segue mostrando as pessoas */ } }, 'cL', 'Esconde as pessoas e as horas'), tem && chaveL('Traduzir', ligadaT(m), v => { TP.on.set(m.id, v); if (v) traduzTudo(m); }, 'cT', 'Mostra o português ao lado do que foi dito em inglês ou espanhol'), tem && ligadaT(m) && h('span.g', { id: 'cTs', role: 'status' }, ...avisoT(m)), podeOrg(m) && chaveL('Organizar', org, v => { org = v; feitos = []; }, 'cO', 'Mudar a ordem dos trechos ou apagar'));
  // Ordem dos trechos. Só na versão final: enquanto transcreve ou revisa, o texto ainda troca sozinho
  let org = false, feitos = [];
  const foco = k => { const n = $(k); if (n) n.focus({ preventScroll: true }); }, podeOrg = m => m.falas.length > 0 && !m.falas.some(f => f.v) && !(proc[m.id] && proc[m.id].fase) && ![...revendo].some(k => k.startsWith(m.id));
  function mexe(m, f, ok, k) { feitos = feitos.concat([m.falas]).slice(-20); salva(m.id, { falas: f }, ok); desenha(); foco(k); }
  const setas = (m, ps, i) => h('div.mv', null, bt('Subir', () => mexe(m, VR.moveTrecho(ps, i, -1), '', (i > 1 ? 'oS' : 'oD') + (i - 1)), 'q', { id: 'oS' + i, disabled: !i, 'aria-label': 'Subir o trecho de ' + ps[i].quem }), bt('Descer', () => mexe(m, VR.moveTrecho(ps, i, 1), '', (i + 2 < ps.length ? 'oD' : 'oS') + (i + 1)), 'q', { id: 'oD' + i, disabled: i === ps.length - 1, 'aria-label': 'Descer o trecho de ' + ps[i].quem }), bt('Apagar trecho', () => mexe(m, VR.tiraTrecho(ps, i), 'Trecho apagado. Dá para desfazer.', 'orgD'), 'q', { 'aria-label': 'Apagar o trecho de ' + ps[i].quem }));
  const avisoT = m => { const a = TP.av.get(m.id) || ''; return [a, TP.faz.has(m.id) || !a ? '' : bt('Tentar de novo', () => traduzTudo(m), 'lk')].filter(Boolean); };
  const dizT = (m, t) => { if (t) TP.av.set(m.id, t); else TP.av.delete(m.id); const n = $('cTs'); if (n && M && M.id === m.id) n.replaceChildren(...avisoT(m)); };
  const celula = (k, v) => (v ? [T.grafia(Array.isArray(v) ? v[0] : v), Array.isArray(v) && h('small', null, 'Confira datas e números no original.')].filter(Boolean) : ['...']);
  // Traduz só o que falta e guarda com a gravação: da próxima vez abre pronto, em qualquer aparelho e sem internet
  async function traduzTudo(m) {
    if (TP.faz.has(m.id)) return; const l = trechos(m).flat(), ac = { ...(m.traducao || {}) }, falta = l.filter((u, i) => u.id !== 'pt' && /\p{L}/u.test(u.x) && !ac[u.k] && l.findIndex(z => z.k === u.k) === i); if (!falta.length) return dizT(m, '');
    if (semNet()) return dizT(m, 'A tradução precisa de internet.'); TP.faz.add(m.id); let feito = 0, erro = '';
    try {
      while (feito < falta.length) {
        const q = []; let t = 0; for (const u of falta.slice(feito, feito + 24)) { if (q.length && t + u.x.length > 6000) break; q.push(u); t += u.x.length; }
        dizT(m, falta.length > 24 ? 'Traduzindo, ' + Math.round(feito / falta.length * 100) + '%' : 'Traduzindo'); const op = { depois: true, frases: q.map(u => u.x.trim()), antes: l.slice(0, l.indexOf(q[0])).slice(-3).map(u => u.x).join(' ').slice(-600), vocab: palavras(m.id) };
        const r = await api('traduzir', m.id, op).catch(async e => { if (!/^(cota|servico|tempo)$/.test(e.message)) throw e; await sono(6000); return api('traduzir', m.id, op); });
        q.forEach((u, i) => { ac[u.k] = r.v.includes(i) ? [r.r[i], 1] : r.r[i]; document.querySelectorAll('[data-tr="' + u.k + '"]').forEach(n => n.replaceChildren(...celula(u.k, ac[u.k]))); }); feito += q.length; m.traducao = { ...ac }; if (M && M.id === m.id) M.traducao = m.traducao;
      }
    } catch (e) { erro = e.message === 'rede' || semNet() ? 'A internet caiu no meio da tradução.' : e.message === 'cota' ? 'O limite grátis de agora acabou. Espere um minuto.' : 'A tradução não terminou.'; }
    TP.faz.delete(m.id); if (feito) { const vale = new Set(l.map(u => u.k)); salva(m.id, { traducao: Object.fromEntries(Object.entries(ac).filter(([k]) => vale.has(k))) }); } dizT(m, erro);
  }
  // Um trecho editável. A correção vale na fala inteira, e o trecho corrigido ganha tradução nova
  const editavel = (m, p, f, i, ps, j) => h('span', { contenteditable: 'plaintext-only', role: 'textbox', 'aria-label': 'Fala de ' + p.quem, spellcheck: 'false', blur: e => {
    const n = e.target.textContent.trim(); if (!n || n === ps[j].trim()) { e.target.textContent = ps[j].trim(); return; } ps[j] = n + (/\s*$/.exec(ps[j])[0]); const x = ps.join('').trim(), d = T.diferenca(f.x, x), o = d && T.podeSempre(d[0]);
    salva(m.id, { falas: m.falas.map((y, k) => (k === i ? { ...y, x } : y)) }, o ? '' : 'Correção salva.'); f.x = x; if (o) oferece(m, d); if (ps.length > 1 || ligadaT(m)) refazT(m, e.target, ps[j]);
  }, keydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } } }, ps[j].trim());
  const refazT = (m, no, x) => { const c = no.parentNode && no.parentNode.querySelector('[data-tr]'); if (!c || !ligadaT(m)) return; const k = T.codTrecho(x); c.dataset.tr = k; c.replaceChildren(...celula(k, (m.traducao || {})[k])); traduzTudo(M && M.id === m.id ? M : m).then(() => { if (c.isConnected && c.textContent === '...' && !TP.faz.has(m.id)) desenha(); }); };
  function conversa(m) {
    if (!m.falas.length) return h('p.vazio', null, proc[m.id] && proc[m.id].fase ? 'A conversa aparece aqui em instantes.' : 'Não há texto nesta reunião.');
    const tr = m.falas.flatMap((f, i) => (f.r || []).map((x, k) => ({ i, k, de: x[0], para: x[1] })));
    const tt = trechos(m), tem = !m.falas.some(f => f.v) && tt.some(l => l.some(u => u.id !== 'pt')), on = tem && ligadaT(m), so = limpo(), tz = m.traducao || {};
    if (on && !TP.av.get(m.id)) setTimeout(() => traduzTudo(m)); // texto que mudou depois da tradução
    const texto = (p, f, i) => { if (!on) return [editavel(m, p, f, i, [f.x], 0), ' ']; const l = tt[i], ps = l.map(u => u.x); return l.map((u, j) => (u.id === 'pt' ? h('div.tl.um', null, editavel(m, p, f, i, ps, j)) : h('div.tl', null, editavel(m, p, f, i, ps, j), h('div', { 'data-tr': u.k, lang: 'pt-BR' }, ...celula(u.k, tz[u.k]))))); };
    return [h('p.g', null, m.falas.some(f => f.v) ? 'Este é o texto ao vivo. A versão final, com quem falou, troca este aqui sozinha.' : limpo() ? 'Toque no texto para corrigir.' : 'Toque no texto para corrigir. Toque na hora para ouvir aquele trecho.'),
      modos(m, tem), Array.isArray(m.juntou) && h('p.g', null, 'Juntada de: ', m.juntou.map((j, i) => [i ? ', ' : '', h('a', { href: '#/r/' + j.id }, j.o)])),
      org && podeOrg(m) && h('p.orgb', { role: 'status' }, 'Suba, desça ou apague um trecho. O áudio não muda. ', feitos.length > 0 && bt('Desfazer', () => { const f = feitos.pop(); salva(m.id, { falas: f }, 'Voltou como estava.'); desenha(); foco('orgD'); }, 'lk', { id: 'orgD' })),
      !limpo() && tr.length > 0 && h('details.tro', null, h('summary', null, tr.length === 1 ? '1 palavra corrigida' : tr.length + ' palavras corrigidas'), h('ul', null, tr.map(x => h('li', null, h('span', null, h('s', null, x.de), ' ', h('b', null, x.para)), bt('Desfazer', () => { salva(m.id, { falas: T.desfaz(m.falas, x.i, x.k) }, 'Voltou como estava.'); desenha(); }, 'lk', { 'aria-label': 'Desfazer a troca de ' + x.de + ' por ' + x.para }))))), on && h('p.cabt.cabl', { 'aria-hidden': 'true' }, h('span', null, 'Original'), h('span', null, 'Português')),
      T.paragrafos(m).map((p, ip, ps) => h('article.fala.' + cor(m, p.quem) + (so ? '.so' : '') + (on ? '.dupla' : ''), { 'data-t': p.t }, !so && h('header', null, h('b', null, p.quem), bt(T.relogio(p.t), () => (G ? st('Dá para ouvir quando a gravação terminar. Assim o som não entra nela.') : SOM.de(m, p.t)), 'tq', { 'aria-label': 'Ouvir a partir de ' + T.relogio(p.t) })), h(on ? 'div' : 'p', null, p.l.map(({ f, i }) => texto(p, f, i))), org && podeOrg(m) && setas(m, ps, ip)))];
  }
  function resumo(m) {
    const s = m.resumo, bl = (t, l, f) => l && l.length > 0 && h('section', null, h('h2', null, t), f);
    const notas = h('section', null, h('h2', null, 'Suas notas'), h('textarea', { id: 'notas', 'aria-label': 'Suas notas', maxlength: 20000, change: e => salva(m.id, { notas: e.target.value }, 'Notas salvas.') }, m.notas || ''), FOTOS.area(m.id));
    if (!s) return [h('p.vazio', null, proc[m.id] && proc[m.id].fase ? 'O resumo aparece aqui em instantes.' : m.falas.length ? (m.estado === 'pronta' ? 'Conversa curta demais para um resumo.' : 'Esta reunião ainda não tem resumo.') : m.estado === 'pronta' ? 'Não ouvi nenhuma fala nesta gravação.'  : FILA.naNoite(m.id) ? 'Está na fila da madrugada. O texto e o resumo chegam sozinhos.' : semNet() ? 'O texto e o resumo aparecem aqui quando a internet voltar. O áudio já dá para ouvir.' : 'A transcrição ainda não terminou. Se você gravou em outro aparelho, abra esta página nele.'), m.falas.length > 0 && conversa(m), notas];
    return [h('p.lead', null, s.resumo),
      bl('Próximos passos', s.acoes, h('ul.ac', null, (s.acoes || []).map((a, i) => h('li' + (a.feito ? '.fez' : ''), null, h('label', null, h('input', { type: 'checkbox', checked: !!a.feito, change: e => { const l = s.acoes.map((x, k) => (k === i ? { ...x, feito: e.target.checked } : x)); salva(m.id, { resumo: { ...s, acoes: l } }); desenha(); } }), h('span', null, a.o, h('small', null, [a.quem || 'Sem responsável', a.ate ? 'até ' + T.dataBR(a.ate) : a.dito || 'sem prazo'].join(', ')))), !a.feito && h('span.leva', null, a.central ? h('small', null, 'Na Central') : bt('Levar para a Central', e => { e.target.disabled = true; EN.naCentral(a.o, a.ate && a.ate >= diaSP(new Date()) ? a.ate : diaSP(new Date())).then(ok => { if (ok) { salva(m.id, { resumo: { ...m.resumo, acoes: m.resumo.acoes.map((x, k) => (k === i ? { ...x, central: 1 } : x)) } }); desenha(); } else e.target.disabled = false; }); }, 'lk', { 'aria-label': 'Levar para a Central: ' + a.o }), a.ate && h('a', { href: T.agenda(a, m), target: '_blank', rel: 'noopener' }, 'Pôr na agenda')))))),
      bl('Decisões', s.decisoes, h('ul', null, (s.decisoes || []).map(x => h('li', null, x)))),
      bl('Ficou em aberto', s.abertas, h('ul', null, (s.abertas || []).map(x => h('li', null, x)))),
      bl('O que foi falado', s.pontos, h('dl', null, (s.pontos || []).map(x => [h('dt', null, x.t), h('dd', null, x.x)]))), notas,
      bl('Termos que apareceram', s.termos, h('dl', null, (s.termos || []).map(x => [h('dt', null, x.t), h('dd', null, x.x)])))];
  }
  function perguntar(m) {
    const f = async e => { e.preventDefault(); const i = $('per'), q = i.value.trim(); if (q.length < 3) return; conversaIA.push({ q, r: '' }); i.value = ''; desenha(); const k = conversaIA[conversaIA.length - 1]; try { k.r = (await pensa('perguntar', m.id, { pergunta: q })).resposta; } catch (x) { k.r = dizErro(x).replace(/ ?O áudio está guardado[^.]*\./, ''); } if (M === m) { desenha(); $('per').focus(); } };
    return [conversaIA.map(c => h('div.pr', null, h('p', null, h('b', null, c.q)), h('p', { role: 'status' }, c.r || 'Lendo a conversa...'))), h('form.per', { submit: f }, h('label', { for: 'per' }, 'Pergunte sobre esta conversa'), h('input', { id: 'per', type: 'text', maxlength: 600, autocomplete: 'off', placeholder: 'O que ficou combinado sobre o prazo?' }), h('button', null, 'Perguntar'))];
  }
  const copia = (t, o) => navigator.clipboard.writeText(t).then(() => st(o), () => st('O navegador não deixou copiar.'));
  const nomeArq = m => diaSP(new Date(m.inicio)) + ' ' + m.titulo.replace(/[\\/:*?"<>|#^[\]]/g, '').slice(0, 80) + '.md';
  // O texto que sai leva também a ata e o procedimento, antes da conversa
  const tudoMd = m => { const d = DOC.papel(m), t = T.markdown(m); return d ? t.replace(/\n## Conversa\n/, x => '\n' + d + x) : t; };
  function baixa(m) { if (window.AppReunioes) { st(window.AppReunioes.salvar(nomeArq(m), tudoMd(m)) ? 'Salvo na pasta Downloads.' : 'Não consegui salvar.'); return; } const a = h('a', { href: URL.createObjectURL(new Blob([tudoMd(m)], { type: 'text/markdown' })), download: nomeArq(m) }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  function reuniao(m) {
    const p = proc[m.id], abas = [['resumo', 'Resumo', resumo], ['documento', 'Documento', x => DOC.aba(x)], ['conversa', 'Conversa', conversa], ['perguntar', 'Perguntar', perguntar], ...(m.falas.length ? [['entrevista', EN.eh(m.id) ? 'Entrevista' : 'Melhorar', x => EN.depois(x, vaiPara)]] : [])];
    return [h('header.mt', null, h('h1', { id: 'tit', tabindex: '-1', contenteditable: 'plaintext-only', spellcheck: 'false', 'aria-label': 'Título, toque para mudar', blur: e => { const t = e.target.textContent.trim().slice(0, 200); if (t && t !== m.titulo) salva(m.id, { titulo: t }, 'Título salvo.'); else e.target.textContent = m.titulo; }, keydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } } }, m.titulo), h('p.g', null, [nomeDia(new Date(m.inicio)) + ' às ' + horaSP(new Date(m.inicio)), minutos(m.duracao_s)].filter(Boolean).join(', ')), escolhePasta(m), DOC.acoes(m, () => { aba = 'documento'; desenha(); })),
      semNet() && h('p.semnet', { role: 'status' }, guardadas.has(m.id) || espera.l().some(x => x.id === m.id) ? 'Sem internet. Você está lendo a cópia guardada neste aparelho.' : 'Sem internet. Esta transcrição não estava guardada neste aparelho, então o texto completo volta quando a internet voltar.'), p && p.fase ? h('p.anda', { role: 'status' }, p.fase + '...') : [...revendo].some(k => k.startsWith(m.id)) && h('p.anda', { role: 'status' }, 'Ouvindo de novo para corrigir palavras. Você já pode usar o texto.'), p && p.erro && h('p.erro', { role: 'alert' }, p.erro + ' ', bt('Tentar de novo', () => { proc[m.id] = null; processa(m.id); }, 'lk')),
      h('div.abas', { role: 'tablist' }, abas.map(([k, n]) => bt(n, () => { aba = k; desenha(); $('ab_' + k).focus(); }, '', { role: 'tab', id: 'ab_' + k, 'aria-selected': String(aba === k), 'aria-controls': 'pan' }))), h('div.pan', { id: 'pan', role: 'tabpanel', 'aria-labelledby': 'ab_' + aba }, aba === 'conversa' && !limpo() && !m.falas.some(f => f.v) && faixa(m), /^(resumo|conversa)$/.test(aba) && consertar(m), abas.find(x => x[0] === aba)[2](m)), VIDEO.linha(m.id), !G && SOM.barra(m),
      h('footer.row', null, bt('Copiar tudo', () => copia(tudoMd(m), 'Copiado. Cole em qualquer IA ou no Obsidian.'), 'q', { id: 'cpT' }), h('details.mais', { open: maisOp || apagar, toggle: e => { maisOp = e.target.open; } }, h('summary', null, 'Mais opções'), h('div.row', null, bt('Baixar para o Obsidian', () => baixa(m), 'q'), m.falas.length > 0 && !(p && p.fase) && bt(m.resumo ? 'Resumir de novo' : 'Resumir', () => resume(m.id, m.titulo, m.nomes).catch(e => fase(m.id, '', dizErro(e))), 'q'),
        m.falas.length > 0 && !EN.eh(m.id) && bt('Avaliar como entrevista', () => EN.marca(m.id, m.titulo, null).then(() => { aba = 'entrevista'; desenha(); }, () => st('Não consegui abrir. Tente de novo.')), 'q'),
        apagar ? [h('span', null, 'Apagar o texto, o áudio e as imagens? Não dá para desfazer.'), bt('Apagar', async () => { try { await apagaUma(m); location.hash = '#/reunioes'; st('Reunião apagada.'); } catch (e) { st('Não apagou. Tente de novo.'); } }, 'per'), bt('Manter', () => { apagar = false; desenha(); }, 'q')] : bt('Apagar', () => { apagar = true; desenha(); }, 'lk'))))];
  }
  let maisOp = false;
  // ---------- Pastas ----------
  // As pastas são os assuntos da Central, três próprias das gravações e as que o dono criar. A IA separa; a escolha dele nunca é trocada
  let prontas = false, separando = false; const tentei = new Set();
  async function assuntos() { let l = null; if (!semNet()) { const { data } = await sb.from('central_docs').select('assuntos:dados->assuntos').eq('id', 'conteudo').maybeSingle(); if (data && Array.isArray(data.assuntos)) { l = data.assuntos.map(x => ({ id: x.id, n: x.n, cor: x.cor })); C.poe('assuntos', l); } } daCentral = l || await C.le('assuntos') || []; }
  const pastas = () => PA.monta(daCentral, minhas), daPasta = m => PA.acha(pastas(), m.assunto);
  async function separa() {
    if (!prontas || separando || semNet() || !L) return; separando = true;
    try {
      const l = L.filter(m => m.estado === 'pronta' && !daPasta(m) && !m.assunto_meu && !tentei.has(m.id) && !(proc[m.id] && proc[m.id].fase)).slice(0, 40), itens = []; if (!l.length) return;
      for (const m of l) {
        tentei.add(m.id); if (m.resumo) { itens.push({ m, x: [m.resumo.resumo, ...(m.resumo.pontos || []).map(p => p.t)].join(' ') }); continue; }
        const d = certo(await sb.from('reunioes').select('falas,notas').eq('id', m.id).maybeSingle()); if (!d) continue; const x = (d.notas + ' ' + d.falas.map(f => f.x).join(' ')).trim(); if (x) itens.push({ m, x: x.slice(0, 700) }); else await muda(m.id, { assunto: PA.MUDA.id });
      }
      if (itens.length) { const { r } = await api('separar', undefined, { pastas: pastas().map(({ id, n, d }) => ({ id, n, d })), itens: itens.map(i => ({ t: i.m.titulo, x: i.x })), exemplos: L.filter(m => m.assunto_meu && daPasta(m)).slice(0, 20).map(m => ({ t: m.titulo, p: m.assunto })) }); for (const [i, p] of Object.entries(r)) { const m = itens[i] && itens[i].m; if (m && !m.assunto_meu) await muda(m.id, { assunto: p }); } }
    } catch (e) { /* fica em "Sem pasta" e tenta de novo na próxima vez que abrir */ }
    finally { separando = false; EN.poeEmDia(L || [], async id => certo(await sb.from('reunioes').select('*').eq('id', id).single())).catch(() => {}); aprendeTermos().catch(() => {}); if (!naTela() && !digitando() && /^(#\/?(reunioes|r\/.*)?)?$/.test(location.hash)) desenha(); }
  }
  const marca = m => { const p = daPasta(m); return p && h('span.pst', { style: '--p:' + p.cor }, p.n); };
  function filtros(l) {
    const c = PA.conta(pastas(), l), b = (id, n, q, cor) => bt([cor && h('i', { style: '--p:' + cor, 'aria-hidden': 'true' }), n, h('small', null, String(q))], () => { pasta = pasta === id ? '' : id; desenha(); const x = $('pf_' + (id || 'todas')); if (x) x.focus({ preventScroll: true }); }, 'pf', { id: 'pf_' + (id || 'todas'), 'aria-pressed': String(pasta === id) });
    return h('div.pastas', { role: 'group', 'aria-label': 'Pastas' }, b('', 'Todas', l.filter(comFala).length), c.l.map(x => b(x.id, x.n, x.q, x.cor)), c.falta > 0 && b('-', separando ? 'Separando' : 'Sem pasta', c.falta));
  }
  const naPasta = l => (!pasta ? (achados ? l : l.filter(comFala)) : l.filter(m => { const p = daPasta(m); return pasta === '-' ? !p : p && p.id === pasta; }));
  // Trocar a pasta na própria reunião. "Nova pasta" abre um campo no mesmo lugar
  let criando = '';
  function escolhePasta(m) {
    const p = daPasta(m), poe = id => { salva(m.id, { assunto: id, assunto_meu: true }, 'Pasta trocada.'); criando = ''; desenha(); };
    if (criando === m.id) return h('form.npasta', { submit: async e => { e.preventDefault(); const n = $('nP').value.trim().slice(0, 40); if (!n) return; const ja = pastas().find(x => T.simples(x.n) === T.simples(n)); if (ja) return poe(ja.id); const nv = { id: PA.idDe(n, pastas()), n, cor: ['#1f5fb5', '#0b706b', '#a3264f', '#8a4b2a', '#5f6b00', '#5a46b8'][minhas.length % 6] }; try { await salvaCfg(v => ({ ...v, pastas: (v.pastas || []).concat(nv) })); poe(nv.id); } catch (x) { st(x.message === 'rede' ? 'Criar pasta precisa de internet.' : 'Não criou. Tente de novo.', true); } } },
      h('label', { for: 'nP' }, 'Nome da pasta'), h('input', { id: 'nP', type: 'text', maxlength: 40, autocomplete: 'off' }), h('button', null, 'Criar'), bt('Cancelar', () => { criando = ''; desenha(); }, 'q'));
    return h('label.epasta', { style: '--p:' + (p ? p.cor : '#8794aa') }, h('i', { 'aria-hidden': 'true' }), 'Pasta', h('select', { id: 'sP', change: e => { const v = e.target.value; if (v === '+') { criando = m.id; desenha(); $('nP').focus(); } else if (v) poe(v); } },
      !p && h('option', { value: '' }, 'Sem pasta'), pastas().concat(p === PA.MUDA ? PA.MUDA : []).map(x => h('option', { value: x.id, ...(p && p.id === x.id ? { selected: true } : {}) }, x.n)), h('option', { value: '+' }, 'Nova pasta...')));
  }
  // Tirar uma pasta criada não apaga gravação: a IA separa de novo
  // Ajustes: cada assunto fechado em uma linha, com o estado à vista
  const abertos = new Set(), cx = (id, t, est, ...c) => h('details.dob.aj', { id: 'aj_' + id, open: abertos.has(id), toggle: e => { if (e.target.isConnected) abertos[e.target.open ? 'add' : 'delete'](id); } }, h('summary', null, h('h2', null, t), est && h('small', null, est)), h('div.den', null, ...c));
  const suasPastas = () => minhas.length > 0 && cx('pastas', 'Suas pastas', String(minhas.length), h('p.g', null, 'Tirar a pasta não apaga nenhuma gravação. Elas são separadas de novo.'), h('ul.pts', null, minhas.map(x => h('li', null, x.n + ' ', bt('Tirar', async () => { try { await salvaCfg(v => ({ ...v, pastas: (v.pastas || []).filter(y => y.id !== x.id) })); if (!L) await lista(); for (const m of (L || []).filter(y => y.assunto === x.id)) { await muda(m.id, { assunto: null, assunto_meu: false }); tentei.delete(m.id); } st('Pasta tirada.'); desenha(); separa(); } catch (e) { st('Não tirou. Confira a internet e tente de novo.', true); } }, 'lk', { 'aria-label': 'Tirar a pasta ' + x.n })))));

  // ---------- Correção feita pelo dono ----------
  // Lê a versão do banco antes de gravar: outro aparelho pode ter ensinado outra palavra
  async function salvaCfg(f) {
    if (semNet()) throw new Error('rede'); const d = certo(await sb.from('central_docs').select('dados').eq('id', 'reunioes_cfg').maybeSingle()), v = f({ vocab, pares, ...(d && d.dados) });
    certo(await sb.from('central_docs').upsert({ user_id: uid, id: 'reunioes_cfg', dados: v, atualizado_em: new Date().toISOString() }, { onConflict: 'user_id,id' })); poeCfg(v);
  }
  // Aprende os termos das gravações sem pedir nada. O que ele tirar da lista não volta
  let aprendendo = false;
  async function aprendeTermos() {
    if (aprendendo || !prontas || G || semNet() || !L) return; const c = { vocab, pares, aprendidos, nao }; if (!L.some(m => m.resumo && (m.resumo.termos || []).length)) return; aprendendo = true;
    try { const n = T.aprende(L, c, await EN.conhece()); if (n.length) { await salvaCfg(d => ({ ...d, aprendidos: (d.aprendidos || []).concat(n.filter(x => !(d.aprendidos || []).includes(x) && !(d.nao || []).includes(x))).slice(-100) })); if (location.hash === '#/ligar' && !digitando()) desenha(); } } finally { aprendendo = false; }
  }
  const poeCfg = d => { aprendidos = Array.isArray(d.aprendidos) ? d.aprendidos : []; nao = Array.isArray(d.nao) ? d.nao : []; C.poe('aprendidos', aprendidos); if (Array.isArray(d.vocab)) { vocab = d.vocab; C.poe('vocab', vocab); } pares = Array.isArray(d.pares) ? d.pares : []; C.poe('pares', pares); minhas = Array.isArray(d.pastas) ? d.pastas : []; C.poe('pastas', minhas); };
  async function corrigePalavra(m, de, para, sempre) {
    de = de.trim().replace(/\s+/g, ' '); para = para.trim().replace(/\s+/g, ' '); const certa = vocab.find(x => T.simples(x) === T.simples(para)); if (certa) para = certa; if (!de || !para || de === para) throw new Error('igual');
    if (sempre) await salvaCfg(d => ({ ...d, pares: T.poePar(d.pares, de, para), vocab: [para].concat((d.vocab || []).filter(x => T.simples(x) !== T.simples(para) && T.simples(x) !== T.simples(de))).slice(0, 300) }));
    let n = 0; await mudaFalas(m.id, l => { const r = T.corrige(l, [[de, para]]); n = r.n; return n ? r.falas : null; });
    const p = [[de, para]], v = {}, ti = T.trocaTexto(m.titulo, p), re = T.corrigeResumo(m.resumo, p); if (ti !== m.titulo) v.titulo = ti; if (JSON.stringify(re) !== JSON.stringify(m.resumo)) v.resumo = re; if (Object.keys(v).length) await muda(m.id, v);
    return { n, para, resumo: !!v.resumo };
  }
  async function conserta(m, de, para, sempre) {
    const r = await corrigePalavra(m, de, para, sempre); corr = null; if (M === m) desenha(); st((r.n ? 'Troquei por ' + r.para + (r.n > 1 ? ' em ' + r.n + ' lugares' : '') : r.resumo ? 'Troquei no resumo' : 'Não achei essa palavra na conversa') + (sempre ? '. Vou acertar nas próximas.' : '.'));
    // O resumo foi escrito com a palavra errada: refaz com a certa. Se já há passo marcado, só troca a palavra, para não perder a marca
    if (r.n && m.resumo && !(m.resumo.acoes || []).some(a => a.feito || a.central)) await resume(m.id, m.titulo, m.nomes).catch(() => { proc[m.id] = null; if (M === m) desenha(); st('A palavra foi trocada. O resumo não se refez agora; toque em Resumir de novo mais tarde.', true); });
    if (r.n) EN.refaz(m).catch(() => {});
  }
  const dizCorr = e => (e.message === 'igual' ? 'Preencha as duas palavras, diferentes uma da outra.' : e.message === 'rede' ? 'Sem internet. Tente quando ela voltar.' : 'Não salvou. Tente de novo.');
  function consertar(m) {
    if (!m.falas.length || m.falas.some(f => f.v) || (proc[m.id] && proc[m.id].fase)) return null;
    if (!corr) return h('p.cor0', null, bt('Corrigir uma palavra', () => { corr = { de: '', para: '', sempre: true, erro: '' }; desenha(); $('coD').focus(); }, 'lk', { id: 'coA' }));
    const su = T.suspeitas(m, vocab), muda1 = k => e => { corr[k] = e.target.value; };
    return h('form.corr', { 'aria-label': 'Corrigir uma palavra', submit: async e => { e.preventDefault(); const x = corr, b = $('coV'); if (!x || b.disabled) return; b.disabled = true; try { await conserta(m, x.de, x.para, x.sempre && T.podeSempre(x.de)); } catch (er) { x.erro = dizCorr(er); if (M === m && corr === x) desenha(); } } },
      su.length > 0 && h('div.largo.sus', null, h('span', null, 'Toque na que está errada:'), su.map(x => bt(x, () => { corr.de = x; corr.erro = ''; desenha(); $('coP').focus(); }, 'q', { 'aria-pressed': String(corr.de === x) }))),
      h('label', null, 'Ele escreveu', h('input', { id: 'coD', type: 'text', maxlength: 60, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: corr.de, input: muda1('de') })),
      h('label', null, 'O certo é', h('input', { id: 'coP', type: 'text', maxlength: 60, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', list: 'coL', value: corr.para, input: muda1('para') })), h('datalist', { id: 'coL' }, vocab.map(x => h('option', { value: x }))),
      h('label.largo.conf', null, h('input', { type: 'checkbox', checked: corr.sempre, change: e => { corr.sempre = e.target.checked; } }), 'Trocar sempre, também nas próximas gravações'),
      corr.erro && h('p.erro.largo', { role: 'alert' }, corr.erro), h('div.row.largo', null, h('button', { id: 'coV' }, 'Corrigir'), bt('Cancelar', () => { corr = null; desenha(); $('coA').focus(); }, 'q')));
  }
  // Corrigiu direto no texto: a troca pode valer para o resto. Fica no rodapé, para não mexer na tela onde ele está tocando
  function oferece(m, [de, para]) {
    tiraAviso(); const vai = async e => { e.target.disabled = true; try { await conserta(m, de, para, true); tiraAviso(); } catch (er) { tiraAviso(); st(dizCorr(er), true); } };
    document.body.append(h('div.segurou', { id: 'volta', role: 'alertdialog', 'aria-label': 'Trocar sempre' }, h('p', null, 'Correção salva. Trocar sempre "' + de + '" por "' + para + '"?'), h('div.row', null, bt('Trocar sempre', vai, 'rec', { id: 'coS' }), bt('Só aqui', tiraAviso, 'q')))); some = setTimeout(tiraAviso, 15000);
  }
  const trocas = () => pares.length > 0 && cx('trocas', 'Palavras que ele troca sozinho', String(pares.length), h('p.g', null, 'Você ensinou estas trocas. Tire a que estiver atrapalhando.'), h('ul.chs.ens', null, pares.map(([de, para]) => h('li', null, h('span', null, h('s', null, de), ' ', h('b', null, para)), bt('Tirar', () => salvaCfg(d => ({ ...d, pares: (d.pares || []).filter(p => p[0] !== de) })).then(() => { desenha(); st('Troca tirada.'); }, e => st(dizCorr(e))), 'q', { 'aria-label': 'Tirar a troca de ' + de + ' por ' + para })))));
  const nomes = () => cx('nomes', 'Nomes e siglas que ele deve acertar', String(vocab.length), h('p.g', null, 'Um por linha. Colegas, empresas, produtos e siglas do seu trabalho. É o que mais melhora a transcrição.'), h('textarea', { 'aria-label': 'Nomes e siglas', id: 'voc', change: async e => { const v = [...new Set(e.target.value.split('\n').map(x => x.trim().slice(0, 60)).filter(Boolean))].slice(0, 300); vocab = v; await salvaCfg(d => ({ ...d, vocab: v })).then(() => st('Lista salva.'), x => st(dizCorr(x))); } }, vocab.join('\n')),
    aprendidos.length > 0 && [h('h3', null, 'Aprendidos sozinho'), h('p.g', null, 'Vieram das suas gravações e foram confirmados em outra gravação ou nas suas notas.'), h('ul.chs.ens', null, aprendidos.map(x => h('li', null, h('span', null, h('b', null, x)), bt('Tirar', () => salvaCfg(d => ({ ...d, aprendidos: (d.aprendidos || []).filter(y => y !== x), nao: (d.nao || []).concat(x).slice(-200) })).then(() => { desenha(); st('Termo tirado. Ele não volta.'); }, e => st(dizCorr(e))), 'q', { 'aria-label': 'Tirar o termo ' + x }))))]);
  let temNova = false, versao = '', olhou = Date.now();
  async function procuraNova(ja) {
    if (!('serviceWorker' in navigator) || G || (ja !== true && Date.now() - olhou < 18e5) || semNet()) return false; olhou = Date.now();
    try { const r = await navigator.serviceWorker.getRegistration('/reunioes/'); if (!r) return false; await r.update(); for (let i = 0; i < 40 && (r.installing || r.waiting) && !temNova; i++) await sono(250); return true; } catch (e) { return false; }
  }
  const dizVersao = async () => { try { versao = ((await caches.keys()).find(k => k.startsWith('reunioes-')) || '').slice(9, 16); } catch (e) { versao = ''; } };
  function conectar() {
    const url = location.origin + '/api/mcp', campo = (t, v) => h('div.copia', null, h('span', null, t), h('code', null, v), bt('Copiar', () => copia(v, 'Copiado.'), 'q'));
    const gera = async e => { e.preventDefault(); const b = crypto.getRandomValues(new Uint8Array(32)), k = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), hs = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)))].map(x => x.toString(16).padStart(2, '0')).join(''); const { error } = await sb.from('reuniao_chaves').insert({ nome: $('chN').value.trim().slice(0, 60) || 'Claude', hash: hs }); if (error) return st('Não criou a chave. Tente de novo.'); nova = k; await leChaves(); desenha(); };
    const naMao = /Android/.test(navigator.userAgent); return [h('h1', { id: 'tit', tabindex: '-1' }, 'Ajustes'), naMao && secaoApp(), nomes(), trocas(), suasPastas(), secaoUso(), secaoEsp(), secaoDoc(), secaoImg(), podeVideo() && secaoVideo(), secaoLC(), !naMao && secaoApp(), cx('ia', 'Ligar às suas IAs', (chaves || []).length ? chaves.length + (chaves.length === 1 ? ' chave' : ' chaves') : 'Nenhuma chave', h('p.g', null, 'Com a chave, o Claude lê e busca nas suas reuniões de qualquer aparelho. Ele não apaga nem muda nada.'),
      nova ? h('section.nova', null, h('h2', null, 'Copie agora: a chave não aparece de novo'), campo('Endereço', url), campo('Chave', nova), h('h3', null, 'No Claude'), h('ol', null, ['Abra Configurações, Conectores, e toque em adicionar conector personalizado.', 'Cole o endereço.', 'Em Sign-in method, escolha API key, com Authorization: Bearer, e cole a chave.', 'Pergunte: o que ficou combinado na minha última reunião?'].map(x => h('li', null, x))), bt('Já copiei', () => { nova = null; desenha(); }, 'q')) :
        h('form.fch', { submit: gera }, h('label', { for: 'chN' }, 'Para qual IA'), h('input', { id: 'chN', type: 'text', maxlength: 60, value: 'Claude' }), h('p.g', null, 'O texto das reuniões vai para essa IA quando ela consultar.'), h('button', null, 'Criar chave')),
      h('h3', null, 'Chaves ativas'), !(chaves || []).length ? h('p.g', null, 'Nenhuma ainda.') : h('ul.chs', null, chaves.map(c => h('li', null, h('span', null, h('b', null, c.nome), h('small', null, (c.usada_em ? 'Usada em ' + fSP({ day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(c.usada_em)) : 'Nunca usada'))), bt('Cortar acesso', async () => { await sb.from('reuniao_chaves').delete().eq('id', c.id); await leChaves(); desenha(); st('Acesso cortado.'); }, 'q'))))),
      cx('nova', 'Atualizações', versao && 'Versão ' + versao, h('p.g', null, 'O app se atualiza sozinho e nunca durante uma gravação. O que você gravou fica guardado.'), h('p', null, bt('Procurar versão nova', async e => { const b = e.target; b.disabled = true; const r = await procuraNova(true); b.disabled = false; st(temNova ? 'Tem versão nova. Toque em Atualizar.' : r ? 'Você já está na versão mais nova.' : 'Não consegui verificar. Confira a internet.'); }, 'q')), h('p.g', { id: 'ver' }, versao && 'Versão ' + versao))];
  }
  // ---------- Transcrição sem internet ----------
  // O motor desce uma vez, sozinho, fora do pacote de dados. No meio de uma gravação ele espera, para não disputar a rede
  let erroLC = '';
  const dizLC = () => { const n = $('lc'), p = LC.baixando(); if (n) n.textContent = LC.tem() ? 'Pronta neste aparelho. Entra sozinha quando a internet cai ou fica ruim.' : !LC.cabe() ? 'Este navegador não consegue. Use o Chrome, o Edge ou o Safari atualizado.' : p !== null ? 'Baixando: ' + Math.round(p * 100) + '%. Deixe o app aberto.' : erroLC || 'Falta baixar uma vez: ' + LC.MB + ' MB. Depois funciona sem internet.'; const b = $('lcB'); if (b) b.hidden = LC.tem() || !LC.cabe() || p !== null; };
  async function baixaLC() {
    if (G || LC.tem() || !LC.cabe()) return; erroLC = ''; const q = LC.baixa(dizLC); dizLC();
    try { await q; } catch (e) { erroLC = e.name === 'AbortError' ? '' : e.message === 'arquivo' ? 'O arquivo chegou com defeito. Tente de novo.' : e.name === 'QuotaExceededError' || e.message === 'disco' ? 'Falta espaço neste aparelho: são ' + LC.MB + ' MB.' : 'A internet caiu no meio. Ele continua quando ela voltar.'; }
    dizLC(); if (LC.tem() && !G && !M && !digitando() && /^(#\/?)?$/.test(location.hash)) desenha();
  }
  const talvezBaixe = async () => { if (await LC.ve() || G || semNet() || LC.redePaga()) return; baixaLC(); };
  const secaoDoc = () => { const on = localStorage.getItem('reunioes_autodoc') === 'sim'; return cx('doc', 'Documento automático (opcional)', on ? 'Ligado' : 'Desligado', h('p', null, 'Você não precisa disto para ter o PDF. Abra a gravação e toque em Criar ata ou Criar procedimento, embaixo do título.'), h('p.g', null, 'Ligado, o documento sai sem você tocar em nada, logo depois do resumo. Vale para gravações com mais de 5 minutos e usa mais do limite grátis do dia.'), h('p', null, bt(on ? 'Desligar' : 'Ligar', () => { localStorage.setItem('reunioes_autodoc', on ? 'nao' : 'sim'); desenha(); }, 'q'))); };
  // Uso das IAs grátis: quanto foi, quanto resta e quando renova. Só abre com internet, porque o número muda o tempo todo
  let gasto = null, leuGasto = 0, vendoGasto = false, erroGasto = false;
  const medeUso = ja => { if (vendoGasto || semNet() || (!ja && Date.now() - leuGasto < 60000)) return; vendoGasto = true; leuGasto = Date.now(); api('uso').then(d => { gasto = d; erroGasto = false; }, () => { erroGasto = true; }).finally(() => { vendoGasto = false; if (location.hash === '#/ligar' && !G && !digitando()) desenha(); }); };
  const secaoUso = () => {
    medeUso(); const n = x => new Intl.NumberFormat('pt-BR').format(x), hora = t => { const d = new Date(t), o = { timeZone: 'America/Sao_Paulo' }, h = new Intl.DateTimeFormat('pt-BR', { ...o, hour: '2-digit', minute: '2-digit' }).format(d).replace(':', 'h').replace(/h00$/, 'h').replace(/^0/, ''), dia = x => new Intl.DateTimeFormat('en-CA', o).format(x); return (dia(d) === dia(new Date()) ? 'hoje' : 'amanhã') + ' às ' + h; };
    const M = gasto && MEL.medidor(gasto, Date.now()), txt = i => (i.limite ? (i.acabou ? 'acabou' : n(i.usado) + ' de ' + n(i.limite) + (i.mes ? ' no mês' : '')) : n(i.usado) + (i.usado === 1 ? ' pedido hoje' : ' pedidos hoje'));
    return cx('uso', 'Uso das IAs grátis', M ? 'Hoje ' + M.pior + '%' : '', !M && h('p.g', { role: 'status' }, semNet() ? 'Precisa de internet para ver.' : erroGasto ? 'Não consegui ler agora. Toque em Atualizar.' : 'Lendo o uso de hoje...'),
      M && M.grupos.map(g => h('div.medida', null, h('p', null, h('b', null, g.t), g.limite > 0 && h('span', null, g.pc + '%')), g.limite > 0 && h('progress', { max: 100, value: g.pc, 'aria-label': g.t + ', usado hoje' }),
        g.limite > 0 && h('p.g', null, g.acabou ? 'Acabou por hoje. As reservas assumem.' : n(g.usado) + ' de ' + n(g.limite) + ' pedidos hoje. Restam ' + n(g.resta) + (g.id === 'trans' ? ', perto de ' + n(Math.floor(g.resta * 13 / 60)) + ' horas de gravação.' : '.'), g.id !== 'reserva' && ' Renova ' + hora(g.renova) + '.'),
        g.itens.length > 1 && h('ul.servicos', null, g.itens.map(i => h('li', { class: i.acabou ? 'fim' : null }, h('span', null, i.nome), h('span', null, txt(i))))))),
      M && h('p', null, h('b', null, 'Texto ao vivo: '), 'sem limite por dia no Google. ' + (M.vivo ? n(M.vivo) + (M.vivo === 1 ? ' conexão hoje.' : ' conexões hoje.') : 'Ainda não usado hoje.')),
      M && h('p.g', null, 'Tudo aqui é grátis: quando um limite acaba, o app passa para o próximo e nada é cobrado. O Google não informa o saldo, então a conta dele é só do que passou por este app desde 30/12/2026.'), h('p', null, bt('Atualizar', () => { medeUso(true); }, 'q')));
  };
  const secaoEsp = () => {
    mede(); const E = MEL.espaco({ l: (L || []).filter(m => comFala(m) && !m.juntou), audio: bytes || 0, teto: window.ReunioesSom.TETO, dias: window.ReunioesSom.DIAS, agora: Date.now() }), n = (x, c) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: c || 0 }).format(x), pc = Math.round(E.usado * 100);
    return cx('esp', 'Espaço grátis', bytes === null ? '' : 'Áudio ' + pc + '%', h('p', null, h('b', null, n(E.n) + (E.n === 1 ? ' gravação, ' : ' gravações, ') + n(E.horas, 1) + ' horas. ')), bytes !== null && h('p', null, h('progress', { max: 100, value: pc, 'aria-label': 'Áudio usado' }), h('small', null, n(bytes / 1e6) + ' MB de ' + n(window.ReunioesSom.TETO / 1e6) + ' MB de áudio na nuvem.')),
      h('p', null, 'Texto, resumos e documentos: cabem milhares de horas. Eles nunca se apagam sozinhos.'), h('p', null, 'Áudio para ouvir: fica ' + window.ReunioesSom.DIAS + ' dias. Cabem perto de ' + n(E.cabemHoras) + ' horas ao mesmo tempo, ou ' + n(E.cabePorDia, 1) + ' horas de gravação todo dia.' + (E.porDia > E.cabePorDia ? ' No seu ritmo, o áudio mais antigo sai antes dos ' + window.ReunioesSom.DIAS + ' dias. O texto fica.' : '')), h('p.g', null, 'Se passar disso, sai primeiro o áudio mais antigo da nuvem. A cópia do aparelho que gravou continua até vencer.'));
  };
  const secaoImg = () => { const on = localStorage.getItem('reunioes_leimg') !== 'nao'; return cx('img', 'A IA lê os prints', on ? 'Ligado' : 'Desligado', h('p.g', null, 'Com isto ligado, o que está no print entra no resumo e nas respostas. A imagem vai para serviços gratuitos, que podem usá-la para melhorar os produtos deles. Desligue antes de pôr print com dado sigiloso.'), h('p', null, bt(on ? 'Desligar neste aparelho' : 'Ligar', () => { localStorage.setItem('reunioes_leimg', on ? 'nao' : 'sim'); abertos.add('img'); desenha(); if (!on) FOTOS.leitura(); }, 'q'))); };
  const secaoVideo = () => cx('vd', 'Vídeo da tela', VIDEO.tem() ? 'Pasta ' + VIDEO.PASTA : 'Vai para Downloads', h('p.g', null, VIDEO.tem() ? 'Cada vídeo é salvo com o dia, a hora e o assunto no nome.' : 'Escolha uma vez em cada computador: em Downloads, crie a pasta ' + VIDEO.PASTA + ' e selecione.'), h('p', null, VIDEO.botaoPasta()), h('p.g', null, 'O vídeo não vai para a nuvem nem para a IA. Apagar a reunião aqui não apaga o arquivo da pasta.'));
  const secaoLC = () => { setTimeout(dizLC); return cx('lc', 'Transcrição sem internet', LC.tem() ? 'Pronta' : '', h('p.g', { id: 'lc', role: 'status' }), h('p', null, bt('Baixar agora', baixaLC, 'q', { id: 'lcB', hidden: true })), h('p.g', null, 'Português, inglês e espanhol, inclusive misturados. Erra mais do que a versão com internet, que refaz o texto depois.')); };
  // O app Android é este mesmo site dentro de um app. Dentro dele aparece a versão instalada
  const APP = '1.5.0';
  const versaoApp = () => { const a = window.AppReunioes, [v, p] = (a.versao ? a.versao() : '').split('|'); if (v !== APP) abertos.add('app'); return cx('app', 'App neste celular', v ? 'Instalada: ' + v : 'Versão antiga', h('p.g', null, v ? (v === APP ? 'Você já tem a versão mais nova, a ' + v + '.' : 'Este celular ainda está com a versão ' + v + '. A nova é a ' + APP + '. Se você já baixou, abra em Downloads o arquivo Reunioes-' + APP + '.apk.') + (p ? ' Aberto por: ' + p + '.' : '') : 'Versão antiga instalada. Para o botão Power gravar direto, abra esta mesma página no Chrome, em Ajustes, e baixe a versão ' + APP + '.'), v && v !== APP && h('p', null, h('a.baixa', { href: 'https://alexandrewang.vercel.app/reunioes/Reunioes.apk' }, 'Baixar a versão ' + APP))); };
  const secaoApp = () => window.AppReunioes ? versaoApp() : cx('app', 'App para Android', 'Para baixar: ' + APP,
    h('p.g', null, /Android/.test(navigator.userAgent) ? 'Grava com a tela apagada, tem widget, botão no painel de cima e o ícone "Gravar reunião", que já abre gravando e serve para o botão Power.' : 'Abra esta tela no celular Android para baixar e instalar.'),
    h('p', null, h('a.baixa', { href: '/reunioes/Reunioes.apk', download: 'Reunioes-' + APP + '.apk' }, 'Baixar o app')),
    h('p.g', null, 'O arquivo é o Reunioes-' + APP + '.apk, com menos de 1 MB. Instala por cima da anterior, sem perder nada. Depois de baixar, abra o arquivo e autorize a instalação. As novidades do site chegam sozinhas.'));
  const leChaves = async () => { const { data } = await sb.from('reuniao_chaves').select('id,nome,criada_em,usada_em').order('criada_em'); chaves = data || []; };

  // ---------- Navegação ----------
  // Quatro lugares, sempre no mesmo ponto da tela. Some só no treino, para um toque errado não tirar você de lá
  const faixaG = () => G && G.g && h('div.gravandoja', null, h('span.bola', { 'aria-hidden': 'true' }), h('p', null, h('span', { id: 'gE2' }, 'Gravando'), ' ', h('time', { id: 'gH2' }, T.relogio(G.g.tempo()))), h('a.rec', { href: '#/' }, 'Voltar ao vivo'));
  const semTreino = () => h('section', null, h('h1', { id: 'tit', tabindex: '-1' }, 'O treino usa o microfone'), h('p', null, 'Ele está ocupado com a sua gravação. Encerre a gravação para treinar em voz alta.'));
  const menu = k => h('nav.menu', { 'aria-label': 'Partes do app' }, [['#/', G && G.g ? 'Ao vivo' : 'Gravar', /^(#\/?)?$/], ['#/reunioes', 'Reuniões', /^#\/r(eunioes$|\/)/], ['#/preparo', 'Treinar', /^#\/preparo/], ['#/ligar', 'Ajustes', /^#\/ligar/]].map(([u, t, r]) => h('a', { href: u, ...(r.test(k) ? { 'aria-current': 'page' } : {}) }, t)));
  const avisoNova = () => temNova && h('p.semnet.nv', { role: 'status' }, 'Tem versão nova do app. ', bt('Atualizar', () => location.reload(), 'lk'));
  function desenha() {
    noVivo = naTela();
    if (noVivo) { if (!(G.no && G.no.isConnected)) { app.replaceChildren(menu('#/'), G.no || (G.no = gravando())); pinta(); comRede(); if (G.dica) EN.pinta(); onda(); scrollTo(0, 0); } return; }
    // Quem está digitando não perde o texto: sair do campo salva, e o foco volta para o mesmo lugar
    const el = document.activeElement, f = el && el.id, sel = el && f && /^(notas|per)$/.test(f) ? [el.value, el.selectionStart] : null, y = scrollY; if (el && app.contains(el) && (f === 'notas' || el.isContentEditable)) el.blur();
    const k = location.hash; app.replaceChildren(...[avisoNova(), (G || !/^#\/treino/.test(k)) && menu(k), faixaG(), G && G.g && /^#\/treino/.test(k) ? semTreino() : k === '#/reunioes' ? todas() : k === '#/ligar' ? conectar() : /^#\/(preparo|treino)/.test(k) ? EN.tela(k) : k.startsWith('#/r/') ? (M ? reuniao(M) : h('p.vazio', null, 'Abrindo a reunião...')) : inicio()].flat(9).filter(Boolean)); const ab = document.querySelector('.abas [aria-selected=true]'); if (ab) ab.parentNode.scrollLeft = ab.offsetLeft - ab.parentNode.offsetLeft - 50; scrollTo(0, y); if (f && $(f) && f !== 'tit') { $(f).focus({ preventScroll: true }); if (sel) { $(f).value = sel[0]; $(f).setSelectionRange(sel[1], sel[1]); } }
  }
  async function rota() {
    if (G && (!G.g || location.hash === '#/r/' + G.id)) { if (location.hash !== '#/') history.replaceState(null, '', '#/'); if (!G.g) return; }
    const m = /^#\/r\/([0-9a-f-]{36})$/.exec(location.hash); if (!m || m[1] !== (M && M.id)) SOM.fecha(); M = null; VAR.sai(); org = false; feitos = []; aba = 'resumo'; renomeia = ''; apagar = false; maisOp = false; corr = null; conversaIA = []; form.erro = ''; EN.limpa(location.hash); if (location.hash !== '#/ligar') nova = null;
    desenha(); scrollTo(0, 0);
    if (m) { let data = null, error = null; if (!semNet()) ({ data, error } = await sb.from('reunioes').select('*').eq('id', m[1]).maybeSingle()); if (data) C.poe('r:' + data.id, data); else if (error || semNet() || espera.l().some(x => x.id === m[1])) { data = await local(m[1]); if (data) st('Sem internet. Esta é a cópia deste aparelho.'); error = true; } if (location.hash !== m[0]) return; if (!data) { st(error ? 'Não consegui abrir. Confira a internet.' : 'Essa reunião não existe mais.'); location.hash = '#/'; return; } M = data; }
    else if (location.hash === '#/ligar') await Promise.allSettled([leChaves(), dizVersao()]); else if (/^#\/(preparo|treino)/.test(location.hash)) await EN.carrega().catch(() => st('Sem conexão. Os cartões não abriram.', true)); else if (!naTela()) await lista().catch(() => {});
    desenha(); const t = $('tit'); if (t && !t.isContentEditable) t.focus({ preventScroll: true });
  }

  // Áudio mandado para o app pelo botão Compartilhar do Android
  async function recebe() {
    const ap = window.AppReunioes; if (!ap || G || form.lendo) return;
    // Desde a 1.5.0 o app entrega a lista inteira, com nome e data de cada arquivo
    if (ap.recebidos) { let l = []; try { l = JSON.parse(ap.recebidos()); } catch (e) { /* nada chegou */ } if (l.length) await traz(l.map(x => ({ name: x.nome, lastModified: x.mod, le: async () => { const r = await fetch('/reunioes/_recebido?i=' + x.i); if (!r.ok) throw new Error('arquivo'); return r.blob(); } }))); return; }
    const n = ap.recebido(); if (!n) return;
    try { const r = await fetch('/reunioes/_recebido'); if (r.ok) await traz([new File([await r.blob()], n, { lastModified: Date.now() })]); } catch (e) { st('Não consegui abrir o áudio compartilhado.', true); }
  }
  window.reunioesRecebe = () => { if (uid) recebe(); };
  // Atalho, widget ou botão rápido do app Android. O pedido vem do próprio app, nunca de um endereço, e gravando nada muda
  async function pede() {
    const p = window.AppReunioes && window.AppReunioes.pede ? window.AppReunioes.pede() : ''; if (!p || G || form.lendo || form.abrindo) return;
    if (p === 'treinar') location.hash = '#/treino/geral'; else if (p === 'preparar') location.hash = '#/preparo'; else if (p === 'gravar') { form.sistema = false; if (!/^(#\/?)?$/.test(location.hash)) { location.hash = '#/'; await new Promise(ok => setTimeout(ok, 60)); } comeca(); }
  }
  window.reunioesPede = () => { if (uid && !$('app').hidden) pede(); };

  // ---------- Entrada ----------
  const tela = k => { ['boot', 'login', 'mfa', 'app'].forEach(x => { $(x).hidden = x !== k; }); };
  async function abre(s) {
    uid = s.user.id;
    try { const { data: n } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (n && n.nextLevel === 'aal2' && n.currentLevel !== 'aal2') { tela('mfa'); $('cod').focus(); return; } } catch (e) { /* sem internet: segue */ }
    if (!semNet()) { const { data: d } = await Promise.race([sb.rpc('is_admin'), sono(6000).then(() => ({}))]); if (d === false) { C.limpa(); tela('login'); $('loginErr').textContent = 'Esta conta não tem acesso a esta página.'; return; } }
    const du = await C.le('uid'); if (du && du !== uid) await C.limpa(); C.poe('uid', uid); await achaParada().catch(() => {});
    tela('app'); contaGuardadas().catch(() => {}); rota(); pede(); DOC.limpaPdf(false).catch(() => {}); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    await Promise.race([Promise.allSettled([api('estado').then(j => { ligado = j; }), agendaDoDia(), EN.carrega().catch(() => {}), assuntos(), (semNet() ? Promise.all([C.le('vocab'), C.le('pares'), C.le('pastas'), C.le('aprendidos')]).then(([v, q, k, ap]) => { if (ap) aprendidos = ap; if (v) vocab = v; if (q) pares = q; if (k) minhas = k; }) : sb.from('central_docs').select('dados').eq('id', 'reunioes_cfg').maybeSingle().then(({ data }) => { if (data && data.dados) poeCfg(data.dados); }))]), sono(6000)]); // rede ruim não prende a entrada: o resto chega depois, sozinho
    prontas = true; if (!G && !form.abrindo) desenha(); retoma().catch(() => {}); VIDEO.retoma().catch(() => {}); separa(); recebe().then(() => FILA.roda()); setTimeout(talvezBaixe, 4000); setTimeout(preparaAg, 6000);
  }
  $('login').addEventListener('submit', async e => { e.preventDefault(); const b = e.target.querySelector('button'), er = $('loginErr'); er.textContent = ''; b.disabled = true; const { data, error } = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('se').value }); b.disabled = false; if (error || !data.session) { er.textContent = 'E-mail ou senha incorretos.'; return; } $('se').value = ''; abre(data.session); });
  $('mfa').addEventListener('submit', async e => { e.preventDefault(); const b = e.target.querySelector('button'), er = $('mfaErr'), code = $('cod').value.replace(/\D/g, ''); er.textContent = ''; if (code.length !== 6) { er.textContent = 'Digite os 6 números do app.'; return; } b.disabled = true; const { data } = await sb.auth.mfa.listFactors(), fa = data && data.totp && data.totp[0], { error } = fa ? await sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code }) : { error: true }; b.disabled = false; if (error) { er.textContent = 'Código inválido ou vencido. Tente o próximo.'; return; } $('cod').value = ''; const { data: q } = await sb.auth.getSession(); if (q.session) abre(q.session); });
  window.addEventListener('hashchange', rota); window.addEventListener('offline', () => { comRede(); if (!G && !M && uid && !digitando()) desenha(); });
  // A internet voltou: sobe o que esperava, transcreve e atualiza a tela. Se abriu sem internet, só agora dá para conferir o login
  window.addEventListener('online', async () => {
    comRede(); if (!uid) return; setTimeout(talvezBaixe, 5000); st(''); const { data, error } = await sb.auth.getSession(); if (data && !data.session && !(error && !error.status)) { if (!G) tela('login'); return; }
    retoma().catch(() => {}); FILA.roda().catch(() => {}); copias().catch(() => {}); if (G) return; EN.carrega().catch(() => {}); SOM.rele(); if (!M && /^(#\/?(reunioes)?)?$/.test(location.hash)) { await lista().catch(() => {}); if (!G && !M && !digitando()) desenha(); }
  });
  // O que ficou esperando sobe sozinho quando a internet volta, mesmo sem o evento online disparar
  setInterval(() => { if (uid && !G && !semNet() && (espera.l().length || Object.keys(muda_depois.l()).length)) retoma().catch(() => {}); }, 60000);
  const digitando = () => { const e = document.activeElement; return !!e && app.contains(e) && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.isContentEditable); };
  // Rede ruim não prende a entrada: em 5 segundos, abre com o login guardado neste aparelho
  (async () => {
    const eu = donoLocal(); if (semNet() && eu) return abre(eu); let r; try { r = await Promise.race([sb.auth.getSession(), ...(eu ? [sono(5000)] : [])]); } catch (e) { r = null; }
    if (r && r.data && r.data.session) return abre(r.data.session); if (eu && (!r || (r.error && !r.error.status))) return abre(eu); tela('login');
  })();
  // Guarda a página no aparelho para abrir sem internet. Versão nova entra na próxima abertura, ou já, se nada está acontecendo
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) {
    const tinha = !!navigator.serviceWorker.controller, parado = () => uid && !G && !form.abrindo && !form.lendo && !digitando() && !Object.values(proc).some(x => x && x.fase);
    // Acabou de abrir e nada acontece: troca já. Senão, avisa e espera o toque, sem interromper gravação, treino nem texto
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!tinha) return; if (performance.now() < 15000 && parado() && location.hash.length < 3) return location.reload(); temNova = true; versao = ''; if (parado() && !/^#\/treino/.test(location.hash)) desenha(); });
    // App aberto por dias também precisa saber: procura ao voltar para a tela e a cada hora
    document.addEventListener('visibilitychange', () => { if (!document.hidden) procuraNova(); }); setInterval(procuraNova, 36e5);
    navigator.serviceWorker.register('/reunioes/sw.js', { scope: '/reunioes/' }).then(r => { r.update().catch(() => {}); }).catch(() => { /* sem o modo offline, a página segue normal */ });
    // Versão nova publicada tem que aparecer: confere ao abrir, não só depois de meia hora
    setTimeout(() => procuraNova(true), 4000); addEventListener('online', () => procuraNova(true));
  }
})();
