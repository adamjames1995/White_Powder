import { redis } from './_redis.js';
import { GEN_FEEDS } from './_feeds.js';
// Live lift status read straight from each resort's own lift-status feed
// (same sources Liftie uses: mtnpowder.com JSON for Alterra resorts, the TerrainStatusFeed on Vail Resorts pages).
import vm from 'node:vm';

const FEEDS = {
  palisades: { type: 'mtnpowder', id: 61, page: 'https://www.palisadestahoe.com/mountain-information/lift-and-grooming-status' },
  'crystal-mountain': { type: 'mtnpowder', id: 80, page: 'https://www.crystalmountainresort.com/the-mountain/mountain-report' },
  kirkwood: { type: 'vail', url: 'https://www.kirkwood.com/the-mountain/mountain-conditions/terrain-and-lift-status.aspx' },
  stevens: { type: 'vail', url: 'https://www.stevenspass.com/the-mountain/mountain-conditions/lift-and-terrain-status.aspx' },
  // Whistler's feed only lists lifts that are running; the resort says it has 36 lifts in total.
  'whistler-blackcomb': { type: 'vail', totalLifts: 36, url: 'https://www.whistlerblackcomb.com/the-mountain/mountain-conditions/terrain-and-lift-status.aspx' },
};

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

async function get(url, accept = '*/*') {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': UA, accept, 'accept-language': 'en-US,en;q=0.9' } });
    const body = await r.text();
    if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
    return body;
  } catch (e) {
    throw e.name === 'AbortError' ? new Error(`${new URL(url).host} timed out`) : e;
  } finally { clearTimeout(t); }
}

const MAP = {
  open: 'open', opened: 'open', o: 'open', y: 'open', yes: 'open', 1: 'open', true: 'open', green: 'open', ok: 'open', operating: 'open', running: 'open',
  closed: 'closed', close: 'closed', false: 'closed', red: 'closed', x: 'closed', notoperating: 'closed', closedfortheday: 'closed', closedforseason: 'closed', n: 'closed', no: 'closed', 0: 'closed', 3: 'closed',
  hold: 'hold', onhold: 'hold', windhold: 'hold', weatherhold: 'hold', maintenancehold: 'hold', mechanicalhold: 'hold', standby: 'hold', delayed: 'hold',
  scheduled: 'scheduled', expected: 'scheduled', anticipated: 'scheduled', 2: 'scheduled',
};
export const coerce = (s) => {
  const k = String(s ?? '').replace(/[\s_-]+/g, '').toLowerCase();
  if (MAP[k]) return MAP[k];
  if (/hold|wind|weather|delay|standby|mechanical/.test(k)) return 'hold';
  if (/closed/.test(k)) return 'closed';
  if (/open/.test(k)) return 'open';
  return 'scheduled';
};

const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/** A run/trail object from either feed → { name, difficulty, open, groomed } (fields vary by resort). */
export function toRun(o) {
  if (!o || typeof o !== 'object' || !o.Name) return null;
  const keys = Object.keys(o);
  const gk = keys.find((k) => /groom/i.test(k));
  const gv = gk ? o[gk] : null;
  const groomed = gv == null ? null : typeof gv === 'string' ? /^(y|yes|true|groomed|1)$/i.test(gv.trim()) || /groomed/i.test(gv) && !/not/i.test(gv) : !!gv;
  const ok = keys.find((k) => /^(isopen|open|status|statusenglish)$/i.test(k));
  const open = ok == null ? null : coerce(o[ok]) === 'open';
  const dk = keys.find((k) => /difficulty|trailtype|^type$|level|rating/i.test(k));
  return { name: String(o.Name).trim(), difficulty: dk ? String(o[dk] ?? '') : '', open, groomed };
}

// Lift hours if the feed publishes them (field names differ per resort): earliest open / latest close.
const toMin = (v) => { const m = String(v ?? '').match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i); if (!m) return null; let h = +m[1]; const mm = +(m[2] || 0), ap = (m[3] || '').toLowerCase();
  if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; if (!ap && h < 7) h += 12; return h >= 5 && h <= 23 ? h * 60 + mm : null; };
