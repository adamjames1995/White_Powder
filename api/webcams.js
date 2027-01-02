// Cams near a mountain, from two kinds of source:
//  · Windy Webcams API v3 (worldwide, includes resort/town cams; needs WINDY_WEBCAMS_KEY; image tokens expire after 10 min)
//  · State/provincial highway cams that need no key: Caltrans (CA), WSDOT (WA), DriveBC (BC)
import { createHash } from 'node:crypto';
import { dist } from '../lib/skiarea.js';
import { RESORTS, CATALOG } from '../lib/resorts.js';
import { redis } from './_redis.js';

const UA = 'WhitePowder/1.0 (personal ski forecast app)';
async function get(url, ms = 8000, headers = {}) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': UA, accept: 'application/json', ...headers } });
    if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}
const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const CA_D = { 2: [40, -124.5, 42.1, -119.9], 3: [38.2, -123.1, 40.5, -119.9], 6: [35.0, -120.8, 37.6, -117.9], 8: [33.4, -118.0, 35.9, -114.1], 9: [35.5, -119.5, 38.7, -117.4], 10: [37.0, -121.6, 38.9, -119.1] };
const inside = (lat, lon, [a, b, c, d]) => lat >= a && lat <= c && lon >= b && lon <= d;

async function windy(lat, lon, km, key) {
  const j = await get(`https://api.windy.com/webcams/api/v3/webcams?nearby=${lat},${lon},${km}&include=images,urls,player,location&limit=20`, 9000, { 'x-windy-api-key': key });
  const fresh = (c) => (c.status == null || c.status === 'active') && (!c.lastUpdatedOn || Date.now() - Date.parse(c.lastUpdatedOn) < 36 * 3600e3);
  return (j.webcams || []).filter(fresh).map((c) => ({
    id: `w${c.webcamId}`, title: c.title, src: 'Windy',
    image: c.images?.current?.preview || c.images?.daylight?.preview,
    link: c.urls?.detail || `https://www.windy.com/webcams/${c.webcamId}`,
    // Timelapse player (v3 returns strings or {available, embed}); fall back to Windy's public player URL so every cam plays in-app.
    // Windy's own timelapse player only. Their "live" links wrap third-party streams (often dead YouTube videos), so we never use them.
    embed: (typeof c.player?.day === 'string' && c.player.day) || (c.player?.day?.available !== false && c.player?.day?.embed) || `https://webcams.windy.com/webcams/public/embed/player/${c.webcamId}/day`,
    live: false, updated: Date.parse(c.lastUpdatedOn) || null,
    km: c.location ? dist([lat, lon], [c.location.latitude, c.location.longitude]) / 1000 : null,
  })).filter((c) => c.image);
}
async function caltrans(lat, lon, km) {
  const ds = Object.entries(CA_D).filter(([, b]) => inside(lat, lon, [b[0] - 0.4, b[1] - 0.4, b[2] + 0.4, b[3] + 0.4])).map(([d]) => d);
  const out = [];
  await Promise.all(ds.map((d) => get(`https://cwwp2.dot.ca.gov/data/d${d}/cctv/cctvStatusD${String(d).padStart(2, '0')}.json`).then((j) => {
    for (const x of j.data || []) {
      const c = x.cctv, L = c?.location; if (!L || c.inService === 'false') continue;
      const la = num(L.latitude), lo = num(L.longitude); const img = c.imageData?.static?.currentImageURL;
      if (la == null || !img) continue;
      const k = dist([lat, lon], [la, lo]) / 1000; if (k > km) continue;
      out.push({ id: `ca${c.index}`, title: titleCase(L.locationName || L.nearbyPlace), src: 'Caltrans', image: img, link: c.imageData?.streamingVideoURL || img, embed: null, live: false, km: k, road: true });
    }
  }).catch(() => {})));
  return out;
}
async function wsdot(lat, lon, km) {
  const d = km / 111, e = d / Math.cos(lat * Math.PI / 180);
  const q = new URLSearchParams({ where: '1=1', outFields: '*', f: 'json', returnGeometry: 'true', outSR: '4326', inSR: '4326', geometryType: 'esriGeometryEnvelope', spatialRel: 'esriSpatialRelIntersects', geometry: `${lon - e},${lat - d},${lon + e},${lat + d}` });
  const j = await get(`https://data.wsdot.wa.gov/arcgis/rest/services/TravelInformation/TravelInfoCamerasWeather/FeatureServer/0/query?${q}`).catch(() => ({}));
  return (j.features || []).filter((f) => f.attributes?.ImageURL && f.geometry).map((f) => ({
    id: `wa${f.attributes.OBJECTID}`, title: f.attributes.CameraTitle, src: 'WSDOT', image: f.attributes.ImageURL, link: f.attributes.ImageURL, embed: null, live: false,
    km: dist([lat, lon], [f.geometry.y, f.geometry.x]) / 1000, road: true,
  })).filter((c) => c.km <= km);
}
async function drivebc(lat, lon, km) {
  const j = await get('https://www.drivebc.ca/api/webcams/', 12000).catch(() => []);
  return (Array.isArray(j) ? j : []).filter((c) => c.is_on !== false && c.should_appear !== false && c.location?.coordinates).map((c) => {
    const [lo, la] = c.location.coordinates; const rel = c.links?.imageDisplay || `/images/${c.id}.jpg`;
    return { id: `bc${c.id}`, title: c.name, src: 'DriveBC', image: rel.startsWith('http') ? rel : `https://www.drivebc.ca${rel}`, link: `https://www.drivebc.ca/images/${c.id}.jpg`, embed: null, live: false, km: dist([lat, lon], [la, lo]) / 1000, road: true };
  }).filter((c) => c.km <= km);
}
// A cam is only shown if its current image actually loads (HTTP 200, an image, not a tiny placeholder).
// Returns null if it doesn't, else { updated } from Last-Modified when the source sends one.
const lastMod = (r) => { const t = Date.parse(r.headers.get('last-modified') || ''); return Number.isFinite(t) && t <= Date.now() + 60e3 ? t : null; };
async function imageOk(url) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': UA, range: 'bytes=0-4095' } });
    const ct = r.headers.get('content-type') || '', len = Number(r.headers.get('content-length') || r.headers.get('content-range')?.split('/')[1] || 99999);
    try { r.body?.cancel?.(); } catch {}
    return (r.ok || r.status === 206) && ct.startsWith('image') && len > 3000 ? { updated: lastMod(r) } : null;
  } catch { return null; } finally { clearTimeout(t); }
}
// Most resort cams don't say when their picture was taken. So remember a fingerprint of each one in Redis: a picture that is
// byte-for-byte the same as an hour ago has stopped updating. Only cams we ship are tracked, so callers can't fill Redis.
const TRACKED = new Set([...RESORTS, ...CATALOG].flatMap((r) => (r.cams || []).map((c) => c.preview)).filter(Boolean));
const SEEN_TTL = 14 * 86400;
/** prev: { h, at } or null. `at` is when this exact picture was first seen, so its age is at least now - at. */
export function trackImage(prev, h, now) { return prev?.h === h && Number.isFinite(prev.at) ? prev : { h, at: now }; }
export async function ownAge(url, { store = redis, now = Date.now() } = {}) {
  if (!TRACKED.has(url)) return null;
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': UA } });
    if (!r.ok || !(r.headers.get('content-type') || '').startsWith('image')) return null;
    const lm = lastMod(r);
    if (lm) { try { r.body?.cancel?.(); } catch {} return { updated: lm }; }
    const h = createHash('sha1').update(Buffer.from(await r.arrayBuffer())).digest('hex').slice(0, 16);
    const key = `cam:${createHash('sha1').update(url).digest('hex').slice(0, 16)}`;
    const raw = await store('GET', key); let prev = null; try { prev = JSON.parse(raw); } catch {}
    const next = trackImage(prev, h, now);
    await store('SET', key, JSON.stringify(next), 'EX', SEEN_TTL);
    return { updated: next.at, atLeast: true };
  } catch { return null; } finally { clearTimeout(t); } // no Redis or a slow cam: age unknown
}
// Resort cam pages: reachable (2xx) and not an obvious "offline / not found" page.
async function pageOk(url) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' } });
    if (!r.ok) return false;
    const ct = r.headers.get('content-type') || '';
    if (ct.startsWith('image')) { try { r.body?.cancel?.(); } catch {} return true; }
    const txt = (await r.text()).slice(0, 60000).toLowerCase();
    return !/(camera (is )?offline|stream (is )?offline|video unavailable|not found<|page not found|no longer available|camera unavailable)/.test(txt);
  } catch { return false; } finally { clearTimeout(t); }
}
const titleCase = (s) => String(s || '').toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Sr|Us|I|Hwy)\b/g, (x) => x.toUpperCase());

