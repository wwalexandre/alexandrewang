// Inglês britânico do dia a dia (/ingles, Praticar, Dia a dia): ouvir, entender, falar e conferir a pronúncia.
// Conteúdo geral de estudo, escrito para este site. Nenhum dado pessoal.
(function () {
  'use strict';
  // [id, nome, frases [inglês, português, dica opcional]]
  const SIT = [
    ['imig', 'Chegar no aeroporto', [
      ['What’s the purpose of your visit?', 'Qual é o motivo da sua visita?', 'Quem pergunta é o agente. Responda curto: "I’m here on holiday."'],
      ['I’m here on holiday for two weeks.', 'Estou de férias por duas semanas.', 'Férias é "holiday". "Vacation" é americano.'],
      ['Where will you be staying?', 'Onde você vai ficar?'],
      ['I’m staying at a hotel near King’s Cross.', 'Vou ficar num hotel perto de King’s Cross.'],
      ['Here’s my return ticket.', 'Aqui está a minha passagem de volta.', '"Return ticket" é ida e volta. Só ida é "single".'],
      ['Could you tell me where the baggage reclaim is?', 'Pode me dizer onde fica a esteira de bagagem?'],
      ['My suitcase hasn’t turned up.', 'A minha mala não apareceu.'],
      ['Is there a cash machine around here?', 'Tem um caixa eletrônico por aqui?', 'Eles dizem "cash machine" ou "cashpoint".']]],
    ['metro', 'Metrô, trem e ônibus', [
      ['Which line do I need for Victoria?', 'Qual linha eu pego para Victoria?'],
      ['Is this the right platform for Oxford Circus?', 'Esta é a plataforma certa para Oxford Circus?'],
      ['Mind the gap between the train and the platform.', 'Cuidado com o vão entre o trem e a plataforma.', 'É o aviso que você vai ouvir o dia todo.'],
      ['Do I need to change trains?', 'Preciso trocar de trem?'],
      ['You need to tap in and tap out.', 'Você precisa encostar o cartão na entrada e na saída.'],
      ['There’s a delay on the Central line.', 'Há um atraso na linha Central.'],
      ['Could I have a return to Edinburgh, please?', 'Uma passagem de ida e volta para Edimburgo, por favor?', 'Edinburgh soa "é-din-bra", sem o "burgo".'],
      ['Excuse me, is anyone sitting here?', 'Com licença, tem alguém sentado aqui?']]],
    ['cafe', 'Café, pub e restaurante', [
      ['Can I get a flat white to take away, please?', 'Pode me ver um flat white para levar?', 'Para levar é "take away". "To go" é americano.'],
      ['Eat in or take away?', 'Vai comer aqui ou levar?'],
      ['Have you got a table for two?', 'Tem mesa para dois?', '"Have you got" é o jeito mais comum de perguntar se tem.'],
      ['Could we have the bill, please?', 'Pode trazer a conta, por favor?', 'Conta é "bill". "Check" é americano.'],
      ['Is service included?', 'O serviço está incluso?'],
      ['I’ll have the fish and chips, please.', 'Vou querer o peixe com batata frita.', '"Chips" é batata frita. A de pacote é "crisps".'],
      ['Does this contain nuts?', 'Isto contém castanhas?'],
      ['It’s my round. What are you having?', 'Esta rodada é minha. O que você vai beber?', 'No pub, cada um paga uma rodada para o grupo.']]],
    ['loja', 'Mercado e loja', [
      ['Are you in the queue?', 'Você está na fila?', '"Queue" soa como a letra Q. Furar fila é grave por lá.'],
      ['Do you need a bag?', 'Precisa de sacola?'],
      ['Have you got this in a medium?', 'Tem este no tamanho médio?'],
      ['Where are the fitting rooms?', 'Onde ficam os provadores?'],
      ['I’m just looking, thanks.', 'Estou só olhando, obrigado.'],
      ['Can I pay by card?', 'Posso pagar no cartão?'],
      ['I’d like to return this, please. Here’s the receipt.', 'Quero devolver isto, por favor. Aqui está o recibo.', 'O "p" de "receipt" não se fala: "ri-ssít".'],
      ['Which aisle is the bread in?', 'Em qual corredor fica o pão?', '"Aisle" soa "áil". O "s" não se fala.']]],
    ['saude', 'Farmácia e saúde', [
      ['Is there a chemist nearby?', 'Tem uma farmácia por perto?', 'Farmácia é "chemist" ou "pharmacy". "Drugstore" é americano.'],
      ['I’ve got a sore throat.', 'Estou com dor de garganta.'],
      ['Have you got anything for a headache?', 'Tem alguma coisa para dor de cabeça?'],
      ['I’m allergic to penicillin.', 'Sou alérgico a penicilina.'],
      ['How often should I take it?', 'De quanto em quanto tempo devo tomar?'],
      ['Twice a day, after meals.', 'Duas vezes por dia, depois das refeições.'],
      ['I feel a bit under the weather.', 'Estou me sentindo meio mal.', 'Expressão comum para "não estou muito bem".'],
      ['Where’s the nearest A and E?', 'Onde fica o pronto-socorro mais próximo?', '"A and E" é o pronto-socorro. Emergência: 999.']]],
    ['hotel', 'Hotel e apartamento', [
      ['I’ve got a reservation under Alexandre.', 'Tenho uma reserva em nome de Alexandre.'],
      ['What time is check-out?', 'A que horas é a saída?'],
      ['Is breakfast included?', 'O café da manhã está incluso?'],
      ['The lift is out of order.', 'O elevador está quebrado.', 'Elevador é "lift". "Elevator" é americano.'],
      ['We’re on the first floor.', 'Estamos no primeiro andar.', 'O térreo é "ground floor". O "first floor" fica um andar acima.'],
      ['The heating isn’t working.', 'O aquecimento não está funcionando.'],
      ['Could I leave my luggage here until five?', 'Posso deixar a mala aqui até as cinco?'],
      ['Could we have some extra towels?', 'Pode nos dar mais toalhas?']]],
    ['papo', 'Conversa do dia a dia', [
      ['You all right?', 'Tudo bem?', 'É só um oi. Responda "Yeah, you?" e siga.'],
      ['Not too bad, thanks. You?', 'Tudo certo, obrigado. E você?', '"Not too bad" quer dizer que está bem.'],
      ['Lovely weather today, isn’t it?', 'Tempo lindo hoje, né?'],
      ['What do you do for a living?', 'Com o que você trabalha?'],
      ['Sorry, could you say that again?', 'Desculpa, pode repetir?'],
      ['Sorry, I didn’t catch that.', 'Desculpa, não entendi.', 'Use sem medo. É mais natural que "I don’t understand".'],
      ['Do you fancy a cup of tea?', 'Quer uma xícara de chá?', '"Fancy" é "estar a fim de".'],
      ['Cheers, see you later!', 'Valeu, até mais!', '"Cheers" serve para obrigado, tchau e brinde.']]],
    ['work', 'Trabalho e reunião', [
      ['Shall we get started?', 'Vamos começar?'],
      ['Could you talk me through the numbers?', 'Pode me explicar os números?'],
      ['Let me share my screen.', 'Vou compartilhar a minha tela.'],
      ['Sorry, you’re on mute.', 'Desculpa, seu microfone está desligado.'],
      ['I’ll look into it and get back to you.', 'Vou verificar e te retorno.'],
      ['We’re running behind schedule.', 'Estamos atrasados no cronograma.', 'Muitos britânicos dizem "ché-diul". Os dois jeitos valem.'],
      ['Are you available a fortnight from now?', 'Você tem horário daqui a duas semanas?', '"Fortnight" são 14 dias.'],
      ['That’s quite an interesting point.', 'É um ponto interessante.', 'Cuidado: dito sem ânimo, "quite" pode querer dizer "mais ou menos".']]],
    ['entrev', 'Entrevista com britânico', [
      ['Thanks for joining. Did you find us all right?', 'Obrigado por vir. Foi fácil nos achar?', 'É só para quebrar o gelo. Responda em uma frase.'],
      ['Could you walk me through your CV?', 'Pode me contar o seu currículo?', 'Currículo é "CV", dito "ci-vi".'],
      ['What drew you to this role?', 'O que te atraiu nesta vaga?'],
      ['Tell me about a time you dealt with a difficult stakeholder.', 'Conte de uma vez em que você lidou com uma pessoa difícil do projeto.'],
      ['How do you cope with tight deadlines?', 'Como você lida com prazos apertados?'],
      ['What’s your notice period?', 'Qual é o seu aviso prévio?', 'Diga em dias: "Thirty days."'],
      ['Could I take a moment to think about that?', 'Posso pensar um momento?', 'Ganha tempo e passa calma.'],
      ['When can I expect to hear from you?', 'Quando posso esperar um retorno?']]]
  ];
  // [britânico, americano, português]
  const VOC = [['lift', 'elevator', 'elevador'], ['flat', 'apartment', 'apartamento'], ['queue', 'line', 'fila'], ['the Tube', 'subway', 'metrô'], ['trousers', 'pants', 'calça'], ['pants', 'underwear', 'cueca ou calcinha'], ['chips', 'fries', 'batata frita'], ['crisps', 'chips', 'batata de pacote'], ['bill', 'check', 'conta do restaurante'], ['chemist', 'drugstore', 'farmácia'], ['holiday', 'vacation', 'férias'], ['rubbish', 'trash', 'lixo'], ['mobile', 'cell phone', 'celular'], ['petrol', 'gas', 'gasolina'], ['pavement', 'sidewalk', 'calçada'], ['ground floor', 'first floor', 'térreo'], ['return ticket', 'round trip', 'ida e volta'], ['single ticket', 'one way', 'só ida'], ['takeaway', 'takeout', 'comida para levar'], ['toilet, loo', 'restroom', 'banheiro'], ['fortnight', 'two weeks', 'duas semanas'], ['timetable', 'schedule', 'tabela de horários'], ['postcode', 'zip code', 'CEP'], ['trolley', 'cart', 'carrinho'], ['jumper', 'sweater', 'blusa de lã'], ['car park', 'parking lot', 'estacionamento'], ['plaster', 'band-aid', 'curativo'], ['tap', 'faucet', 'torneira']];
  // [regra, explicação, palavras]
  const SOM = [
    ['O R do fim quase some', 'Depois de vogal, o R não se fala: a vogal só fica mais longa.', ['car', 'water', 'sister', 'first', 'four o’clock']],
    ['O T é limpo', 'O americano troca o T por um som de D. O britânico fala o T. Na rua, em Londres, ele às vezes vira uma pausa: "wa-er".', ['water', 'better', 'city', 'meeting', 'data']],
    ['O A é longo', 'Em várias palavras o A soa "aa", com a boca aberta. No norte da Inglaterra ele é curto.', ['bath', 'can’t', 'last', 'class', 'ask', 'dance']],
    ['O O é curto e redondo', 'Lábios arredondados, som curto.', ['hot', 'coffee', 'shop', 'job', 'not']],
    ['T e D com U', 'Aparece um "tch" ou "dj" no meio.', ['Tuesday', 'tube', 'student', 'during', 'reduce']],
    ['Mesma palavra, outra pronúncia', 'Escute as duas versões. Se ouvir só uma, a outra parece palavra nova.', ['schedule', 'tomato', 'leisure', 'vitamin', 'privacy', 'advertisement', 'garage', 'herb', 'route']],
    ['Lugares que enganam', 'Metade das letras não se fala.', ['Leicester Square', 'Edinburgh', 'Greenwich', 'Southwark', 'Thames', 'Gloucester Road', 'Tottenham Court Road']]
  ];
  const PASSO = ['Ouvir', 'Falar'];
  // O ditado troca "what's" por "what is" e "two" por "2": as duas formas contam como certas
  const NUM = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 8: 'eight', 10: 'ten', 30: 'thirty' };
  const abreC = w => (w === "can't" || w === 'cannot' ? ['can', 'not'] : w === "won't" ? ['will', 'not'] : w === "let's" ? ['let', 'us'] : w.replace(/n't$/, ' not').replace(/'s$/, ' is').replace(/'re$/, ' are').replace(/'m$/, ' am').replace(/'ve$/, ' have').replace(/'ll$/, ' will').replace(/'d$/, ' would').replace(/'/g, '').split(' ')).filter(Boolean);
  const limpa = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\d+/g, n => ' ' + (NUM[n] || n) + ' ').replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
  // Quais palavras da frase o ditado reconheceu, na ordem (maior sequência em comum)
  function compara(alvo, dito) {
    const pal = limpa(alvo), a = [], dono = []; pal.forEach((w, n) => abreC(w).forEach(x => { a.push(x); dono.push(n); }));
    const b = limpa(dito).flatMap(abreC), t = Array.from({ length: a.length + 1 }, () => new Uint8Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    const falta = new Set(dono); const ok = new Set(); for (let i = 0, j = 0; i < a.length && j < b.length;) { if (a[i] === b[j]) { ok.add(i); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
    for (const n of [...falta]) if (dono.every((d, i) => d !== n || ok.has(i))) falta.delete(n);
    const certas = new Set(pal.map((_, n) => n).filter(n => !falta.has(n)));
    return { a: pal, ok: certas, n: Math.round(certas.size / Math.max(1, pal.length) * 100) };
  }
  function liga(o) {
    const { h, b, fala, voz, para, desenha, salva, hj, doc, avisa } = o;
    let s = null, i = 0, passo = 0, resp = -1, ops = [], dito = '', ouvindo = false, livre = false;
    const feito = id => (doc('d_' + id) || {}).f || {}, nf = id => SIT.find(x => x[0] === id)[2].filter((_, n) => (feito(id)[n] || 0) > 1).length;
    const guarda = v => { const f = { ...feito(s[0]) }; f[i] = Math.max(f[i] || 0, v); salva('d_' + s[0], { f, i, p: passo, d: hj() }); };
    const embaralha = l => l.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    function monta() { const c = s[2]; ops = embaralha([i, ...embaralha(c.map((_, n) => n).filter(n => n !== i)).slice(0, 2)]); resp = -1; dito = ''; ouvindo = false; livre = false; }
    const abre = (x, n, p) => { s = x; i = n || 0; passo = p || 0; monta(); desenha(); scrollTo(0, 0); if (!passo && voz) fala(s[2][i][0], .95); };
    const continua = x => { const d = doc('d_' + x[0]), f = feito(x[0]), n = d && d.i < x[2].length ? (f[d.i] > 1 ? x[2].findIndex((_, k) => (f[k] || 0) < 2) : d.i) : 0; abre(x, Math.max(0, n), d && (f[Math.max(0, n)] || 0) === 1 ? 1 : 0); };
    const sai = () => { para(); voz && voz.stop(); s = null; desenha(); scrollTo(0, 0); };
    function segue() { para(); if (passo < 1) { passo = 1; monta(); desenha(); return; } if (i + 1 < s[2].length) abre(s, i + 1, 0); else { const n = s[1]; sai(); avisa(n + ': terminou as ' + SIT.find(x => x[1] === n)[2].length + ' frases.'); } }
    async function grava() {
      if (ouvindo) { ouvindo = false; o.solta(); desenha(); return; }
      voz && voz.stop(); dito = ''; ouvindo = true; desenha();
      if (!await o.escuta(t => { dito = t; const e = document.getElementById('dto'); if (e) e.textContent = t; })) { ouvindo = false; livre = true; avisa('O microfone não abriu. Fale em voz alta e se avalie.'); desenha(); }
    }
    function exercicio() {
      const f = s[2][i], c = dito && !ouvindo ? compara(f[0], dito) : null, bom = c && c.n >= 80;
      return [h('section.palco', null, h('div.row.ent', null, h('span.g', null, s[1] + ', frase ' + (i + 1) + ' de ' + s[2].length + '. ' + PASSO[passo]), b('Sair', sai)), h('div.bar', null, h('i', { style: 'width:' + (i * 2 + passo) / (s[2].length * 2) * 100 + '%' })),
        !passo ? [h('h1', null, 'O que você ouviu?'), h('div.row.ac', null, b('Ouvir', () => fala(f[0], .95), 'p', { id: 'dOuv' }), b('Ouvir devagar', () => fala(f[0], .7))),
          h('div.dops', null, ops.map(n => b(s[2][n][1], () => { if (resp >= 0) return; resp = n; guarda(1); desenha(); }, resp < 0 ? '' : n === i ? 'certo' : n === resp ? 'errado' : '', { disabled: resp >= 0 && n !== i && n !== resp }))),
          resp >= 0 && [h('p', { role: 'status' }, h('b', null, resp === i ? 'Certo. ' : 'Era outra. '), 'A frase foi:'), h('p.dfr', { lang: 'en' }, f[0]), f[2] && h('p.g', null, f[2]), h('div.row.ac', null, b('Agora falar', segue, 'p', { id: 'dSeg' }))]]
        : [h('h1', { lang: 'en' }, f[0]), h('p', null, f[1]), f[2] && h('p.g', null, f[2]), h('div.row.ac', null, b('Ouvir', () => { para(); fala(f[0], .9); }), o.podeDitar() && !livre ? b(ouvindo ? 'Parei de falar' : dito ? 'Falar de novo' : 'Falar', grava, 'p', { id: 'dFal' }) : b('Falei em voz alta', () => { guarda(2); segue(); }, 'p', { id: 'dFal' })),
          ouvindo && h('p', { role: 'status' }, 'Ouvindo... ', h('span', { id: 'dto', lang: 'en' }, dito)),
          c && h('section.cx', { role: 'status' }, h('h3', null, bom ? 'Deu para entender' : 'Quase. Repita as palavras marcadas'), h('p.dfr', { lang: 'en' }, c.a.map((w, n) => h(c.ok.has(n) ? 'span' : 'mark', null, w + ' '))), h('p.g', null, 'O celular entendeu ' + c.ok.size + ' de ' + c.a.length + ' palavras. Ele mede se você foi entendido, não o sotaque.'),
            !bom && h('div.row', null, c.a.map((w, n) => !c.ok.has(n) && b(w, () => fala(w, .7), '', { lang: 'en', 'aria-label': 'Ouvir ' + w }))), h('div.row.ac', null, b(i + 1 < s[2].length ? 'Próxima frase' : 'Terminar', () => { guarda(2); segue(); }, bom ? 'p' : '', { id: 'dSeg' })))])];
    }
    const par = (t, uk, us) => h('div.lin', null, h('div', null, t), h('div.row', null, b('Britânico', () => fala(uk, .85, 'gb'), '', { 'aria-label': 'Ouvir em inglês britânico: ' + uk }), b('Americano', () => fala(us, .85, 'us'), '', { 'aria-label': 'Ouvir em inglês americano: ' + us })));
    function lista() {
      const an = SIT.map(x => [x, doc('d_' + x[0])]).filter(x => x[1] && nf(x[0][0]) < x[0][2].length).sort((x, y) => (y[1].em || 0) - (x[1].em || 0))[0], prox = an ? an[0] : SIT.find(x => nf(x[0]) < x[2].length);
      return [h('section.palco', null, h('h1', null, 'Inglês britânico do dia a dia'), h('p', null, 'Você ouve a frase, escolhe o que ela quer dizer e depois fala. Cada situação tem 8 frases, cerca de 6 minutos.'), !voz && h('p.not', null, 'Este navegador não tem voz. Abra no Safari do iPhone, no Chrome ou no Edge.'), voz && o.semBritanica() && h('p.not', null, 'Este aparelho não tem voz britânica instalada, então a voz sai em outro sotaque. No iPhone: Ajustes, Acessibilidade, Conteúdo Falado, Vozes, Inglês (Reino Unido).'), prox && voz && h('div.row.ac', null, b((an ? 'Continuar: ' : 'Começar: ') + prox[1], () => continua(prox), 'p', { id: 'dIni' }))),
        h('section', null, h('h2', null, 'Situações'), SIT.map(x => h('div.lin', null, h('div', null, b(x[1], () => continua(x), 'q', { disabled: !voz }), h('p.g', null, nf(x[0]) + ' de ' + x[2].length + ' frases faladas')), h('div.bar', { style: 'width:84px', role: 'img', 'aria-label': nf(x[0]) + ' de ' + x[2].length }, h('i', { style: 'width:' + nf(x[0]) / x[2].length * 100 + '%' }))))),
        h('section', null, h('h2', null, 'Sons que mudam'), h('p.g', null, 'Ouça as duas versões e repita a britânica.'), SOM.map(x => h('details', null, h('summary', null, x[0]), h('p', null, x[1]), x[2].map(w => par(h('b', { lang: 'en' }, w), w, w))))),
        h('section', null, h('h2', null, 'Palavras diferentes'), h('details', null, h('summary', null, 'Ver as ' + VOC.length + ' palavras'), VOC.map(v => par([h('b', { lang: 'en' }, v[0]), h('p.g', null, v[2] + '. Nos Estados Unidos: ' + v[1])], v[0], v[1]))))];
    }
    return { tela: () => (s ? exercicio() : lista()), fecha: () => { s = null; }, texto: () => dito };
  }
  window.InglesDia = { liga, compara, SIT };
})();