export function liftHours(raws) {
  let open = null, close = null;
  for (const l of raws || []) {
    if (!l || typeof l !== 'object') continue;
    for (const [k, v] of Object.entries(l)) {
      if (v == null || typeof v === 'object') continue;
      if (/^(open(ing)?time|opens?|starttime|hoursopen)$/i.test(k)) { const t = toMin(v); if (t != null && (open == null || t < open)) open = t; }
      if (/^(clos(e|ing)time|closes?|endtime|hoursclose)$/i.test(k)) { const t = toMin(v); if (t != null && (close == null || t > close)) close = t; }
      if (/^hours$/i.test(k) && typeof v === 'string') { const m = v.split(/[-–to]+/i); if (m.length >= 2) { const a = toMin(m[0]), b = toMin(m[m.length - 1]); if (a != null && (open == null || a < open)) open = a; if (b != null && (close == null || b > close)) close = b; } }
    }
  }
  return open != null && close != null && close > open ? { open, close } : null;
}

export function fromMtnpowder(arr) {
  const list = (Array.isArray(arr) ? arr : []).map((l) => ({
    name: String(l.Name || '').trim(), raw: String(l.StatusEnglish || l.Status || '').trim(), status: coerce(l.StatusEnglish || l.Status),
    wait: l.WaitTimeStatus === 0 || l.WaitTime != null ? num(l.WaitTime) : null, type: l.LiftType || '',
  }));
  list.runsRaw = (Array.isArray(arr) ? arr : []).flatMap((l) => (Array.isArray(l.Trails) ? l.Trails : []));
  list.runs = list.runsRaw.map(toRun).filter(Boolean);
  list.hours = liftHours(arr);
  return list;
}

