// Busca na base do assistente (RAG simples, sem serviço de fora).
//
// Antes, cada pergunta mandava o site inteiro para a IA (mais de 120 mil caracteres): a IA
// demorava, estourava o tempo e, com tudo em português, às vezes respondia em português uma
// pergunta em inglês. Agora a base é cortada em trechos de cerca de 1.200 caracteres e cada
// pergunta recebe só os que combinam com ela (pontuação BM25), de preferência no idioma dela,
// mais o índice de projetos e o resumo da página inicial.
//
// O arquivo começa com "_", então a Vercel não o publica como endereço.

const CONHECIMENTO = require('./_conhecimento.js');

const TAM_TRECHO = 1200;     // caracteres por trecho, cortando em fim de linha
const ORCAMENTO = 12000;     // caracteres de trechos por pergunta, fora o índice
const SITE = 'https://alexandrewang.vercel.app';

const normalizar = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Palavras vazias em português e inglês: não ajudam a achar o trecho certo.
const VAZIAS = new Set((
  'a o os as um uma uns umas de do da dos das no na nos nas em por para pra com sem sobre entre e ou que qual quais '
  + 'quem como onde quando porque porque se ja nao sim mais menos muito muita ele ela eles elas dele dela seu sua seus suas '
  + 'meu minha isso isto esse essa este esta aqui ai la tem ter teve foi ser sao era fez faz fazer pode podem voce voces '
  + 'me fale conte diga mostre explique alexandre wang site pagina '
  + 'the an of in on at to for from with without about by and or what which who whom whose how where when why is are was '
  + 'were be been has have had do does did can could would should will his her he him she they them their this that these '
  + 'those there here me tell please show explain give any some more most very also just than then into out its it'
).split(' '));

// Mesma ideia em português e em inglês, para a pergunta em uma língua achar o trecho na outra.
const GRUPOS = [
  'experiencia experience trajetoria career carreira trabalho trabalhou work worked job cargo role empresa empresas company companies emprego',
  'certificacao certificacoes certificado certificados certification certifications certificate certificates curso cursos course courses',
  'conquista conquistas achievement achievements premio premios award awards reconhecimento recognition',
  'formacao education estudou studied study graduacao degree universidade university faculdade college especializacao mba farmacia pharmacy farmaceutico pharmacist',
  'projeto projetos project projects portfolio demo demos',
  'publicacao publicacoes publication publications artigo artigos article articles',
  'estoque estoques inventory stock cobertura coverage',
  'demanda demand previsao forecast forecasting acuracia accuracy acuracidade mape bias wmape fva',
  'planejamento planning plano plan planejar',
  'ferramenta ferramentas tool tools habilidade habilidades skill skills competencia competencias tecnologia tecnologias technology stack',
  'contato contact linkedin falar reach hire contratar',
  'automacao automacoes automation automations automatizar automate',
  'painel paineis dashboard dashboards relatorio relatorios report reports',
  'producao production fabrica factory planta plant capacidade capacity ocupacao utilization',
  'importacao import imports invoice invoices incoterms',
  'ruptura stockout shortage falta',
  'vencimento vencimentos validade expiry expiration lote lotes batch batches',
  'vendas sales comercial commercial sell cliente clientes customer customers',
  'resultado resultados result results impacto impact ganho ganhos savings economia reducao reduction',
  'estudo estudos estudando study studying academia academy aprendendo learning',
  'idioma idiomas language languages ingles english',
  'recente recentes ultimo latest novo new newest',
  'resumo summary perfil profile quem about'
].map(g => g.split(' '));

// Raiz curta: os 5 primeiros caracteres, para "projects" achar "projetos" e "experience" achar "experiência".
const raiz = w => (w.length > 5 ? w.slice(0, 5) : w);

const SINONIMOS = (() => {
  const m = new Map();
  GRUPOS.forEach(g => {
    const raizes = [...new Set(g.map(raiz))];
    raizes.forEach(r => m.set(r, new Set([...(m.get(r) || []), ...raizes])));
  });
  return m;
})();

