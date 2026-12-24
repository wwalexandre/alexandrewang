// Conversa com o assistente privado da Minha Central (servidor em api/assistente.js).
// Só aparece depois do login. A conversa vive nesta tela: fechou a página, sumiu. Todo texto entra como texto.
(function () {
  'use strict';
  const SUG = ['O que eu faço agora, com o tempo que tenho?', 'O que está atrasado e o que eu posso cortar?', 'Me faça uma pergunta de entrevista e corrija minha resposta', 'Faça um contraponto ao meu plano desta semana'];
  const MODO = [['', 'Automático'], ['rapido', 'Rápido'], ['fundo', 'Pensar mais']];
  const ERRO = {
    desligado: 'O assistente está pronto, mas falta ligar a chave. Crie a chave com teto no OpenRouter e guarde na Vercel. O passo a passo está na nota Minha Central.',
    chave: 'O OpenRouter não aceitou a chave. Confira se ela foi copiada inteira na Vercel.',
    credito: 'O crédito ou o teto da chave no OpenRouter acabou.',
    teto: 'O teto do mês foi atingido. O assistente volta no dia 1.', dia: 'Você já fez 80 perguntas hoje. Hora de fazer uma tarefa.',
    sessao: 'Sua sessão venceu. Recarregue a página e entre de novo.', dono: 'Esta conta não tem acesso ao assistente.',
    cheio: 'O modelo está cheio agora. Tente de novo em um minuto.', tempo: 'Demorou demais. Tente de novo ou escolha Rápido.'
  };
  function liga({ sb, h, bt, cria }) {
    const falas = []; let modo = '', ocupado = false;
    const fim = h('div.ia-l', { 'aria-live': 'polite' }), campo = h('textarea', { id: 'iaq', rows: 2, maxlength: 1200, 'aria-label': 'Sua pergunta', placeholder: 'Pergunte sobre seu dia, sua semana ou uma entrevista' }), pe = h('p.ia-g', null, 'Lê seu plano, agenda e metas. Não lê a carta, e esconde compromissos de saúde e salário.');
    const manda = h('button', { type: 'submit' }, 'Perguntar');
    const modos = h('div.ia-m', { role: 'group', 'aria-label': 'Como responder' }, MODO.map(([k, n]) => bt(n, () => { modo = k; [...modos.children].forEach((b, i) => b.setAttribute('aria-pressed', String(MODO[i][0] === modo))); }, 'q', { 'aria-pressed': String(k === '') })));
    const form = h('form', { id: 'fia' }, campo, h('div.ia-b', null, modos, manda));
    const titulo = h('h2', { id: 'iat', tabindex: '-1' }, 'Assistente');
    const dlg = h('dialog.ia', { 'aria-labelledby': 'iat' }, h('div.ia-t', null, titulo, bt('Limpar', () => { if (ocupado) return; falas.length = 0; inicio(); campo.focus(); }, 'lk'), bt('Fechar', () => dlg.close(), 'lk')), fim, form, pe);
    const abre = bt('Perguntar', () => { if (!dlg.open) dlg.showModal(); (matchMedia('(hover:hover)').matches ? campo : titulo).focus(); }, 'ia-abre', { 'aria-haspopup': 'dialog' });
    const inicio = () => fim.replaceChildren(h('p', null, 'Escolha uma ou escreva a sua:'), ...SUG.map(s => bt(s, () => pergunta(s), 'ia-s')));
    const desce = n => { fim.scrollTop = n ? Math.max(0, n.offsetTop - 12) : fim.scrollHeight; };
    async function pergunta(q) {
      q = q.trim(); if (!q || ocupado) return;
      ocupado = true; manda.disabled = true; if (!falas.length) fim.replaceChildren();
      const eu = h('p.ia-eu', null, q), espera = h('p.ia-w', null, 'Pensando...'); fim.append(eu, espera); desce();
      let j = {};
      try {
        const { data } = await sb.auth.getSession(); if (!data || !data.session) j = { erro: 'sessao' };
        else { const r = await fetch('/api/assistente', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token }, body: JSON.stringify({ pergunta: q, modo, historico: falas.slice(-8) }) }); j = await r.json(); }
      } catch (e) { j = { erro: navigator.onLine === false ? 'net' : 'ia' }; }
      ocupado = false; manda.disabled = false; espera.remove();
      if (!j.resposta) { fim.append(h('p.ia-e', { role: 'alert' }, j.erro === 'net' ? 'Sem internet. Sua pergunta continua no campo.' : ERRO[j.erro] || 'Não consegui responder agora. Tente de novo.')); if (!campo.value) campo.value = q; desce(); return; }
      if (campo.value.trim() === q) campo.value = '';
      falas.push({ de: 'eu', texto: q }, { de: 'ia', texto: j.resposta });
      const bloco = h('div.ia-r', null, j.resposta.split(/\n+/).map(l => h('p' + (/^- /.test(l) ? '.li' : ''), null, l.replace(/^- /, ''))));
      if (j.acao) { const b = bt('Guardar em A seguir: ' + j.acao, () => { cria(j.acao); b.disabled = true; b.textContent = 'Guardado em A seguir'; }, 'ia-a'); bloco.append(b); }
      fim.append(bloco); pe.textContent = (j.modo === 'fundo' ? 'Resposta pensada' : 'Resposta rápida') + '. Gasto do mês: US$ ' + j.gasto.toFixed(2).replace('.', ',') + ' de ' + j.teto + '. A IA pode errar: confira datas.'; desce(eu);
    }
    form.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); if (!campo.value.trim()) { campo.focus(); return; } pergunta(campo.value); });
    campo.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); form.requestSubmit(); } });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    inicio(); document.body.append(abre, dlg);
    return { some: () => { dlg.close(); abre.remove(); dlg.remove(); } };
  }
  window.CentralIA = { liga };
})();