const VAIL = ['closed', 'open', 'hold', 'scheduled'];
// Vail Resorts pages: the top-level Lifts array only lists lifts that are currently running;
// the full list lives under each GroomingArea. Merge both (deduped) and cross-check with the
// "4 / 13 Lifts Open" figure printed on the page.
/** Liftie API: { lifts: { status: { "Lift name": "open" | "closed" | "hold" | "scheduled" } } } */
export function fromLiftie(j) {
  const st = j?.lifts?.status || {};
  const lifts = Object.entries(st).map(([name, v]) => ({ name, raw: String(v), status: coerce(v), wait: null, type: '' }));
  if (!lifts.length) throw new Error('liftie: no lifts');
  return lifts;
}
/** Alterra's mtnpowder resort feed: the resort's own reported snow depth at base, mid and summit. */
export function fromMtnReport(j) {
  const sr = j?.SnowReport; if (!sr) return null;
  const n = (v) => { const x = parseFloat(v); return Number.isFinite(x) ? Math.round(x) : null; };
  const rep = { base: n(sr.BaseArea?.BaseIn), mid: n(sr.MidMountainArea?.BaseIn), summit: n(sr.SummitArea?.BaseIn),
    new24: n(sr.BaseArea?.Last24HoursIn ?? sr.Last24HoursIn ?? sr.SummitArea?.Last24HoursIn), updated: sr.LastUpdate || null, operating: j.OperatingStatus || null };
  return rep.base != null || rep.mid != null || rep.summit != null ? rep : null;
}
export function pageLiftCount(html) {
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const m = text.match(/(\d+)\s*\/\s*(\d+)\s*Lifts?\s*Open/i) || text.match(/Lifts?\s*Open\s*(\d+)\s*\/\s*(\d+)/i);
  return m && +m[2] > 0 && +m[1] <= +m[2] ? { open: +m[1], total: +m[2] } : null;
}
export function fromVailHtml(html) {
  const i = html.indexOf('TerrainStatusFeed = {');
  if (i < 0) {
    // Page no longer embeds the per-lift feed: fall back to the "6 / 13 Lifts Open" summary the page still shows.
    const c = pageLiftCount(html);
    if (c) { const lifts = Array.from({ length: c.total }, (_, k) => ({ name: `Lift ${k + 1}`, raw: k < c.open ? 'open' : 'closed', status: k < c.open ? 'open' : 'closed', wait: null, type: '' })); lifts.countOnly = true; return lifts; }
    const e = new Error('lift feed not found on page');
    e.snippet = { len: html.length, title: (html.match(/<title>([^<]*)/i) || [])[1] || '', waitingroom: /waitingroom/i.test(html), locHref: (html.match(/location\.href\s*=\s*'([^']{0,120})/) || [])[1] || '', queueit: /queue-it/i.test(html), scripts: (html.match(/<script/gi) || []).length, text: html.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 400) };
    throw e;
  }
  const start = html.lastIndexOf('<script', i);
  const end = html.indexOf('</script>', i);
  const script = html.slice(html.indexOf('>', start) + 1, end);
  const ctx = { FR: {} };
  vm.runInNewContext(script, ctx, { timeout: 200 });
  const f = ctx.FR?.TerrainStatusFeed || {};
  const seen = new Map();
  const add = (l) => { const k = l.Id ?? l.Name; if (k == null) return; const prev = seen.get(k); if (!prev || (prev.Status !== 1 && l.Status === 1)) seen.set(k, l); };
  (f.Lifts || []).forEach(add);
  (f.GroomingAreas || []).forEach((a) => (a.Lifts || []).forEach(add));
  const lifts = [...seen.values()].map((l) => ({ name: String(l.Name || '').trim(), raw: VAIL[l.Status] || String(l.Status), status: VAIL[l.Status] || 'scheduled', wait: num(l.WaitTimeInMinutes), type: l.Type ?? '' }));
  lifts.runsRaw = (f.GroomingAreas || []).flatMap((a) => [...(a.Runs || []), ...(a.Trails || [])]);
  lifts.runs = lifts.runsRaw.map(toRun).filter(Boolean);
  lifts.areaKeys = [...new Set((f.GroomingAreas || []).flatMap((a) => Object.keys(a)))];
  lifts.hours = liftHours([...seen.values()]);
  lifts.liftKeys = [...new Set([...seen.values()].flatMap((l) => Object.keys(l)))];
  const m = html.match(/(\d+)\s*(?:<[^>]+>\s*)*\/\s*(?:<[^>]+>\s*)*(\d+)(?:\s*<[^>]+>)*\s*Lifts\s*Open/i);
  if (m) lifts.pageCount = { open: Number(m[1]), total: Number(m[2]) };
  return lifts;
}

export function summarize(lifts) {
  const count = (s) => lifts.filter((l) => l.status === s).length;
  // Reasons in the resort's own wording for lifts that aren't open (e.g. "Wind Hold", "Closed for Season").
  const reasons = {};
  for (const l of lifts) if (l.status !== 'open' && l.raw && !/^(closed|scheduled|open)$/i.test(l.raw)) reasons[l.raw] = (reasons[l.raw] || 0) + 1;
  // The resort's own printed "open / total" wins when we have it.
  const pc = lifts.pageCount && lifts.pageCount.total > 0 ? lifts.pageCount : null;
  const open = pc ? pc.open : count('open'), total = pc ? pc.total : lifts.length;
  const hold = count('hold'), scheduled = count('scheduled');
  return {
    open, hold, scheduled, closed: Math.max(0, total - open - hold - scheduled), total,
    holdLifts: lifts.filter((l) => l.status === 'hold').map((l) => l.name).slice(0, 8),
    reasons: Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([text, n]) => ({ text, n })),
  };
}

