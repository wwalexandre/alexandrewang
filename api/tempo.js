// Previsão do tempo de Londres e Edimburgo para a página da viagem, por período do dia.
// Não recebe nada de quem chama: os dois pontos são fixos. Passa por aqui para a página continuar sem falar com site de fora.
// Fonte: Open-Meteo, aberta e sem chave. A resposta fica 3 horas guardada na borda, então quase nunca sai pedido.
const URL_TEMPO = 'https://api.open-meteo.com/v1/forecast?latitude=51.51,55.95&longitude=-0.12,-3.19&hourly=precipitation,precipitation_probability&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FLondon&forecast_days=7';
const HORAS = { m: [8, 12], t: [12, 18], n: [18, 22] };

function resume(r) {
  const o = {};
  r.daily.time.forEach((d, i) => {
    o[d] = { max: Math.round(r.daily.temperature_2m_max[i]), min: Math.round(r.daily.temperature_2m_min[i]) };
    for (const k in HORAS) {
      let p = 0, mm = 0;
      r.hourly.time.forEach((t, j) => {
        const q = +t.slice(11, 13);
        if (t.slice(0, 10) === d && q >= HORAS[k][0] && q < HORAS[k][1]) { p = Math.max(p, r.hourly.precipitation_probability[j] || 0); mm += r.hourly.precipitation[j] || 0; }
      });
      o[d][k] = { p, mm: Math.round(mm * 10) / 10 };
    }
  });
  return o;
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); res.status(405).json({ erro: 'metodo' }); return; }
  try {
    const r = await fetch(URL_TEMPO, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error('fonte');
    const l = (await r.json()).map(resume);
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10800, stale-while-revalidate=43200');
    res.status(200).json({ em: Date.now(), l });
  } catch (e) { res.setHeader('Cache-Control', 'no-store'); res.status(502).json({ erro: 'sem previsão agora' }); }
};
module.exports.resume = resume;
