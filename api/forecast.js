// Forecast relay with a shared CDN cache. The app calls Open-Meteo directly; when that's rate-limited
// or slow it comes here instead, so a mountain fetched by anyone in the last ~30 min is served instantly.
const ALLOWED = ['latitude', 'longitude', 'elevation', 'hourly', 'current', 'models', 'past_days', 'forecast_days', 'wind_speed_unit', 'timezone'];

export default async function handler(req, res) {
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