function termos(t) {
  return normalizar(t).replace(/[^a-z0-9&]+/g, ' ').split(' ')
    .filter(w => w.length >= 2 && !VAZIAS.has(w)).map(raiz);
}

// Corta a base em páginas e as páginas em trechos.
function montarTrechos() {
  const linhas = CONHECIMENTO.split('\n');
  const paginas = [];
  let indice = [];
  let atual = null;
  let modo = '';
  for (const l of linhas) {
    if (l.startsWith('## Índice')) { modo = 'indice'; indice.push(l); continue; }
    if (l.startsWith('## O site e a carreira') || l.startsWith('## The site and the career')) { modo = ''; continue; }
    if (l.startsWith('### Página: ')) {
      atual = { titulo: l.slice(12).split(' | ')[0].trim(), idioma: 'pt', url: '', linhas: [] };
      paginas.push(atual); modo = 'pagina'; continue;
    }
    if (l.startsWith('## Projeto Conferência do Caixa')) {
      atual = { titulo: 'Conferência do Caixa', idioma: 'pt', url: 'https://wwalexandre.github.io/conferencia-caixa/', linhas: [] };
      paginas.push(atual); modo = 'pagina'; continue;
    }
    if (modo === 'indice') { if (l.trim()) indice.push(l); continue; }
    if (modo !== 'pagina' || !atual) continue;
    if (!atual.url && l.startsWith('Endereço: ')) { atual.url = l.slice(10).trim(); continue; }
    if (l.startsWith('Idioma: ') && !atual.linhas.length) { atual.idioma = l.slice(8).trim(); continue; }
    if (l.trim() && l.trim() !== '---') atual.linhas.push(l.trim());
  }
  const trechos = [];
  paginas.forEach((p, ip) => {
    let buf = [];
    let tam = 0;
    let ordem = 0;
    const fechar = () => {
      if (!buf.length) return;
      const texto = buf.join('\n');
      const lista = termos(p.titulo + ' ' + p.titulo + ' ' + texto);
      const freq = new Map();
      lista.forEach(w => freq.set(w, (freq.get(w) || 0) + 1));
      trechos.push({ pagina: ip, url: p.url, titulo: p.titulo, idioma: p.idioma, ordem: ordem++, texto, freq, n: lista.length });
      buf = []; tam = 0;
    };
    p.linhas.forEach(l => {
      if (tam + l.length > TAM_TRECHO && tam > 0) fechar();
      buf.push(l); tam += l.length + 1;
    });
    fechar();
  });
  return { indice: indice.join('\n'), paginas, trechos };
}

const BASE = montarTrechos();
const MEDIA = BASE.trechos.reduce((s, t) => s + t.n, 0) / Math.max(1, BASE.trechos.length);
const DF = (() => {
  const m = new Map();
  BASE.trechos.forEach(t => t.freq.forEach((_, w) => m.set(w, (m.get(w) || 0) + 1)));
  return m;
})();

function bm25(t, consulta) {
  const N = BASE.trechos.length;
  let s = 0;
  consulta.forEach((peso, w) => {
    const f = t.freq.get(w);
    if (!f) return;
    const df = DF.get(w) || 0;
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    s += peso * idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * t.n / MEDIA));
  });
  return s;
}

// Endereço da página gêmea no outro idioma: /x.html <-> /x-en.html, / <-> /en.html.
function caminhoNoIdioma(caminho, idioma) {
  let c = String(caminho || '/').replace(/\/+$/, '') || '/';
  if (c === '/' || c === '/index.html' || c === '/en.html') return idioma === 'en' ? '/en.html' : '/';
  c = c.replace(/-en\.html$/, '.html');
  return idioma === 'en' ? c.replace(/\.html$/, '-en.html') : c;
}
const urlDe = c => SITE + (c === '/' ? '/' : c);