// Every resort we know a feed for: our hand-tuned ones first, then the generated table.
const ALL = { ...Object.fromEntries(Object.entries(GEN_FEEDS).map(([k, v]) => [k, v.type === 'mtnpowder' ? { ...v, id: v.feed } : v])), ...FEEDS };
const km = (a, b) => { const R = 6371, t = Math.PI / 180, dLa = (b[1] - a[1]) * t, dLo = (b[0] - a[0]) * t;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * t) * Math.cos(b[1] * t) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
/** Find the feed for a resort by id, else by location (within 12 km) — names help break ties. */
export function resolveFeed(id, lat, lon, name) {
  if (id && ALL[id]) return [id, ALL[id]];
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [id, null];
  let best = null;
  for (const [k, v] of Object.entries(GEN_FEEDS)) {
    if (!v.ll) continue;
    const d = km([lon, lat], v.ll) - (name && (norm(v.name).includes(norm(name).slice(0, 6)) || norm(name).includes(norm(v.name).slice(0, 6))) ? 6 : 0);
    if (d < 12 && (!best || d < best[0])) best = [d, k];
  }
  return best ? [best[1], ALL[best[1]]] : [id, null];
}
const dig = (o, path) => String(path || '').split('.').filter(Boolean).reduce((a, k) => (a == null ? a : a[k]), o);
function fromJsonFeed(data, f) {
  let list = f.list ? dig(data, f.list) : data;
  if (list && !Array.isArray(list) && typeof list === 'object') list = Object.values(list);
  return (Array.isArray(list) ? list : []).map((l) => ({ name: String(dig(l, f.nameKey) || '').trim(), raw: String(dig(l, f.statusKey) ?? ''), status: coerce(dig(l, f.statusKey)), wait: null, type: '' })).filter((l) => l.name);
}

// ---- Phone relay for Vail resorts --------------------------------------------------------------------
// Vail's sites block server requests, so an iPhone Shortcut fetches the pages over the phone's own connection
// and posts the HTML here. ?jobs=1 lists the pages to fetch (Vail resorts someone looked at in the last 6 h, plus
// the built-in favorites); POST ?ingest=<id>&token=… stores the parsed lifts for 90 minutes.
const VAIL_IDS = () => Object.entries(ALL).filter(([, f]) => f.type === 'vail').map(([k]) => k);
const ALWAYS = ['kirkwood', 'stevens', 'whistler-blackcomb'];
const INGEST_TTL = 90 * 60;
async function rawBody(req) {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object' && typeof req.body.html === 'string') return req.body.html; // Shortcut sends JSON { html }
  if (req.body && typeof req.body === 'object' && Object.keys(req.body).length) return JSON.stringify(req.body);
  const chunks = []; for await (const c of req) chunks.push(c); return Buffer.concat(chunks).toString('utf8');
}
async function relay(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.query.jobs) {
    const ids = [];
    for (const k of VAIL_IDS()) {
      let want = ALWAYS.includes(k);
      if (!want) try { want = !!(await redis('GET', `wp:want:${k}`)); } catch {}
      if (want) ids.push(k);
    }
    const lines = ids.map((k) => `${ALL[k].url}#wp=${k}`); // the #wp= tag tells us which resort a posted page is
    return res.status(200).setHeader('content-type', 'text/plain').send(lines.join('\n'));
  }
  const tok = process.env.INGEST_TOKEN;
  if (!tok || req.query.token !== tok) return res.status(401).json({ error: 'bad token (set INGEST_TOKEN in Vercel and use it in the Shortcut)' });
  const html = await rawBody(req);
  const tag = String(req.body?.url || req.query.url || '').match(/#wp=([a-z0-9-]+)/i)?.[1];
  const id = String(ALL[req.query.ingest] ? req.query.ingest : tag || '').replace(/[^a-z0-9-]/gi, '');
  if (!ALL[id] || ALL[id].type !== 'vail') return res.status(400).json({ error: `unknown Vail resort ${id || '(missing #wp= tag)'}` });
  let lifts;
  try { lifts = fromVailHtml(html); } catch (e) { return res.status(422).json({ ok: false, id, error: e.message, got: html.length }); }
  const sum = summarize(lifts);
  const keep = { at: new Date().toISOString(), countOnly: !!lifts.countOnly, hours: lifts.hours || null,
    lifts: lifts.map(({ name, status, wait, raw }) => ({ name, status, wait, raw })) };
  await redis('SET', `wp:ingest:${id}`, JSON.stringify(keep), 'EX', INGEST_TTL);
  return res.status(200).json({ ok: true, id, open: sum.open, total: sum.total });
}

