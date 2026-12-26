// node tests/agenda.mjs : confere a leitura da agenda (repetição, exceção, fuso, dia inteiro)
import { createRequire } from 'node:module';
const { ler, junta, enderecos } = createRequire(import.meta.url)('../api/agenda.js');
const ev = (...l) => 'BEGIN:VEVENT\r\n' + l.join('\r\n') + '\r\nEND:VEVENT\r\n';
const SP = ';TZID=America/Sao_Paulo:';
const ics = 'BEGIN:VCALENDAR\r\n'
  + ev('UID:a', 'DTSTART:20270111T130000Z', 'DTEND:20270111T140000Z', 'SUMMARY:Reuni\r\n ão\\, sala 2')
  + ev('UID:b', 'DTSTART' + SP + '20270104T190000', 'DTEND' + SP + '20270104T210000', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270121T025959Z', 'EXDATE' + SP + '20270106T190000', 'SUMMARY:Aula', 'BEGIN:VALARM', 'SUMMARY:lixo', 'END:VALARM')
  + ev('UID:b', 'RECURRENCE-ID' + SP + '20270111T190000', 'DTSTART' + SP + '20270112T200000', 'DTEND' + SP + '20270112T210000', 'SUMMARY:Aula mudou')
  + ev('UID:c', 'DTSTART;VALUE=DATE:20270206', 'DTEND;VALUE=DATE:20270210', 'SUMMARY:Viagem', 'TRANSP:TRANSPARENT')
  + ev('UID:d', 'DTSTART;VALUE=DATE:20200115', 'RRULE:FREQ=YEARLY', 'SUMMARY:Aniversário')
  + ev('UID:e', 'DTSTART' + SP + '20261201T080000', 'DTEND' + SP + '20261201T090000', 'RRULE:FREQ=MONTHLY;BYDAY=-1FR;COUNT=3', 'SUMMARY:Fechamento')
  + ev('UID:f', 'DTSTART' + SP + '20270113T100000', 'STATUS:CANCELLED', 'SUMMARY:Cancelado')
  + ev('UID:g', 'DTSTART' + SP + '20270114T230000', 'DTEND' + SP + '20270115T010000', 'SUMMARY:Vira o dia') + 'END:VCALENDAR';
const r = ler(ics, Date.UTC(2027, 0, 1), Date.UTC(2027, 2, 1)).map(x => [x.d, x.h || '', x.a || '', x.f, x.t].join(' '));
const quer = ['2027-01-04 19:00 21:00 2027-01-04 Aula', '2027-01-11 10:00 11:00 2027-01-11 Reunião, sala 2', '2027-01-12 20:00 21:00 2027-01-12 Aula mudou', '2027-01-13 19:00 21:00 2027-01-13 Aula', '2027-01-14 23:00 01:00 2027-01-15 Vira o dia', '2027-01-15   2027-01-15 Aniversário', '2027-01-18 19:00 21:00 2027-01-18 Aula', '2027-01-20 19:00 21:00 2027-01-20 Aula', '2027-01-29 08:00 09:00 2027-01-29 Fechamento', '2027-02-06   2027-02-09 Viagem', '2027-02-26 08:00 09:00 2027-02-26 Fechamento'];
const falta = quer.filter(x => !r.includes(x)), sobra = r.filter(x => !quer.includes(x));
if (falta.length || sobra.length) { console.log({ falta, sobra }); process.exit(1); }
console.log('Agenda: tudo certo (' + r.length + ' eventos).');
// Duas agendas: o mesmo compromisso aparece uma vez, e o que tem nome vence o "Ocupado"
const E = (t, h) => ({ t, d: '2027-01-04', f: '2027-01-04', h, a: '10:00' });
const j = junta([[E('Entrevista Alfa', '09:00'), E('Busy', '08:00')], [E('Entrevista com a Alfa', '09:00'), E('Dentista', '08:00'), E('Almoço', '09:00')]]).map(x => x.h + ' ' + x.t).join('|');
const ok2 = j === '08:00 Dentista|09:00 Entrevista Alfa|09:00 Almoço' && enderecos({ u: 'a' }).length === 1 && enderecos({ l: [{ u: 'a' }, { u: 'b' }, null] }).length === 2 && !enderecos({ u: '' }).length;
if (!ok2) { console.log('junta', j); process.exit(1); }
console.log('Duas agendas: tudo certo.');