// Escolhe os trechos para uma pergunta. Devolve o texto do material, pronto para a IA.
function buscar(pergunta, { idioma = 'pt', historico = [], caminho = '' } = {}) {
  const consulta = new Map();
  const somar = (texto, peso) => termos(texto).forEach(w => {
    (SINONIMOS.get(w) || [w]).forEach(s => consulta.set(s, Math.max(consulta.get(s) || 0, s === w ? peso : peso * 0.7)));
  });
  // as últimas falas do visitante ajudam em perguntas de continuação ("e o segundo?")
  historico.filter(f => f.de !== 'ia').slice(-2).forEach(f => somar(f.texto, 0.4));
  somar(pergunta, 1);

  const escolhidos = new Map();
  let usado = 0;
  const pegar = t => {
    const chave = t.pagina + ':' + t.ordem;
    if (escolhidos.has(chave) || usado + t.texto.length > ORCAMENTO + 400) return;
    escolhidos.set(chave, t); usado += t.texto.length;
  };

  // 1) o começo da página inicial no idioma da pergunta: resumo de quem ele é
  const casa = urlDe(caminhoNoIdioma('/', idioma));
  BASE.trechos.filter(t => t.url === casa && t.ordem < 2).forEach(pegar);
  // 2) a página onde o visitante está, se for um projeto ou uma publicação
  if (caminho && caminho !== '/' && !/^\/(index|en)\.html$/.test(caminho)) {
    const aqui = urlDe(caminhoNoIdioma(caminho, idioma));
    BASE.trechos.filter(t => t.url === aqui && t.ordem < 3).forEach(pegar);
  }
  // 3) os trechos que mais combinam, com preferência pelo idioma da pergunta
  // Página do site existe nos dois idiomas: usa só a do idioma da pergunta. O que só existe
  // em uma língua (o README da Conferência do Caixa) entra sempre.
  if (consulta.size) {
    BASE.trechos
      .filter(t => t.idioma === idioma || !t.url.startsWith(SITE))
      .map(t => ({ t, s: bm25(t, consulta) }))
      .filter(x => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 14)
      .forEach(x => pegar(x.t));
  }
  // na ordem das páginas, agrupados por página, com o endereço de cada uma
  const lista = [...escolhidos.values()].sort((a, b) => a.pagina - b.pagina || a.ordem - b.ordem);
  const blocos = [];
  let ultima = -1;
  lista.forEach(t => {
    if (t.pagina !== ultima) blocos.push('### ' + t.titulo + '\nEndereço: ' + t.url);
    blocos.push(t.texto);
    ultima = t.pagina;
  });
  return { material: BASE.indice + '\n\n' + blocos.join('\n\n'), trechos: lista };
}

// Idioma de um texto pelas palavras mais comuns. Devolve 'pt', 'en' ou '' se não der para saber.
const PALAVRAS_EN = new Set('the what which who whose does do did is are was were has have his he him about with from for and of in on how where when why can could would should any tell please experience projects project worked work company companies skills tools certifications education his'.split(' '));
const PALAVRAS_PT = new Set('o os as que qual quais quem do da dos das ele dele e em no na com para por sobre como onde quando porque pode fale conte experiencia projetos projeto trabalhou trabalha empresa empresas ferramentas tem ja nao sim voce isso esse essa este esta sao foi certificacoes formacao'.split(' '));
function idiomaDe(texto) {
  const bruto = String(texto || '');
  const p = normalizar(bruto).replace(/[^a-z]+/g, ' ').split(' ').filter(Boolean);
  let en = 0, pt = 0;
  p.forEach(w => { if (PALAVRAS_EN.has(w)) en++; if (PALAVRAS_PT.has(w)) pt++; });
  pt += Math.min(3, (bruto.match(/[ãõçáéíóúâêô]/gi) || []).length);
  if (en === pt) return '';
  return en > pt ? 'en' : 'pt';
}

module.exports = { buscar, idiomaDe, _base: BASE };