export default async function handler(req, res) {
  const lat = Number(req.query.lat), lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return res.status(400).json({ error: 'lat/lon required', webcams: [] });
  const km = Math.min(50, Number(req.query.radius) || 30);
  const key = process.env.WINDY_WEBCAMS_KEY;
  const ca = lat > 32 && lat < 42.1 && lon > -124.6 && lon < -114, wa = lat > 45.5 && lat < 49.1 && lon > -124.9 && lon < -116.9, bc = lat > 48.2 && lat < 60.1 && lon > -139.1 && lon < -114;
  const errors = [];
  // own=url1|url2… : the resort's built-in cams (preview image if it has one, else its player page) — report which work.
  const own = String(req.query.own || '').split('|').filter(Boolean).slice(0, 16);
  const ownP = Promise.all(own.map((u) => (/snapshot|avatar|thumbnail|\.jpe?g|\.png/i.test(u) ? imageOk(u).then(Boolean) : pageOk(u))));
  const ageP = Promise.all(own.map((u) => ownAge(u)));
  const [w, c1, c2, c3] = await Promise.all([
    key ? windy(lat, lon, Math.min(km, 25), key).catch((e) => { errors.push(e.message); return []; }) : Promise.resolve([]),
    ca ? caltrans(lat, lon, km) : [], wa ? wsdot(lat, lon, km) : [], bc ? drivebc(lat, lon, km) : [],
  ]);
  const road = (await Promise.all([...c1, ...c2, ...c3].sort((a, b) => a.km - b.km).slice(0, 14).map(async (c) => { const o = await imageOk(c.image); return o ? { ...c, updated: o.updated } : null; }))).filter(Boolean).slice(0, 10);
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  const [ownOk, ownAges] = await Promise.all([ownP, ageP]);
  res.status(200).json({ ownOk, ownAge: ownAges, webcams: [...w.sort((a, b) => (a.km ?? 99) - (b.km ?? 99)), ...road], windy: !!key, errors });
}
