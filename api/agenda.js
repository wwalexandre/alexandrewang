// Função da Vercel da Minha Central: lê e junta as agendas do Google do dono do site (até 4 e-mails).
//
// 1. exige a sessão do painel (token do Supabase). Quem decide se a pessoa é o admin é o banco:
//    o endereço da agenda fica em central_docs, que só abre com is_admin();
// 2. só busca no endereço secreto do Google Agenda, em formato iCal, e não segue redirecionamento;
// 3. devolve só título, horário, dia inteiro e se ocupa. Nada é gravado nem escrito em log.

const SB_URL = 'https://apezjjrpvlglaawvhqoo.supabase.co';
const SB_KEY = 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J';
const FUSO = 'America/Sao_Paulo';
const ENDERECO = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[A-Za-z0-9._%@+-]+\/private-[A-Za-z0-9]+\/basic\.ics$/;
const DIA = 864e5;
const MAX_BYTES = 12e6;

const formatos = new Map();
// Quantos ms o fuso está à frente do UTC naquele instante
function desvio(ms, fuso) {
  if (!formatos.has(fuso)) formatos.set(fuso, new Intl.DateTimeFormat('en-US', { timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  const p = Object.fromEntries(formatos.get(fuso).formatToParts(ms).map(x => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}
const paraUtc = (local, fuso) => local - desvio(local - desvio(local, fuso), fuso);

// Data do iCal: { l: relógio local tratado como UTC, dia: dia inteiro, fuso }
function data(valor, par) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z)?)?$/.exec(valor.trim());
  if (!m) return null;
  const l = Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  let fuso = m[7] ? 'UTC' : (/TZID="?([^;:"]+)/.exec(par) || [])[1] || FUSO;
  try { desvio(0, fuso); } catch (e) { fuso = FUSO; }
  return { l, dia: !m[4], fuso };
}
const instante = d => (d.dia ? d.l : paraUtc(d.l, d.fuso));

function duracao(t) {
  const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(t || '');
  return m ? ((+(m[1] || 0) * 7 + +(m[2] || 0)) * 24 * 36e5 + +(m[3] || 0) * 36e5 + +(m[4] || 0) * 6e4 + +(m[5] || 0) * 1e3) : 0;
}

const SEM = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
// Repetições no relógio local do evento, até o limite. Cobre diária, semanal, mensal e anual.
function repete(ini, regra, limite) {
  const r = Object.fromEntries(regra.split(';').map(x => x.split('=')));
  const passo = Math.max(1, +r.INTERVAL || 1), total = +r.COUNT || Infinity, o = [], d0 = new Date(ini.l);
  const hora = ini.l % DIA, dia0 = ini.l - hora;
  let ate = limite;
  if (r.UNTIL) { const u = data(r.UNTIL, ''); if (u) ate = Math.min(ate, u.dia ? u.l + DIA - 1 : u.fuso === 'UTC' && !ini.dia ? u.l + desvio(u.l, ini.fuso) : u.l); }
  const por = (r.BYDAY || '').split(',').filter(Boolean).map(x => { const m = /^([+-]?\d+)?(\w\w)$/.exec(x); return m && [+m[1] || 0, SEM.indexOf(m[2])]; }).filter(Boolean);
  const pos = l => { if (l < ini.l) return true; if (l > ate || o.length >= total) return false; o.push(l); return true; };
  for (let i = 0; i < 6000; i++) {
    let c = [];
    if (r.FREQ === 'DAILY') { const l = dia0 + i * passo * DIA; if (l > ate) break; c = !por.length || por.some(p => p[1] === new Date(l).getUTCDay()) ? [l] : []; }
    else if (r.FREQ === 'WEEKLY') {
      const s = dia0 - ((d0.getUTCDay() + 6) % 7) * DIA + i * passo * 7 * DIA; if (s > ate) break;
      c = (por.length ? por.map(p => p[1]) : [d0.getUTCDay()]).map(x => s + ((x + 6) % 7) * DIA).sort((a, b) => a - b);
    } else if (r.FREQ === 'MONTHLY' || r.FREQ === 'YEARLY') {
      const m = r.FREQ === 'MONTHLY' ? d0.getUTCMonth() + i * passo : (r.BYMONTH ? +r.BYMONTH - 1 : d0.getUTCMonth()), a = d0.getUTCFullYear() + (r.FREQ === 'YEARLY' ? i * passo : 0);
      const p1 = Date.UTC(a, m, 1), n = new Date(Date.UTC(a, m + 1, 0)).getUTCDate(); if (p1 > ate) break;
      if (por.length) for (const [k, w] of por) {
        const l = []; for (let d = 1; d <= n; d++) if (new Date(p1 + (d - 1) * DIA).getUTCDay() === w) l.push(p1 + (d - 1) * DIA);
        c.push(...(k > 0 ? [l[k - 1]] : k < 0 ? [l[l.length + k]] : l));
      } else for (const x of (r.BYMONTHDAY ? r.BYMONTHDAY.split(',').map(Number) : [d0.getUTCDate()])) { const d = x < 0 ? n + x + 1 : x; if (d >= 1 && d <= n) c.push(p1 + (d - 1) * DIA); }
      c = c.filter(x => x !== undefined).sort((a, b) => a - b);
    } else return [ini.l];
    if (!c.every(l => pos(l + hora))) break;
  }
  return o;
}