export default async function handler(req, res) {
  if (req.query.jobs || req.query.ingest) return relay(req, res);
  if (req.query.probe) { // temporary: look for snow-depth fields in resort feeds (hosts limited to known feeds)
    const hosts = new Set(Object.values(GEN_FEEDS).map((f) => { try { return new URL(f.url.startsWith('http') ? f.url : `https://${f.url}`).host; } catch { return ''; } }));
    const SETS = {
      a: ['https://www.jacksonhole.com/api/all.json', 'https://api.redresort.com/report/full', 'https://www.boltonvalley.com/wp-admin/admin-ajax.php?action=get_prop_conditions', 'https://vicomap-cdn.resorts-interactive.com/api/details/821'],
      b: ['https://api.snowbird.com/api/v1/dor/conditions', 'https://api.snowbird.com/api/v1/dor/drupal/snow-reports', 'https://api.coppercolorado.com/api/v1/dor/conditions', 'https://api.snowbird.com/api/v1/dor/snow-report', 'https://api.coppercolorado.com/api/v1/dor/drupal/conditions'],
      c: ['https://www.aspensnowmass.com/aspensnowmass/snowreport/feed?mountain=Snowmass', 'https://www.aspensnowmass.com/aspensnowmass/snowreport/feed', 'https://www.aspensnowmass.com/aspensnowmass/weather/feed?mountain=Snowmass', 'https://www.aspensnowmass.com/aspensnowmass/conditions/feed?mountain=Snowmass'],
      d: ['https://apim-marketing-001.azure-api.net/FeedService/v1/Feed/Weather/All?resortName=bs', 'https://apim-marketing-001.azure-api.net/FeedService/v1/Feed/SnowReport/All?resortName=bs', 'https://apim-marketing-001.azure-api.net/FeedService/v1/Feed/Facilities/Areas/SnowReport/All?resortName=bs', 'https://apim-marketing-001.azure-api.net/FeedService/v1/Feed/Snow/All?resortName=bs', 'https://apim-marketing-001.azure-api.net/FeedService/v1/Feed/Conditions/All?resortName=bs'],
    };
    if (req.query.probe === 'raw') {
      const RAW = { jh: 'https://www.jacksonhole.com/api/all.json', red: 'https://api.redresort.com/report/full', sb: 'https://api.snowbird.com/api/v1/dor/drupal/snow-reports', asp: 'https://www.aspensnowmass.com/aspensnowmass/snowreport/feed?mountain=Snowmass' };
      const t = await (await fetch(RAW[req.query.k], { headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0' } })).text();
      const at = req.query.find ? Math.max(0, t.indexOf(req.query.find) - 200) : +(req.query.o || 0);
      res.setHeader('Cache-Control', 'no-store'); return res.status(200).setHeader('content-type', 'text/plain').send(t.slice(at, at + 2500));
    }
    const urls = SETS[req.query.probe] || String(req.query.probe).split('|').slice(0, 12);
    const out = await Promise.all(urls.map(async (u) => {
      try { if (!hosts.has(new URL(u).host)) return { u, error: 'host not allowed' };
        const r = await fetch(u, { headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0' } }); const t = await r.text();
        return { u, status: r.status, len: t.length, keys: [...new Set((t.match(/"[A-Za-z_]*([Dd]epth|[Bb]ase|[Ss]ummit|[Mm]id[A-Za-z]*)[A-Za-z_]*"\s*:\s*[^,}\]]{0,24}/g) || []).slice(0, 14))] };
      } catch (e) { return { u, error: e.message }; } }));
    res.setHeader('Cache-Control', 'no-store'); return res.status(200).json(out);
  }
  const [id, feed] = resolveFeed(String(req.query.id || '').replace(/[^a-z0-9-]/gi, ''), parseFloat(req.query.lat), parseFloat(req.query.lon), String(req.query.name || ''));
  if (!feed) { res.setHeader('Cache-Control', 's-maxage=86400'); return res.status(200).json({ found: false }); }
  try {
    let lifts;
    if (feed.type === 'mtnpowder') {
      const [lj, rj] = await Promise.all([get(`https://mtnpowder.com/feed/${feed.id}/lifts`, 'application/json'), get(`https://mtnpowder.com/feed?resortId=${feed.id}`, 'application/json').catch(() => null)]);
      lifts = fromMtnpowder(JSON.parse(lj));
      try { lifts.report = rj ? fromMtnReport(JSON.parse(rj)) : null; } catch { lifts.report = null; }
    }
    else if (feed.type === 'json') lifts = fromJsonFeed(JSON.parse(await get(feed.url, 'application/json')), feed);
    // Vail's pages currently answer server requests with an Akamai error page (and Liftie's API refuses us too),
    // so these will report unavailable until that changes; the page's own summary count is used if it comes back.
    else {
      try { await redis('SET', `wp:want:${id}`, '1', 'EX', 6 * 3600); } catch {}
      let got = null; try { got = JSON.parse((await redis('GET', `wp:ingest:${id}`)) || 'null'); } catch {}
      if (got?.lifts?.length) { lifts = got.lifts.map((l) => ({ ...l, type: '' })); lifts.hours = got.hours; lifts.countOnly = got.countOnly; lifts.relayAt = got.at; }
      else lifts = fromVailHtml(await get(feed.url, 'text/html'));
    }
    if (!lifts.length) throw new Error('feed returned no lifts');
    res.setHeader('Cache-Control', lifts.relayAt ? 's-maxage=60' : 's-maxage=300, stale-while-revalidate=600');
    const sum = summarize(lifts);
    if (feed.totalLifts && sum.total < feed.totalLifts) { sum.closed += feed.totalLifts - sum.total; sum.total = feed.totalLifts; }
    // Per-lift detail (wait times where the resort publishes them) and runs with grooming, for Powder AI.
    const seenRun = new Set();
    const runs = (lifts.runs || []).filter((x) => !seenRun.has(x.name) && seenRun.add(x.name)).slice(0, 400);
    const liftList = lifts.countOnly ? [] : lifts.filter((l, i, a) => a.findIndex((x) => x.name === l.name) === i).map(({ name, status, wait }) => ({ name, status, wait }));
    // Remember the most recent time lifts were running, so overnight we can still say "5 lifts open (last report)".
    let last = null;
    try {
      if (sum.open > 0) { last = { open: sum.open, total: sum.total, at: new Date().toISOString() }; await redis('SET', `wp:lastopen:${id}`, JSON.stringify(last), 'EX', 60 * 60 * 24 * 21); }
      else { const v = await redis('GET', `wp:lastopen:${id}`); last = v ? JSON.parse(v) : null; }
    } catch { /* Redis optional */ }
    res.status(200).json({ found: true, id, url: feed.page || feed.url, ...sum, countOnly: !!lifts.countOnly, relayAt: lifts.relayAt || null, report: lifts.report || null, lastOpen: last, hours: lifts.hours || null, lifts: liftList, runs, hasWaits: liftList.some((l) => l.wait != null), source: 'resort lift-status feed', fetchedAt: new Date().toISOString(),
      ...(req.query.debug === 'runs' ? { liftKeys: lifts.liftKeys, runKeys: [...new Set((lifts.runsRaw || []).flatMap((o) => Object.keys(o)))], areaKeys: lifts.areaKeys, sample: (lifts.runsRaw || []).slice(0, 2) } : {}) });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=120');
    res.status(req.query.debug ? 200 : 502).json({ error: e.message || String(e), url: feed.page || feed.url, ...(req.query.debug ? { snippet: e.snippet } : {}) });
  }
}
