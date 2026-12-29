// Ligar outra IA à Central, só de leitura (/api/central-mcp). Arquivo público e sem nenhum dado:
// tudo vem da tabela central_chaves, que só abre para o dono. A chave aparece uma vez e o banco guarda só o resumo.
(function () {
  'use strict';
  let chaves, nova = '', erro = '';
  const URL_MCP = 'https://alexandrewang.vercel.app/api/central-mcp';
  const PEDIDO = 'Todos os dias, às 8h, às 13h e às 19h, use a ferramenta tarefas_de_hoje e me cobre o que ainda não foi feito, em uma mensagem curta. Se vier folga, não cobre.';
  function tela({ h, bt, sb, st, desenha }) {
    const le = async () => { const r = await sb.from('central_chaves').select('id,nome,criada_em,usada_em').order('criada_em'); erro = r.error ? 'Não consegui ler as conexões. Confira a internet.' : ''; chaves = r.data || []; desenha(); };
    if (chaves === undefined && navigator.onLine !== false) { chaves = null; le(); }
    const copia = (t, ok) => navigator.clipboard.writeText(t).then(() => st(ok), () => st('Não copiou. Selecione o texto e copie.'));
    const cria = async () => {
      const nome = document.getElementById('cxN').value.trim().slice(0, 60) || 'Instinct';
      const b = crypto.getRandomValues(new Uint8Array(32)), k = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)))].map(x => x.toString(16).padStart(2, '0')).join('');
      const r = await sb.from('central_chaves').insert({ nome, hash });
      if (r.error) return st('Não criou a chave. Tente de novo.');
      nova = k; await le();
    };
    const data = d => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    return h('section', { id: 'conexao' }, h('h2', null, 'Ligar outra IA'),
      h('p', null, 'Ela lê as tarefas de hoje e o que já foi feito, para te cobrar. Não marca nem muda nada. Saúde, dinheiro e processo seletivo ficam de fora.'),
      h('p', null, 'Endereço (MCP): ', h('span', { id: 'cxU' }, URL_MCP), ' ', bt('Copiar', () => copia(URL_MCP, 'Endereço copiado.'), 'lk')),
      nova ? h('div', null, h('p', null, h('b', null, 'Copie a chave agora: ela só aparece esta vez.')), h('p', { id: 'cxK' }, nova), h('div.row', null, bt('Copiar chave', () => copia(nova, 'Chave copiada.')), bt('Já copiei', () => { nova = ''; desenha(); }, 'q')))
        : h('div.row', null, h('input', { type: 'text', id: 'cxN', maxlength: 60, autocomplete: 'off', 'aria-label': 'Nome da IA', placeholder: 'Nome da IA, como Instinct' }), bt('Criar chave', cria, 'p', { id: 'cxC' })),
      h('p', null, 'Na outra IA, a chave vai como "Bearer" no cabeçalho Authorization. Depois peça: ', bt('Copiar o pedido', () => copia(PEDIDO, 'Pedido copiado.'), 'lk')),
      erro && h('p', { role: 'alert' }, erro),
      (chaves || []).length > 0 && h('ul', null, chaves.map(c => h('li', null, h('b', null, c.nome), ' ', h('span.g', null, c.usada_em ? 'leu em ' + data(c.usada_em) : 'ainda não leu'), ' ', bt('Desligar', async () => { const r = await sb.from('central_chaves').delete().eq('id', c.id); st(r.error ? 'Não consegui desligar.' : 'Acesso cortado.'); await le(); }, 'lk')))));
  }
  window.CentralConexao = { tela };
})();