function ler(ics, de, ate) {
  const linhas = ics.replace(/\r?\n[ \t]/g, '').split(/\r?\n/), evs = [];
  let e = null, dentro = 0;
  for (const s of linhas) {
    if (s === 'BEGIN:VEVENT') { e = { ex: [] }; dentro = 0; continue; }
    if (!e) continue;
    if (s === 'END:VEVENT') { if (e.ini) evs.push(e); e = null; continue; }
    if (s.startsWith('BEGIN:')) { dentro++; continue; }
    if (s.startsWith('END:')) { dentro--; continue; }
    if (dentro) continue;
    const m = /^([A-Z-]+)((?:;[^:"]*(?:"[^"]*")?[^:"]*)*):(.*)$/.exec(s); if (!m) continue;
    const [, k, par, v] = m;
    if (k === 'DTSTART') e.ini = data(v, par);
    else if (k === 'DTEND') e.fim = data(v, par);
    else if (k === 'DURATION') e.dur = duracao(v);
    else if (k === 'RRULE') e.regra = v;
    else if (k === 'EXDATE') v.split(',').forEach(x => { const d = data(x, par); if (d) e.ex.push(instante(d)); });
    else if (k === 'RECURRENCE-ID') e.troca = data(v, par);
    else if (k === 'UID') e.uid = v;
    else if (k === 'STATUS') e.status = v;
    else if (k === 'TRANSP') e.livre = v === 'TRANSPARENT';
    else if (k === 'SUMMARY') e.t = v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').slice(0, 160);
  }
  const trocados = new Map();
  for (const x of evs) if (x.troca) trocados.set(x.uid, (trocados.get(x.uid) || new Set()).add(instante(x.troca)));
  const o = [], iso = ms => new Date(ms).toISOString();
  for (const x of evs) {
    if (x.status === 'CANCELLED') continue;
    const i0 = instante(x.ini), tam = x.fim ? instante(x.fim) - i0 : x.dur || (x.ini.dia ? DIA : 0);
    const locais = x.regra && !x.troca ? repete(x.ini, x.regra, ate + DIA) : [x.ini.l];
    for (const l of locais) {
      const i = x.ini.dia ? l : paraUtc(l, x.ini.fuso);
      if (i + Math.max(tam, 1) <= de || i >= ate) continue;
      if (!x.troca && x.regra && (x.ex.includes(i) || (trocados.get(x.uid) || new Set()).has(i))) continue;
      const loc = ms => iso(x.ini.dia ? ms : ms + desvio(ms, FUSO));
      o.push(x.ini.dia ? { t: x.t || 'Sem título', d: loc(i).slice(0, 10), f: loc(i + Math.max(tam, DIA) - DIA).slice(0, 10), dia: 1, livre: x.livre ? 1 : 0 }
        : { t: x.t || 'Sem título', d: loc(i).slice(0, 10), f: loc(i + tam).slice(0, 10), h: loc(i).slice(11, 16), a: loc(i + tam).slice(11, 16), livre: x.livre ? 1 : 0 });
    }
  }
  return o.sort((a, b) => ((a.d + (a.h || '')) < (b.d + (b.h || '')) ? -1 : 1)).slice(0, 600);
}

// Junta as agendas em uma lista só. O mesmo compromisso em dois e-mails aparece uma vez.
const pal = t => new Set(String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(x => x.length > 2));
const VAGO = /^(busy|ocupad[oa]|sem t[íi]tulo|compromisso( do outro e-mail)?)$/i;
function junta(listas) {
  const o = [];
  listas.forEach((l, c) => l.forEach(e => {
    const igual = o.find(x => x.c !== c && x.d === e.d && x.f === e.f && x.h === e.h && x.a === e.a && (VAGO.test(x.t) || VAGO.test(e.t) || [...pal(e.t)].some(p => pal(x.t).has(p))));
    if (!igual) o.push({ ...e, c }); else if (VAGO.test(igual.t) && !VAGO.test(e.t)) igual.t = e.t;
  }));
  return o.sort((a, b) => ((a.d + (a.h || '')) < (b.d + (b.h || '')) ? -1 : 1)).slice(0, 900);
}
// Os endereços guardados: o formato novo (lista) ou o antigo (um só)
const enderecos = d => (d && Array.isArray(d.l) ? d.l.map(x => x && x.u) : d && d.u ? [d.u] : []).filter(Boolean).slice(0, 4);
async function busca(u, de, ate) {
  if (typeof u !== 'string' || !ENDERECO.test(u)) return { erro: 'endereco' };
  try {
    const g = await fetch(u, { redirect: 'error', signal: AbortSignal.timeout(9000) });
    if (!g.ok) return { erro: g.status === 404 ? 'endereco' : 'google' };
    const ics = await g.text();
    if (ics.length > MAX_BYTES || !ics.startsWith('BEGIN:VCALENDAR')) return { erro: 'google' };
    return { ev: ler(ics, de, ate) };
  } catch (e) { return { erro: 'google' }; }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erro: 'metodo' });
  const tk = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(req.headers.authorization || '');
  if (!tk) return res.status(401).json({ erro: 'sessao' });
  try {
    const r = await fetch(SB_URL + '/rest/v1/central_docs?id=eq.agenda&select=dados', { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tk[1] }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return res.status(401).json({ erro: 'sessao' });
    const l = await r.json(), us = enderecos(l[0] && l[0].dados);
    if (!us.length) return res.status(404).json({ erro: 'sem-agenda' });
    const hoje = Math.floor((Date.now() + desvio(Date.now(), FUSO)) / DIA) * DIA;
    const rs = await Promise.all(us.map(u => busca(u, hoje - 7 * DIA, hoje + 200 * DIA)));
    // Uma agenda com problema não derruba as outras: a tela diz qual falhou
    if (rs.every(x => x.erro)) return res.status(502).json({ erro: rs[0].erro, cal: rs.map(x => ({ erro: x.erro })) });
    return res.status(200).json({ ev: junta(rs.map(x => x.ev || [])), cal: rs.map(x => (x.erro ? { erro: x.erro } : { n: x.ev.length })) });
  } catch (e) { return res.status(502).json({ erro: 'google' }); }
};
module.exports.ler = ler;
module.exports.junta = junta;
module.exports.enderecos = enderecos;
