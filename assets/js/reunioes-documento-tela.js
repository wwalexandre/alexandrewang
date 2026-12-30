// Aba Documento de /reunioes: cria a ata, o procedimento ou a avaliação, mostra na tela, deixa corrigir, baixa em PDF e manda por e-mail.
// Quem lê são as IAs grátis do próprio app, em pedidos curtos. A leitura fica guardada: o segundo documento da mesma gravação quase não gasta.
// Quem envia o e-mail é sempre a pessoa: a página só entrega o PDF e abre a mensagem.
(function () {
  'use strict';
  const D = window.ReunioesDocumento, G = window.ReunioesGrafico, P = window.ReunioesPDF, T = window.ReunioesTexto;
  const TIPOS = [['ata', 'Ata', 'Decisões, tarefas, datas e o que foi falado'], ['procedimento', 'Procedimento', 'Passo a passo para repetir sozinho'], ['avaliacao', 'Avaliação', 'Notas, pontos fortes e o que treinar']];
  const FONTES = { n: 'barlow-400', b: 'barlow-600', t: 'barlow-condensed-600' };

  window.DocumentoTela = function ({ h, bt, st, api, pensa, copia, semNet, salva, desenha, fotos, av, avaliar, ouvir, dizErro, vocab, usou, balde, dono }) {
    const F = new Map(); let escolha = new Map(), fontes = null, urls = new Map(); // F: o que está sendo feito em cada gravação
    // Muda quando a conversa, a nota ou o nome de alguém muda: aí o documento guardado ficou velho
    const codigo = m => T.codTrecho(m.falas.map(f => f.x).join('\n') + '|' + (m.notas || '') + '|' + Object.keys(m.imagens || {}).length);
    const doc = m => (m.documentos && Array.isArray(m.documentos.itens) ? m.documentos : null), pessoas = m => [...new Set(Object.values(T.rotulos(m)))];
    const tipo = m => escolha.get(m.id) || (doc(m) && (doc(m).procedimento ? 'procedimento' : doc(m).ata ? 'ata' : '')) || D.sugere(m, (av(m.id) || {}).tipo === 'entrevista'), nomeT = t => TIPOS.find(x => x[0] === t)[1];
    const pronto = (m, t) => (t === 'avaliacao' ? !!(av(m.id) || {}).r : !!(doc(m) && doc(m)[t]));

    // ---------- Fazer ----------
    const tenta = async f => { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i > 2 || !/^(cota|servico|tempo)$/.test(e.message)) throw e; const b = document.getElementById('dA'); if (b && e.message === 'cota') b.firstChild.textContent = 'O limite grátis deste minuto acabou. Continuo sozinho em instantes'; await new Promise(ok => setTimeout(ok, 9000 * (i + 1))); } };
    async function faz(m, t) {
      if (F.get(m.id) && F.get(m.id).p != null) return; escolha.set(m.id, t); if (t === 'avaliacao') return avaliar(m);
      const cod = codigo(m), est = { p: 0, txt: 'Lendo a gravação' }, uso = { n: 0, e: 0, s: 0 }, K = 'doc:' + m.id, conta = r => { for (const k of ['n', 'e', 's']) uso[k] += (r.uso && r.uso[k]) || 0; return r; }; F.set(m.id, est); desenha();
      const anda = (p, txt) => { est.p = p; est.txt = txt; const b = document.getElementById('dA'); if (b) { b.firstChild.textContent = txt; b.querySelector('progress').value = p; } };
      try {
        let d = doc(m) && doc(m).cod === cod ? { ...doc(m) } : null;
        if (!d) {
          // Cada parte lida fica no aparelho. Se a internet cair no meio, continua de onde parou
          const ps = D.partes(m.falas); let g = await copia.le(K); if (!g || g.cod !== cod) g = { cod, l: [], pulei: [] }; let feito = g.l.filter(Boolean).length, q = 0;
          const uma = async i => {
            const op = { vocab: vocab() }, a = conta(await tenta(() => pensa('documento', m.id, { ...op, etapa: 'ler', parte: i }))); let l = a.itens, pu = a.pulei;
            if (D.falta(ps[i].linhas, l, pu).length) { const b = conta(await tenta(() => pensa('documento', m.id, { ...op, etapa: 'rever', parte: i, itens: l, pulei: pu }))); l = l.concat(b.itens); pu = pu.concat(b.pulei); }
            g.l[i] = l; g.pulei.push(...pu); feito++; copia.poe(K, g); anda(feito / (ps.length + 1), 'Lendo a gravação, parte ' + feito + ' de ' + ps.length);
          };
          await Promise.all([0, 1].map(async () => { while (q < ps.length) { const i = q++; if (!g.l[i]) await uma(i); } }));
          const itens = D.numera(g.l); d = { cod, itens, faltam: D.falta(D.linhas(m.falas), itens, g.pulei).map(x => ({ t: Math.round(x.t), x: x.x })), uso, em: new Date().toISOString() };
        }
        anda(0.93, 'Montando o documento'); const mx = d.itens.length > 380 ? 150 : 260;
        const { uso: u, ...r } = conta(await tenta(() => pensa('documento', m.id, { vocab: vocab(), etapa: 'montar', tipo: t, itens: d.itens.slice(0, 900).map(({ n, g, t: s, x, d: y }) => ({ n, g, t: s, x: (x + (y ? ' | ' + y : '')).slice(0, mx) })) })));
        d[t] = r; d.uso = { n: (doc(m) === null || doc(m).cod !== cod ? 0 : (d.uso || {}).n || 0) + uso.n, e: (doc(m) === null || doc(m).cod !== cod ? 0 : (d.uso || {}).e || 0) + uso.e, s: (doc(m) === null || doc(m).cod !== cod ? 0 : (d.uso || {}).s || 0) + uso.s };
        m.documentos = d; F.delete(m.id); await salva(m.id, { documentos: d }, nomeT(t) + ' pronta para conferir.'.replace('pronta', t === 'procedimento' ? 'pronto' : 'pronta')); copia.tira(K);
      } catch (e) { F.set(m.id, { erro: e.message === 'rede' || semNet() ? 'A internet caiu. O que já foi lido está guardado: toque de novo para continuar de onde parou.' : dizErro(e) + ' O que já foi lido está guardado.' }); }
      desenha();
    }

    // ---------- PDF e e-mail ----------
    const dia = m => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(m.inicio));
    const nomeArq = (m, t) => dia(m) + ' ' + nomeT(t) + ' ' + (((doc(m) || {})[t] || {}).titulo || m.titulo).replace(/[\\/:*?"<>|#^[\]\u0000-\u001f]/g, '').slice(0, 70).trim() + '.pdf';
    const leFontes = () => (fontes = fontes || Promise.all(Object.entries(FONTES).map(async ([k, a]) => { const r = await fetch('/reunioes/pdf/' + a + '.ttf'); if (!r.ok) throw new Error('rede'); return [k, new Uint8Array(await r.arrayBuffer())]; })).then(Object.fromEntries).catch(e => { fontes = null; throw e; }));
    // O print entra menor no PDF, para caber no e-mail
    async function encolhe(b) { const i = await createImageBitmap(b), k = Math.min(1, 1500 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); i.close(); const j = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.82)); return P.jpg(new Uint8Array(await j.arrayBuffer())); }
    const listaF = async m => (await fotos.lista(m.id).catch(() => [])).map(x => ({ ...x, tit: ((m.imagens || {})[x.nome] || {}).n || '' }));
    const papel = (m, t, fs) => (t === 'avaliacao' ? D.papelAvaliacao(m, av(m.id), pessoas(m)) : D.papel(m, doc(m), t, pessoas(m), fs));
    async function pdf(m, t) {
      const fs = t === 'avaliacao' ? [] : await listaF(m), p = papel(m, t, fs), im = {}; for (const f of fs.slice(0, 40)) try { im[f.nome] = await encolhe(await fotos.le(f.nome)); } catch (e) { /* imagem que não abriu fica de fora */ }
      return new Blob([await P.imprime(p, { fontes: await leFontes(), fotos: im })], { type: 'application/pdf' });
    }
    const em64 = b => new Promise((ok, nao) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = nao; r.readAsDataURL(b); });
    function desce(b, n) { const a = h('a', { href: URL.createObjectURL(b), download: n }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    let ocupado = false;
    async function comPdf(m, t, f) { if (ocupado) return; ocupado = true; st('Montando o PDF', true); try { const b = await pdf(m, t); st(''); return await f(b, nomeArq(m, t)); } catch (e) { st('O PDF não saiu. ' + (e.message === 'rede' ? 'Abra uma vez com internet.' : 'Tente de novo.'), true); } finally { ocupado = false; } }
    // Reserva para qualquer versão do app: o PDF sobe para um lugar privado e desce pelo navegador do celular. O link vence em 10 minutos
    const SOBRA = 'reunioes_pdf_sobra', velho = x => !(Date.parse(x.created_at) > Date.now() - 600000);
    async function limpaPdf(todos) { if (!localStorage.getItem(SOBRA) || semNet() || !dono()) return; const { data, error } = await balde().list(dono(), { limit: 100 }); if (error) return; const l = (data || []).filter(x => todos || velho(x)).map(x => dono() + '/' + x.name); if (l.length && (await balde().remove(l)).error) return; if (l.length === (data || []).length) localStorage.removeItem(SOBRA); }
    async function peloNavegador(m, t, b) {
      if (semNet() || !dono()) throw new Error('rede'); await limpaPdf(true).catch(() => {}); const c = dono() + '/' + crypto.randomUUID() + '.pdf'; localStorage.setItem(SOBRA, '1');
      const { error } = await balde().upload(c, b, { contentType: 'application/pdf', upsert: false }); if (error) throw new Error('nuvem');
      const { data, error: e } = await balde().createSignedUrl(c, 600, { download: nomeT(t) + ' ' + dia(m) + '.pdf' }); if (e || !data) throw new Error('nuvem'); // nome sem o assunto: ele passa pelo endereço
      location.href = data.signedUrl; setTimeout(() => limpaPdf(false).catch(() => {}), 660000);
    }
    const app = () => window.AppReunioes, peloApp = f => { try { return !!f(); } catch (e) { return false; } };
    const baixa = (m, t) => comPdf(m, t, async (b, n) => { if (!app()) { desce(b, n); st('PDF na pasta Downloads.'); return; } const c = app().salvarArquivo ? await em64(b) : ''; if (c && peloApp(() => app().salvarArquivo(n, 'application/pdf', c))) return st('PDF na pasta Downloads.'); await peloNavegador(m, t, b); st('O PDF desce pelo navegador do celular e fica em Downloads.', true); });
    // Assunto e texto sem nome de pessoa nem de projeto: eles passam pelo endereço da página do e-mail
    const carta = (m, t) => { const s = nomeT(t) + ' de ' + dia(m).split('-').reverse().join('/'); return { s, c: 'Olá,\n\nSegue em anexo ' + (t === 'procedimento' ? 'o procedimento' : t === 'ata' ? 'a ata' : 'a avaliação') + ' em PDF. Se algo ficou diferente do combinado, me avise.\n' }; };
    const CORREIO = [['outlook', 'Outlook', c => 'https://outlook.office.com/mail/deeplink/compose?' + new URLSearchParams({ subject: c.s, body: c.c }).toString().replace(/\+/g, '%20')], ['gmail', 'Gmail', c => 'https://mail.google.com/mail/?' + new URLSearchParams({ view: 'cm', fs: '1', su: c.s, body: c.c }).toString().replace(/\+/g, '%20')], ['outro', 'Outro programa', c => 'mailto:?subject=' + encodeURIComponent(c.s) + '&body=' + encodeURIComponent(c.c)]];
    const envia = (m, t) => comPdf(m, t, async (b, n) => {
      usou('email'); const c = carta(m, t), a = new File([b], n, { type: 'application/pdf' }), junto = !!(navigator.canShare && navigator.canShare({ files: [a] })), dedo = matchMedia('(pointer:coarse)').matches;
      if (app()) { const x = app().enviarArquivo ? await em64(b) : ''; if (x && peloApp(() => app().enviarArquivo(n, 'application/pdf', x, c.s, c.c))) return; await peloNavegador(m, t, b); st('O PDF desce pelo navegador do celular. Depois anexe no seu e-mail.', true); return; }
      const parte = () => navigator.share({ files: [a], title: c.s, text: c.c }).then(() => d && d.close(), e => { if (e.name !== 'AbortError') st('O aparelho não abriu o envio. Baixe o PDF e anexe.', true); }); let d = null;
      if (dedo && junto) { try { await navigator.share({ files: [a], title: c.s, text: c.c }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const ult = localStorage.getItem('reunioes_correio'), l = CORREIO.slice().sort((x, y) => (y[0] === ult) - (x[0] === ult));
      d = h('dialog.envio', { 'aria-labelledby': 'eT', close: () => d.remove(), click: e => { if (e.target === d) d.close(); } }, h('h2', { id: 'eT' }, 'Enviar por e-mail'), h('p', null, 'O PDF desce para Downloads e a mensagem abre pronta. Arraste o arquivo para ela, escolha quem recebe e envie.'),
        h('div.row', null, l.map(([k, r, u], i) => bt(r, () => { localStorage.setItem('reunioes_correio', k); desce(b, n); const w = u(c); if (k === 'outro') location.href = w; else window.open(w, '_blank', 'noopener'); d.close(); st('PDF na pasta Downloads. Arraste para a mensagem.', true); }, i ? 'q' : 'rec'))), junto && h('p', null, bt('Enviar já com o anexo, pelo aparelho', parte, 'lk')), h('div.row', null, bt('Fechar', () => d.close(), 'lk')));
      document.body.append(d); d.showModal();
    });

    // ---------- Tela ----------
    const imagem = n => { const i = h('img', { alt: 'Tela mostrada na gravação', loading: 'lazy' }); if (urls.has(n)) i.src = urls.get(n); else fotos.le(n).then(b => { const u = URL.createObjectURL(b); urls.set(n, u); i.src = u; }, () => i.remove()); return i; };
    function corrige(m, n, campo, x) { const d = doc(m), i = d.itens.find(k => k.n === n); if (!i || (i[campo] || '') === x) return; const itens = d.itens.map(k => (k.n !== n ? k : { ...k, [campo]: x, c: undefined })).filter(k => k.x); m.documentos = { ...d, itens }; salva(m.id, { documentos: m.documentos }, x || campo !== 'x' ? 'Correção salva.' : 'Item tirado do documento.'); if (!x) desenha(); }
    const ed = (m, n, campo, x, t) => (n && campo ? h(t || 'span', { contenteditable: 'plaintext-only', role: 'textbox', spellcheck: 'false', 'aria-label': 'Toque para corrigir', blur: e => corrige(m, n, campo, e.target.textContent.trim()), keydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } } }, x) : h(t || 'span', null, x));
    const hr = (m, t) => (Number.isFinite(t) ? bt(D.curta(t), () => ouvir(m, t), 'tq', { 'aria-label': 'Ouvir a partir de ' + D.curta(t) }) : h('i'));
    const conf = i => i.c && h('small.cf', null, 'Confira o número');
    function grafico(g) { const s = G.svg(g, innerWidth < 640 ? 300 : 440); return h('figure', null, g.t && h('figcaption', null, g.t), s.no, s.nota && h('p.g', null, s.nota)); }
    function bloco(m, b) {
      if (b.k === 'h') return h('h2', null, b.t); if (b.k === 'p') return h('p', null, b.x); if (b.k === 'nota') return h('div.nota', null, h('p', null, h('b', null, String(b.v).replace('.', ',')), ' de 10'), h('p.g', null, b.x));
      if (b.k === 'graf') return grafico(b.g); if (b.k === 'fluxo') return grafico({ f: 'fluxo', p: b.p });
      if (b.k === 'fotos') return h('div.fts', null, b.l.map(f => h('figure', null, imagem(f.nome), h('figcaption', null, [f.t != null && D.curta(f.t), f.x].filter(Boolean).join(', ')))));
      if (b.k === 'tabela') return h('div.tab', { tabindex: '0', role: 'group', 'aria-label': 'Tabela' }, h('table', null, h('thead', null, h('tr', null, h('th', null, h('span.so', null, 'Minuto')), b.cab.map(c => h('th', { scope: 'col' }, c)))), h('tbody', null, b.l.map(r => h('tr', null, h('td', null, hr(m, r.t)), r.v.map((v, i) => h('td', null, ed(m, r.n, b.e && b.e[i], v), i === r.v.length - 1 && conf(r))))))));
      if (b.k === 'passos') return [b.t && h('h3', null, b.t), h('ol.pas', null, b.l.map(i => h('li', null, hr(m, i.t), h('b.nu', { 'aria-hidden': 'true' }, String(i.num)), h('div', null, ed(m, i.n, 'x', i.x, 'b'), i.d && ed(m, i.n, 'd', i.d, 'p'), i.s && h('small', null, 'Tela: ' + i.s), conf(i), (i.f || []).map(imagem)))))];
      return [b.t && h('h3', null, b.t), (b.nota || b.ia) && h('p.g', null, b.nota || 'Sugestões da IA, para você escolher.'), h('ul.its' + (b.tom ? '.' + b.tom : ''), null, b.l.map(i => h('li', null, hr(m, i.t), h('div', null, ed(m, i.n, 'x', i.x, i.d ? 'b' : 'span'), i.d && ed(m, i.n, 'd', i.d, 'p'), conf(i)))))];
    }
    const mil = n => new Intl.NumberFormat('pt-BR').format(n);
    function aba(m) {
      if (!m.falas.length || m.falas.some(f => f.v)) return h('p.vazio', null, 'O documento fica disponível quando a transcrição terminar.');
      const t = tipo(m), e = F.get(m.id) || {}, d = doc(m), ok = pronto(m, t), anda = e.p != null, velho = t !== 'avaliacao' && ok && d.cod !== codigo(m);
      const quais = h('div.tipos', { role: 'group', 'aria-label': 'Tipo de documento' }, TIPOS.map(([k, n, x]) => bt([h('b', null, n), h('small', null, x)], () => { escolha.set(m.id, k); desenha(); }, '', { 'aria-pressed': String(k === t), disabled: anda })));
      const topo = anda ? h('div.andam', { id: 'dA', role: 'status' }, h('span', null, e.txt), h('progress', { max: 1, value: e.p, 'aria-label': 'Andamento' })) : ok ? [velho && h('p.g', null, 'A conversa mudou depois deste documento. ', bt('Fazer de novo', () => faz(m, t), 'lk')), h('p.g', null, t === 'avaliacao' ? 'Para refazer, abra Melhorar.' : 'Toque no texto para corrigir. Apague tudo para tirar o item.')]
        : [bt(t === 'avaliacao' ? 'Avaliar' : 'Criar ' + (t === 'ata' ? 'a ata' : 'o procedimento'), () => faz(m, t), 'rec'), h('p.g', null, t === 'avaliacao' ? 'Dá nota por critério e diz o que treinar.' : m.falas.length > 250 ? 'Leva alguns minutos. Pode usar o app enquanto isso.' : 'Leva cerca de um minuto.')];
      const v = h('div.papel'); if (ok && !anda) { const poe = fs => v.replaceChildren(...papel(m, t, fs).slice(1).map(b => bloco(m, b)).flat(3).filter(Boolean)); poe([]); if (t !== 'avaliacao') listaF(m).then(fs => { if (fs.length && !v.contains(document.activeElement)) poe(fs); }); }
      return [quais, e.erro && h('p.erro', { role: 'alert' }, e.erro), topo, v, ok && !anda && t !== 'avaliacao' && d.uso && d.uso.n > 0 && h('p.g.gasto', null, 'Feito pelas IAs grátis do app: ' + mil(d.uso.n) + ' pedidos, ' + mil(d.uso.e + d.uso.s) + ' tokens, custo zero.')];
    }
    // Os dois botões ficam sempre no mesmo lugar, embaixo do título, em qualquer aba
    function acoes(m, abre) {
      if (!m.falas.length || m.falas.some(f => f.v)) return null; const t = tipo(m), ok = pronto(m, t), anda = (F.get(m.id) || {}).p != null;
      return h('div.agir', null, bt(anda ? 'Fazendo o documento' : ok ? 'Baixar em PDF' : t === 'avaliacao' ? 'Avaliar a conversa' : 'Criar ' + (t === 'ata' ? 'ata' : 'procedimento'), () => { if (anda) return abre(); if (ok) return baixa(m, t); abre(); faz(m, t); }, 'rec', { id: 'dPdf' }), bt('Enviar por e-mail', () => envia(m, t), 'q', { id: 'dMail', disabled: !ok || anda, title: ok ? null : 'Primeiro crie o documento' }));
    }
    // Ligado em Ajustes: o documento sai sozinho depois do resumo. Conversa curta fica de fora
    const sozinho = m => { if (localStorage.getItem('reunioes_autodoc') !== 'sim' || !m || m.duracao_s < 300 || doc(m) || m.falas.some(f => f.v)) return; const t = D.sugere(m, false); if (t === 'avaliacao') return; return faz(m, t).finally(() => escolha.delete(m.id)); };
    return { aba, acoes, faz, sozinho, limpaPdf, pdf, papel: m => { const o = []; for (const t of ['ata', 'procedimento']) if (pronto(m, t)) o.push(D.markdown(papel(m, t, []))); return o.join('\n'); }, solta: () => { for (const u of urls.values()) URL.revokeObjectURL(u); urls = new Map(); } };
  };
})();
