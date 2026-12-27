// Kai, o assistente privado da Minha Central. Primeiro tenta a resposta pronta (central-pronto.js), que é na hora e sem
// cota. Só o que pede raciocínio vai para a IA (servidor em api/assistente.js).
// Só aparece depois do login. A conversa vive nesta tela: fechou a página, sumiu. Todo texto entra como texto.
(function () {
  'use strict';
  const SUG = [['Fazer', ['O que eu faço agora?', 'Tenho 15 minutos. O que faço?', 'O que tenho amanhã?']], ['Entender', ['Não entendi a atividade de hoje', 'O que é data warehouse?', 'Como uso esta página?']], ['Mudar', ['Coloca 20 minutos de inglês amanhã', 'Cole aqui o link de um post']], ['Preparar', ['Me faça uma pergunta de entrevista', 'Me ajude a escrever a carta para 2027']], ['Pensar, com IA', ['Faça um contraponto ao meu plano desta semana']]];
  const ERRO = {
    desligado: 'Falta a chave do OpenRouter. Faça estes passos uma vez:', chave: 'O OpenRouter não aceitou a chave. Crie outra e troque na Vercel:',
    credito: 'O OpenRouter recusou por saldo. O modelo é gratuito, mas a conta não pode estar negativa. Veja o saldo em openrouter.ai.',
    teto: 'O assistente parou porque apareceu um custo, e ele só pode usar modelo gratuito. Escolha outro modelo gratuito em ASSISTENTE_MODELO, na Vercel.', dia: 'Você já fez as 45 perguntas gratuitas de hoje. Amanhã tem mais.',
    sessao: 'Sua sessão venceu. Recarregue a página e entre de novo.', dono: 'Esta conta não tem acesso ao assistente.',
    cheio: 'A IA gratuita está cheia agora. Tente de novo em alguns minutos.', cota: 'A parte com IA acabou por hoje. O resto continua funcionando.', tempo: 'Demorou demais. Tente de novo.'
  };
  const PASSOS = [['Abra as chaves do OpenRouter, toque em Create Key, dê o nome "Central" e copie.', 'https://openrouter.ai/settings/keys', 'Abrir o OpenRouter'], ['Na Vercel, escolha o projeto do site, crie OPENROUTER_API_KEY_CENTRAL, cole a chave, marque Production e salve.', 'https://vercel.com/d?to=%2F%5Bteam%5D%2F%5Bproject%5D%2Fsettings%2Fenvironment-variables', 'Abrir as variáveis'], ['Em Deployments, abra o menu do mais recente e toque em Redeploy. Em 2 minutos, pergunte de novo.', 'https://vercel.com/d?to=%2F%5Bteam%5D%2F%5Bproject%5D%2Fdeployments', 'Abrir os Deployments']];
  let abreCom = null;
  function liga({ sb, h, bt, cria, dados, faz, leva, aplica }) {
    const CP = window.CentralPronto, CO = window.CentralComando;
    const falas = []; let ocupado = false;
    const fim = h('div.ia-l', { 'aria-live': 'polite' }), campo = h('textarea', { id: 'iaq', rows: 2, maxlength: 1200, 'aria-label': 'Sua pergunta', placeholder: 'Escreva do seu jeito, como se falasse com alguém' }), PE = 'Quase tudo eu respondo na hora, sem IA. Na parte com IA, a carta não é lida e compromissos de saúde e salário ficam escondidos.', pe = h('p.ia-g', null, PE);
    const manda = h('button', { type: 'submit' }, 'Perguntar'), aqui = bt('O que faço nesta tela?', () => pergunta('O que faço nesta tela?'), 'q', { id: 'iaAqui' });
    const form = h('form', { id: 'fia' }, campo, h('div.ia-b', null, aqui, manda));
    const titulo = h('h2', { id: 'iat', tabindex: '-1' }, h('i.kai', { 'aria-hidden': 'true' }), 'Kai');
    const dlg = h('dialog.ia', { 'aria-labelledby': 'iat' }, h('div.ia-t', null, titulo, bt('Limpar', () => { if (ocupado) return; falas.length = 0; inicio(); campo.focus(); }, 'lk'), bt('Fechar', () => dlg.close(), 'lk')), fim, form, pe);
    const abre = bt('Falar com o Kai', () => { if (!dlg.open) dlg.showModal(); (matchMedia('(hover:hover)').matches ? campo : titulo).focus(); }, 'ia-abre', { 'aria-haspopup': 'dialog' });
    const inicio = () => { fim.replaceChildren(h('p', null, 'Oi! Eu sou o Kai. Ajudo você a dar um passo pequeno por vez. Do que precisa?'), ...SUG.flatMap(([t, l]) => [h('h3.ia-h', null, t), ...l.map(s => bt(s, () => { if (!s.startsWith('Cole aqui')) return pergunta(s); campo.placeholder = 'Cole o link e diga o que gostou'; campo.focus(); }, 'ia-s'))])); pe.textContent = PE; };
    const desce = n => { fim.scrollTop = n ? Math.max(0, n.offsetTop - 12) : fim.scrollHeight; };
    const linhas = p => p.flatMap(t => t.split('\n')).filter(Boolean).map(l => h('p' + (/^- /.test(l) ? '.li' : ''), null, l.replace(/^- /, '')));
    const age = (a, v) => { if (a === 'pergunta') return pergunta(v); dlg.close(); faz(a, v); };
    // As quatro perguntas da carta: ele responde, o Kai só junta
    function fCarta(o) {
      const id = 'kc' + Date.now(), sai = h('div.ia-r'), f = h('form.ia-f', null, CP.PERG.map(([k, t, c], i) => h('p', null, h('label', { for: id + k }, (i + 1) + '. ' + t), h('textarea', { id: id + k, name: k, rows: 3, maxlength: 700, placeholder: c + '...' }))), h('button', null, 'Juntar a carta'), sai);
      f.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const r = Object.fromEntries(CP.PERG.map(([k]) => [k, f.elements[k].value])); if (!Object.values(r).some(v => v.trim())) { sai.replaceChildren(h('p.ia-e', { role: 'alert' }, 'Responda pelo menos uma. Pode ser uma frase.')); return; }
        const t = CP.carta(r, o), ta = h('textarea', { rows: 14, maxlength: 4000, 'aria-label': 'Sua carta' }, t), ok = h('p', { 'aria-live': 'polite' });
        sai.replaceChildren(h('p', null, h('b', null, 'Ficou assim. Mude o que quiser:')), ta, bt('Guardar no Mural, sem lacrar', () => { ok.textContent = leva(ta.value) ? 'Guardada no Mural. Lacre só quando terminar.' : 'Já existe uma carta lacrada no Mural. Não mexi nela: abra em "Escrever outra" antes de guardar.'; }, 'ia-a'), ok); desce(sai); });
      return f;
    }
    function fEntrevista(p) {
      const sai = h('div.ia-r', { 'aria-live': 'polite' }), ta = h('textarea', { rows: 6, maxlength: 1000, 'aria-label': 'Sua resposta', placeholder: 'Fale em voz alta e escreva aqui, do seu jeito' }), f = h('form.ia-f', null, ta, h('button', null, 'Conferir'), sai);
      f.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); if (!ta.value.trim()) { ta.focus(); return; } sai.replaceChildren(...linhas(CP.confere(ta.value).map(x => '- ' + x)), h('div.ia-o', null, bt('Pedir correção à IA', () => pergunta('Corrija minha resposta de entrevista. Pergunta: ' + p + ' Resposta: ' + ta.value.trim(), true), 'q'), bt('Outra pergunta', () => pergunta('Me faça uma pergunta de entrevista'), 'q'))); });
      return f;
    }
    function pronta(r, q, o) {
      const b = (r.b || []).map(([n, a, v], i) => bt(n, () => age(a, v), i ? 'q' : '', { 'data-u': 'Kai: ' + (a === 'pergunta' ? 'outra pergunta' : a) }));
      if (!r.perto && !r.form) b.push(bt('Não era isso', () => pergunta(q, true), 'lk', { 'data-u': 'Kai: não era isso' }));
      return h('div.ia-r', null, linhas(r.p), r.cod && h('pre', null, r.cod), linhas(r.dep || []), r.form === 'carta' && fCarta(o), r.form === 'entrevista' && fEntrevista(r.pergunta), h('div.ia-o', null, b));
    }
    // Proposta de mudança: mostra o que vai mudar, só aplica com o sim e deixa desfazer
    function proposta(r, juntas) {
      const cx = h('div.ia-r.ia-m', null, h('p', null, r.p)), fecha = (l, txt) => { const ant = CO.antes(l.flatMap(x => x.docs), dados().M, dados().hoje); aplica(l.flatMap(x => x.docs));
        cx.replaceChildren(h('p', { role: 'status' }, h('b', null, 'Pronto. '), txt), h('div.ia-o', null, bt('Desfazer', () => { aplica(ant); cx.replaceChildren(h('p', { role: 'status' }, 'Desfeito. Ficou como estava.')); }, 'q', { 'data-u': 'Kai: desfazer' }), l.some(x => x.fila) && bt('Ver a fila', () => age('vai', 'projetos'), 'lk'))); };
      const nao = bt('Não', () => cx.replaceChildren(h('p', { role: 'status' }, 'Tudo bem, não mudei nada.')), 'lk');
      if (juntas || (r.ops.length === 1 && !r.ops[0].bot)) cx.append(...r.ops.map(x => h('p.li', null, x.txt)), h('div.ia-o', null, bt('Sim, pode mudar', () => fecha(r.ops, r.ops.map(x => x.txt).join('. ') + '.'), 'ia-a', { 'data-u': 'Kai: sim' }), nao));
      else cx.append(h('div.ia-o', null, r.ops.map(x => bt(x.bot || x.txt, () => fecha([x], x.txt + '.'), 'q', { 'data-u': 'Kai: escolha' })), nao));
      return cx;
    }
    async function pergunta(q, comIA) {
      q = q.trim(); if (!q || ocupado) return;
      const o = dados(), md = !comIA && CO.le(q, o);
      if (md) { if (!fim.querySelector('.ia-eu')) fim.replaceChildren(); const eu = h('p.ia-eu', null, q); fim.append(eu, proposta(md)); campo.value = ''; pe.textContent = 'Entendi sem usar IA. Só mudo com o seu sim.'; falas.push({ de: 'eu', texto: q }, { de: 'ia', texto: md.p }); desce(eu); return; }
      const r = !comIA && CP.responde(q, o);
      if (r) { if (!falas.length && !fim.querySelector('.ia-eu')) fim.replaceChildren(); const eu = h('p.ia-eu', null, q); fim.append(eu, pronta(r, q, o)); if (campo.value.trim() === q) campo.value = ''; pe.textContent = 'Respondi com os seus dados, sem usar IA.'; falas.push({ de: 'eu', texto: q }, { de: 'ia', texto: [...r.p, ...(r.dep || [])].join('\n').slice(0, 1200) }); desce(eu); return; }
      ocupado = true; manda.disabled = true; if (!fim.querySelector('.ia-eu')) fim.replaceChildren();
      const eu = h('p.ia-eu', null, q), espera = h('p.ia-w', null, 'Pensando...'); fim.append(eu, espera); desce();
      let j = {};
      try {
        const { data } = await sb.auth.getSession(); if (!data || !data.session) j = { erro: 'sessao' };
        else { const r = await fetch('/api/assistente', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token }, body: JSON.stringify({ pergunta: q, historico: falas.slice(-8) }) }); j = await r.json(); }
      } catch (e) { j = { erro: navigator.onLine === false ? 'net' : 'ia' }; }
      ocupado = false; manda.disabled = false; espera.remove();
      if (!j.resposta) { fim.append(h('p.ia-e', { role: 'alert' }, j.erro === 'net' ? 'Sem internet. Sua pergunta continua no campo.' : ERRO[j.erro] || 'Não consegui responder agora. Tente de novo.')); if (j.erro === 'desligado' || j.erro === 'chave') fim.append(h('ol.ia-p', null, PASSOS.map(([t, u, n]) => h('li', null, t, ' ', h('a', { href: u, target: '_blank', rel: 'noopener' }, n)))), h('p', null, 'Cole a chave só na Vercel, nunca em conversa.')); if (['net', 'sessao'].includes(j.erro) && !campo.value) campo.value = q;
        const rs = CP.reserva(q, o); if (rs) fim.append(h('p', null, 'Enquanto isso, o mais perto que eu tenho:'), pronta(rs, q, o)); else if (j.erro !== 'net') fim.append(h('div.ia-o', null, bt('Tentar de novo', () => pergunta(q, true), 'q'), bt('O que eu faço agora?', () => pergunta('O que eu faço agora?'), 'q')));
        if (j.erro === 'cota' && j.volta) pe.textContent = 'A IA volta ' + new Date(j.volta).toLocaleString('pt-BR', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) + '.'; desce(eu); return; }
      if (campo.value.trim() === q) campo.value = '';
      falas.push({ de: 'eu', texto: q }, { de: 'ia', texto: j.resposta });
      const bloco = h('div.ia-r', null, j.resposta.split(/\n+/).map(l => h('p' + (/^- /.test(l) ? '.li' : ''), null, l.replace(/^- /, ''))));
      if (j.acao) { const b = bt('Guardar em A seguir: ' + j.acao, () => { cria(j.acao); b.disabled = true; b.textContent = 'Guardado em A seguir'; }, 'ia-a'); bloco.append(b); }
      const mu = CO.deIA(j.mudar, dados()); if (mu.length) bloco.append(proposta({ p: 'Posso mudar isto para você:', ops: mu }, true));
      fim.append(bloco); pe.textContent = (j.modo === 'fundo' ? 'Resposta pensada' : 'Resposta rápida') + ', de graça. ' + j.n + ' de ' + j.max + ' perguntas de hoje. A IA pode errar: confira datas.'; desce(eu);
    }
    form.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); if (!campo.value.trim()) { campo.focus(); return; } pergunta(campo.value); });
    campo.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); form.requestSubmit(); } });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    // Outras telas abrem o assistente já com a pergunta
    abreCom = (q, ia) => { if (!dlg.open) dlg.showModal(); titulo.focus(); pergunta(q, ia); };
    inicio(); document.body.append(abre, dlg);
    return { some: () => { abreCom = null; dlg.close(); abre.remove(); dlg.remove(); } };
  }
  window.CentralIA = { liga, pergunta: q => abreCom && abreCom(q) };
})();
