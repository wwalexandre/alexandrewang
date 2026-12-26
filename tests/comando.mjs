// O que o Kai entende sem IA e o que ele recusa. Rodar: node tests/comando.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert';
const C = createRequire(import.meta.url)('../assets/js/central-comando.js'), hoje = '2026-12-26';
const D = { dias: [{ d: '2026-12-28', t: [['SQL, capítulo 3: juntar tabelas (15 min)'], ['Databricks Fundamentals (2 h)']] }, { d: '2026-12-29', t: [['Joule: tarefa do dia (1 h)']] }, { d: '2026-12-30', t: [['Joule: tarefa do dia (45 min)']] }], sites: [{ id: 'central', n: 'Central', re: 'central|calendario', url: '/central/', estilo: 'x' }, { id: 'londres', n: 'Londres', re: 'londres', url: '/londres/', estilo: 'y' }, { id: 'perfil', n: 'Perfil', re: 'portfolio', url: 'https://x.y', estilo: 'z' }] };
const o = { D, M: {}, hoje }, le = q => C.le(q, o), d1 = r => r.ops[0].docs[0];
assert.equal(C.data('para sexta', hoje).d, '2027-01-01'); assert.equal(C.data('dia 5', hoje).d, '2027-01-05'); assert.equal(C.data('05/01', hoje).d, '2027-01-05'); assert.equal(C.data('depois de amanhã', hoje).d, '2026-12-28'); assert.equal(C.data('semana que vem', hoje).d, '2026-12-28'); assert.equal(C.data('31/02', hoje), null);
let r = le('Coloca 20 minutos de inglês amanhã'); assert.equal(d1(r)[1].t, 'Inglês (20 min)'); assert.equal(d1(r)[1].d, '2026-12-27');
r = le('Kai, cria a tarefa ligar para o dentista dia 5'); assert.equal(d1(r)[1].t, 'Ligar para o dentista'); assert.equal(d1(r)[1].d, '2027-01-05');
r = le('me lembra de pagar o condomínio'); assert.equal(r.ops.length, 3); assert.equal(r.ops[0].bot, 'Hoje');
r = le('passa o Databricks para sexta'); assert.deepEqual([d1(r)[0], d1(r)[1].d], ['ed_2026-12-28_1', '2027-01-01']);
r = le('já fiz o capítulo 3 de SQL'); assert.deepEqual(d1(r), ['2026-12-28_0', { ok: true, at: hoje }]);
r = le('apaga joule do plano'); assert.equal(r.ops.length, 2, 'duas parecidas: ele escolhe'); assert.equal(d1(r)[1].skip, true);
r = le('https://www.instagram.com/p/ABC/?igsh=xyz&utm_source=a gostei da transição'); assert.equal(d1(r)[1].u, 'https://www.instagram.com/p/ABC/'); assert.equal(d1(r)[1].t, 'gostei da transição'); assert.equal(r.ops[0].bot, 'Central');
r = le('muda a cor dos botões do site de Londres'); assert.equal(d1(r)[1].site, 'londres'); assert.equal(d1(r)[1].st, 'novo');
for (const q of ['O que eu faço agora?', 'como coloco uma atividade?', 'oi', 'javascript:alert(1)', 'mova a montanha', 'Me ajude a escrever a carta para 2027', 'Tenho 15 minutos. O que faço?', 'passa o Databricks para ontem']) assert.equal(le(q), null, q);
// A IA só propõe o que vale; o resto cai fora
const l = C.deIA(['criar | 2026-12-28 | Rever SQL | 20', 'criar | 2020-01-01 | Passado | 5', 'mover | 2026-12-28_1 | 2027-01-02', 'mover | inventado | 2027-01-02', 'constructor | a', 'apagatudo', 'feito | 2026-12-29_0'], o);
assert.equal(l.length, 2, 'até seis linhas lidas, só as válidas'); assert.equal(l[0].docs[0][1].t, 'Rever SQL (20 min)');
assert.deepEqual(C.antes([['tn_1', {}], ['2026-12-28_0', {}], ['mo_01', {}]], {}, hoje), [['tn_1', { del: true, at: hoje }], ['2026-12-28_0', { ok: false, at: hoje }], ['mo_01', { t: '', at: hoje }]]);
assert.equal(C.limpa('javascript:alert(1)'), ''); assert.equal(C.limpa('http://a@b.com'), ''); assert.ok(C.paraIA(D, { site: 'londres', t: 'Mudar a cor', u: 'https://a.b/' }).includes('Mudar a cor'));
console.log('Comando: tudo certo.');
