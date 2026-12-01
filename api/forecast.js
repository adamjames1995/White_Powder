// Forecast relay with a shared CDN cache. The app calls Open-Meteo directly; when that's rate-limited
// or slow it comes here instead, so a mountain fetched by anyone in the last ~30 min is served instantly.
const ALLOWED = ['latitude', 'longitude', 'elevation', 'hourly', 'current', 'models', 'past_days', 'forecast_days', 'wind_speed_unit', 'timezone'];

// ---- ?verify=1 : how well did forecasts made 1 and 3 days ahead match what a SNOTEL station measured? ----
async function getText(url, ms = 15000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal, headers: { 'user-agent': 'WhitePowder/1.0' } }); if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`); return await r.text(); } finally { clearTimeout(t); }
}
async function verify(q) {
  const lat = +q.lat, lon = +q.lon, elevM = +q.elev || null, triplet = String(q.snotel || ''), days = Math.min(30, +q.days || 21);
  if (!/^\d+:[A-Z]{2}:SNTL$/.test(triplet)) throw new Error('snotel triplet required');
  const csv = await getText(`https://wcc.sc.egov.usda.gov/reportGenerator/view_csv/customSingleStationReport/daily/${triplet}%7Cid=%22%22%7Cname/-${days},0/SNWD::value,WTEQ::value,PREC::value`);
  const obs = {};
  for (const line of csv.split('\n')) { const m = line.match(/^(\d{4}-\d{2}-\d{2}),([^,]*),([^,]*),([^,\r]*)/); if (m) obs[m[1]] = { snwd: m[2] === '' ? null : +m[2], wteq: m[3] === '' ? null : +m[3], prec: m[4] === '' ? null : +m[4] }; }
  const vars = ['precipitation', 'snowfall'].flatMap((v) => [`${v}_previous_day1`, `${v}_previous_day3`]);
  const j = JSON.parse(await getText(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}${elevM ? `&elevation=${elevM}` : ''}&hourly=${vars.join(',')}&past_days=${days}&forecast_days=1&timezone=America%2FLos_Angeles&precipitation_unit=inch`));
  const day = {};
  j.hourly.time.forEach((t, i) => { const d = t.slice(0, 10); day[d] ||= Object.fromEntries(vars.map((v) => [v, 0])); for (const v of vars) day[d][v] += j.hourly[v][i] || 0; });
  const rows = [];
  const dates = Object.keys(obs).sort();
  for (let i = 0; i < dates.length - 1; i++) {
    const d = dates[i], a = obs[d], b = obs[dates[i + 1]], f = day[d];
    if (!f || a.prec == null || b.prec == null) continue;
    rows.push({ d, obsWater: +(Math.max(0, b.prec - a.prec)).toFixed(2), obsDepthGain: a.snwd != null && b.snwd != null ? Math.max(0, b.snwd - a.snwd) : null,
      fWater1: +f.precipitation_previous_day1.toFixed(2), fWater3: +f.precipitation_previous_day3.toFixed(2), fSnow1: +(f.snowfall_previous_day1 / 2.54 * 2.54).toFixed(1), fSnow3: +f.snowfall_previous_day3.toFixed(1) });
  }
  const sum = (k) => +rows.reduce((s, r) => s + (r[k] || 0), 0).toFixed(2);
  const wet = rows.filter((r) => r.obsWater >= 0.2), dry = rows.filter((r) => r.obsWater < 0.05);
  const hit = (k) => wet.length ? Math.round(100 * wet.filter((r) => r[k] >= 0.1).length / wet.length) : null;
  const falseAlarm = (k) => { const fc = rows.filter((r) => r[k] >= 0.2); return fc.length ? Math.round(100 * fc.filter((r) => r.obsWater < 0.05).length / fc.length) : null; };
  const mae = (k) => rows.length ? +(rows.reduce((s, r) => s + Math.abs(r[k] - r.obsWater), 0) / rows.length).toFixed(2) : null;
  return { station: triplet, days: rows.length, totals: { obsWater: sum('obsWater'), fWater1: sum('fWater1'), fWater3: sum('fWater3'), obsDepthGain: sum('obsDepthGain'), fSnow1In: +(sum('fSnow1') / 2.54).toFixed(1), fSnow3In: +(sum('fSnow3') / 2.54).toFixed(1) },
    wetDays: wet.length, dryDays: dry.length, hitRate1: hit('fWater1'), hitRate3: hit('fWater3'), falseAlarm1: falseAlarm('fWater1'), falseAlarm3: falseAlarm('fWater3'), maeWater1: mae('fWater1'), maeWater3: mae('fWater3'), rows };
}

export default async function handler(req, res) {
  if ('verify' in (req.query || {})) {
    try { res.setHeader('Cache-Control', 's-maxage=3600'); return res.status(200).json(await verify(req.query)); }
    catch (e) { return res.status(502).json({ error: String(e.message || e) }); }
  }
  const q = new URLSearchParams();
  for (const k of ALLOWED) if (req.query[k] != null) q.set(k, String(req.query[k]));
  if (!q.get('latitude') || !q.get('longitude')) return res.status(400).json({ reason: 'latitude/longitude required' });
  if (q.get('latitude').split(',').length > 60) return res.status(400).json({ reason: 'too many points' });
  const key = process.env.OPEN_METEO_KEY;
  const host = key ? 'https://customer-api.open-meteo.com' : 'https://api.open-meteo.com';
  if (key) q.set('apikey', key);
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(`${host}/v1/forecast?${q}`, { signal: ctrl.signal, headers: { 'user-agent': 'WhitePowder/1.0' } });
    const body = await r.text();
    res.setHeader('Content-Type', 'application/json');
    if (!r.ok) { res.setHeader('Cache-Control', 'no-store'); return res.status(r.status).send(body); }
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=10800');
    return res.status(200).send(body);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(504).json({ reason: e.name === 'AbortError' ? 'upstream timeout' : String(e.message || e) });
  } finally { clearTimeout(t); }
}
