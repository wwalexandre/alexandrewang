// Links de acesso: o dono escolhe o que cada pessoa vê, copia o link e desliga quando quiser.
// Vai para o banco só uma cópia do que foi escolhido (central_links). A chave fica depois do # e não aparece em registro de servidor.
(() => {
  'use strict';
  const CAM = { londres: '/londres/#ver=', treinos: '/treinos/#ver=', central: '/ver/#ver=' };
  const nova = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_');
  const daUrl = () => (/^#ver=([A-Za-z0-9_-]{32,64})$/.exec(location.hash) || [])[1] || '';
  const abre = async (sb, chave) => { const { data, error } = await sb.rpc('abrir_link', { p_chave: chave }); if (error) throw error; return data; };
  // cfg: { sb, tipo, partes: [[id, nome, aviso]], padrao: [ids], monta(partes) => dados, h, bt, muda() }
  function dono(cfg) {
    const { sb, tipo, partes, monta, h, bt, muda } = cfg, nomeDe = Object.fromEntries(partes.map(x => [x[0], x[1]]));
    let L = null, msg = '', edita = '', apaga = '', nome = '', esc = new Set(cfg.padrao), prazo = '90', ocupado = false;
    const tab = () => sb.from('central_links'), url = x => location.origin + CAM[tipo] + x.chave;
    const br = t => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
    async function carrega() {
      try {
        const { data, error } = await tab().select('id,chave,nome,partes,dados,ativo,vence_em,aberturas,aberto_em,votos').eq('tipo', tipo).order('criado_em'); if (error) throw error; L = data;
        // Quem recebeu o link vê sempre a versão de agora: a cópia é refeita quando o dono abre a página.
        for (const x of L) if (x.ativo) { const n = monta(x.partes); if (JSON.stringify(ord(n)) !== JSON.stringify(ord(x.dados))) { const r = await tab().update({ dados: n, atualizado_em: new Date().toISOString() }).eq('id', x.id); if (!r.error) x.dados = n; } }
      } catch (e) { msg = 'Não consegui ler os links. Confira a internet.'; }
      muda();
    }
    const ord = v => Array.isArray(v) ? v.map(ord) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((a, k) => { if (v[k] !== undefined) a[k] = ord(v[k]); return a; }, {}) : v;
    const faz = async (f, ok) => { if (ocupado) return; ocupado = true; msg = ''; try { const { error } = await f(); if (error) throw error; msg = ok; } catch (e) { msg = 'Não deu certo. Confira a internet e tente de novo.'; } ocupado = false; await carrega(); };
    const copia = async x => { try { await navigator.clipboard.writeText(url(x)); msg = 'Link de ' + x.nome + ' copiado. Agora é só colar na conversa.'; } catch (e) { msg = 'Copie daqui: ' + url(x); } muda(); };
    const vence = () => prazo === '0' ? null : new Date(Date.now() + prazo * 864e5).toISOString();
    const cria = () => { const n = nome.trim(); if (!n) { msg = 'Escreva para quem é o link.'; muda(); return; } if (!esc.size) { msg = 'Escolha pelo menos uma parte.'; muda(); return; } const p = partes.map(x => x[0]).filter(k => esc.has(k)); nome = ''; const cx = document.getElementById('lkn'); cx.value = cx.defaultValue = ''; faz(() => tab().insert({ chave: nova(), tipo, nome: n.slice(0, 60), partes: p, dados: monta(p), vence_em: vence() }), 'Link criado para ' + n + '. Copie e mande quando quiser.'); };
    const caixas = (id, tem, troca) => h('div.lkp', null, partes.map(([k, n, av]) => h('label', null, h('input', { type: 'checkbox', id: id + k, checked: tem(k), change: () => troca(k) }), h('span', null, h('b', null, n), av && h('small', null, av)))));
    const caiu = x => !x.ativo || (x.vence_em && new Date(x.vence_em) < new Date());
    function painel() {
      if (!L && !ocupado) { ocupado = true; carrega().finally(() => { ocupado = false; }); }
      return h('div.lks', null, msg && h('p.lkm', { role: 'status' }, msg),
        L && L.length > 0 && h('ul.lkl', null, L.map(x => h('li' + (caiu(x) ? '.off' : ''), null, h('div', null, h('h3', null, x.nome), h('p', null, caiu(x) ? (x.ativo ? 'Venceu em ' + br(x.vence_em) + '. ' : 'Desligado. ') : '', 'Vê: ' + (x.partes.map(k => nomeDe[k] || k).join(', ') || 'nada') + '.'), h('p.g', null, x.aberturas ? 'Aberto ' + x.aberturas + (x.aberturas === 1 ? ' vez' : ' vezes') + ', a última em ' + br(x.aberto_em) + '.' : 'Ainda não foi aberto.', !caiu(x) && x.vence_em ? ' Vale até ' + br(x.vence_em) + '.' : '')),
          h('div.row', null, !caiu(x) && bt('Copiar link', () => copia(x), '', { id: 'lc' + x.id }), !caiu(x) && h('a.b.q', { href: url(x), target: '_blank', rel: 'noopener' }, 'Ver como a pessoa vê'), bt(edita === x.id ? 'Pronto' : 'Mudar o que mostra', () => { edita = edita === x.id ? '' : x.id; muda(); }, 'q', { id: 'le' + x.id, 'aria-expanded': String(edita === x.id) }),
            bt(caiu(x) ? 'Ligar de novo' : 'Desligar', () => faz(() => tab().update(caiu(x) ? { ativo: true, vence_em: null } : { ativo: false }).eq('id', x.id), caiu(x) ? 'Link ligado de novo, sem prazo.' : 'Desligado. Quem abrir não vê mais nada.'), 'q', { id: 'ld' + x.id }),
            apaga === x.id ? [bt(Object.keys(x.votos || {}).length ? 'Apagar mesmo, com os votos' : 'Apagar mesmo', () => { apaga = ''; faz(() => tab().delete().eq('id', x.id), 'Link apagado.'); }, 'q', { id: 'la' + x.id }), bt('Não', () => { apaga = ''; muda(); }, 'lk')] : bt('Apagar', () => { apaga = x.id; muda(); }, 'lk', { id: 'la' + x.id, 'aria-label': 'Apagar o link de ' + x.nome })),
          edita === x.id && caixas('lx' + x.id, k => x.partes.includes(k), k => { const p = partes.map(y => y[0]).filter(y => (y === k) !== x.partes.includes(y)); x.partes = p; faz(() => tab().update({ partes: p, dados: monta(p), atualizado_em: new Date().toISOString() }).eq('id', x.id), 'Pronto. A pessoa já vê a mudança ao abrir de novo.'); })))),
        h('div.lkn', null, h('h3', null, 'Criar um link'), h('label', { for: 'lkn' }, 'Para quem é'), h('input', { type: 'text', id: 'lkn', maxlength: 60, autocomplete: 'off', value: nome, change: e => { nome = e.target.value; } }),
          h('p', null, h('b', null, 'O que essa pessoa vê')), caixas('ln', k => esc.has(k), k => { if (esc.has(k)) esc.delete(k); else esc.add(k); }),
          h('label', { for: 'lkv' }, 'Vale por'), h('select', { id: 'lkv', change: e => { prazo = e.target.value; } }, [['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias'], ['0', 'Sem prazo']].map(([v, t]) => h('option', { value: v, selected: v === prazo }, t))),
          bt('Criar link', () => { nome = document.getElementById('lkn').value; cria(); }, '', { id: 'lkc' })),
        h('p.g', null, 'Quem tem o link abre sem senha e só olha' + (nomeDe.votar ? '. A única coisa que dá para mudar é o próprio voto, se você marcar essa parte' : ': não muda nada') + '. Se repassarem, outra pessoa também abre, então ponha só o que pode circular.'));
    }
    // Votos de cada link com a parte "votar". null enquanto não leu do banco.
    const votos = () => L && L.filter(x => x.partes.includes('votar')).map(x => ({ id: x.id, nome: x.nome, f: x.votos || {} }));
    return { painel, atualiza: carrega, votos };
  }
  window.Links = { daUrl, abre, dono };
})();
