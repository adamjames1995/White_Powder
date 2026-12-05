// Decision helpers built on the processed forecast (lib/snow.js): snow quality, wind holds, crowds,
// a 0–100 Powder Score per day, and a 72-hour storm timeline. Pure functions, so they're unit-tested.

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- snow quality ----------
/** Label a day's surface: new snow by its snow-to-water ratio, otherwise by the freeze–thaw pattern. */
export function snowQuality(day, prev = []) {
  if (!day) return null;
  const snow = day.snow || 0, liq = day.liquidIn || 0, hi = day.hiF, lo = day.loF;
  const y = prev[prev.length - 1] || null;
  if (snow >= 1 && !day.mixed) {
    const ratio = liq > 0.02 ? snow / liq : 15;
    if (ratio >= 15) return { key: 'blower', label: 'Blower', detail: `light, dry snow (~${Math.round(ratio)}:1)` };
    if (ratio >= 10) return { key: 'powder', label: 'Powder', detail: `classic powder (~${Math.round(ratio)}:1)` };
    return { key: 'dense', label: 'Dense', detail: `heavy, wet snow (~${Math.round(ratio)}:1) — "Sierra cement"` };
  }
  if (liq > 0.05 && day.mixed) return { key: 'wet', label: 'Wet / mixed', detail: 'rain mixing in — heavy, sticky snow' };
  const recent48 = prev.slice(-2).reduce((s, d) => s + (d.snow || 0), 0), recentSnow = recent48 + snow;
  // Storm just ended and it's staying cold: that's powder, not ice.
  if (recent48 >= 4 && (!isNum(hi) || hi <= 32)) return { key: 'powder', label: 'Powder', detail: `${Math.round(recent48)}″ in the last 2 days, staying cold` };
  // Icy only when rain dominated and little snow fell on top of it before the freeze.
  const rainDominated = y && y.rainIn > 0.1 && (y.snow || 0) < 2 && recentSnow < 3;
  if (rainDominated && isNum(lo) && lo < 30) return { key: 'ice', label: 'Icy', detail: 'rain then a hard freeze — refrozen' };
  if (isNum(hi) && isNum(lo) && hi >= 40 && lo <= 30) return { key: 'corn', label: 'Spring corn', detail: 'freezes overnight, softens by late morning' };
  if (isNum(lo) && lo > 32 && isNum(hi) && hi >= 40) return { key: 'slush', label: 'Slush', detail: 'no overnight freeze — soft and wet' };
  if (isNum(hi) && hi > 33 && isNum(lo) && lo < 28) return { key: 'crust', label: 'Crust', detail: 'melt–freeze crust, best on groomers' };
  if (recentSnow >= 3) return { key: 'packed-powder', label: 'Packed powder', detail: 'recent snow, skied in' };
  return { key: 'firm', label: 'Firm', detail: 'packed and firm — stick to groomers' };
}

// ---------- wind holds ----------
// Exposed lifts and the gust (mph) at which they usually stop. Typical values, not official limits.
export const WIND_LIFTS = {
  palisades: [['KT-22', 45], ['Siberia Express', 45], ['Aerial Tram', 45], ['Gold Coast Funitel', 60], ['Granite Chief', 40]],
  kirkwood: [['Cornice Express (6)', 40], ['The Wall (10)', 40], ['Sunrise (4)', 45]],
  whistler: [['Peak Express', 50], ['Harmony 6', 55], ['7th Heaven', 55], ['Peak 2 Peak Gondola', 60]],
  stevens: [['Seventh Heaven', 45], ['Southern Cross', 45], ['Big Chief', 45]],
  crystal: [['Mt. Rainier Gondola', 50], ['High Campbell', 40], ['Green Valley', 45]],
};
/** Which upper lifts are likely to hold on a day, from the summit's daytime gusts. */
export function windHolds(resortId, summitDay) {
  const g = summitDay?.dayGustMph ?? summitDay?.gustMph;
  if (!isNum(g)) return { gust: null, lifts: [] };
  const lifts = (WIND_LIFTS[resortId] || [['Upper lifts', 45]]).map(([name, limit]) => {
    const r = g / limit;
    return { name, limit, odds: r >= 1.15 ? 'likely' : r >= .92 ? 'possible' : 'unlikely' };
  }).filter((l) => l.odds !== 'unlikely');
  return { gust: Math.round(g), lifts };
}

// ---------- crowds ----------
const iso = (d) => d.toISOString().slice(0, 10);
const nthDow = (y, m, dow, n) => { const d = new Date(Date.UTC(y, m, 1)); d.setUTCDate(1 + ((dow - d.getUTCDay() + 7) % 7) + (n - 1) * 7); return d; };
/** Peak holiday periods for a ski season (dates as YYYY-MM-DD). */
const holidayCache = new Map(); // pure per year; crowdLevel asks for it for every day of every mountain
export function holidayDates(year) {
  if (holidayCache.has(year)) return holidayCache.get(year);
  const set = new Set(), add = (d, from, to) => { for (let k = from; k <= to; k++) { const x = new Date(d); x.setUTCDate(x.getUTCDate() + k); set.add(iso(x)); } };
  add(nthDow(year, 10, 4, 4), 1, 3);                         // Thanksgiving Fri–Sun
  add(new Date(Date.UTC(year, 11, 20)), 0, 12);              // Christmas → New Year's Day
  add(new Date(Date.UTC(year - 1, 11, 20)), 0, 12);
  add(nthDow(year, 0, 1, 3), -2, 0);                         // MLK weekend
  add(nthDow(year, 1, 1, 3), -2, 5);                         // Presidents' week
  holidayCache.set(year, set);
  return set;
}
/** Busy-or-quiet estimate 0–100 for a date. recentSnowIn = snow in the 48 h before. */
export function crowdLevel(dateStr, { recentSnowIn = 0, badWeather = false, liveWaitMin = null } = {}) {
  const d = new Date(`${dateStr}T12:00:00Z`), dow = d.getUTCDay(), y = d.getUTCFullYear();
  let s = 18;
  if (dow === 6) s += 42; else if (dow === 0) s += 32; else if (dow === 5) s += 12;
  if (holidayDates(y).has(dateStr) || holidayDates(y + 1).has(dateStr)) s += 30;
  if (recentSnowIn >= 6) s += dow === 0 || dow === 6 ? 15 : 22; // powder days pull people in, especially midweek
  else if (recentSnowIn >= 3) s += 8;
  if (badWeather) s -= 15;
  if (isNum(liveWaitMin)) s = s * .5 + clamp(liveWaitMin * 5, 0, 100) * .5; // today: blend in real lift lines
  s = clamp(Math.round(s), 0, 100);
  return { score: s, label: s < 30 ? 'Quiet' : s < 55 ? 'Moderate' : s < 75 ? 'Busy' : 'Chaos' };
}

// ---------- Powder Score ----------
/**
 * 0–100 for one day. ctx: { level days (array), i (index), summitDay, resortId, driveMin, crowd }
 * Snow that fell overnight counts for the morning: today's snow + 60 % of yesterday's.
 */
/**
 * 0–100 for one day, as five simple parts that add up to the score (no hidden baseline):
 *   Fresh snow 40 · Snow quality 15 · Weather 15 · Coverage 10 · Wind 10 · Crowds 10
 * parts: [name, points, max, detail]. Drive time is not part of the score (see the "snow per drive hour" sort).
 */
export function powderScore({ days, i, summitDay, baseDay = null, resortId, crowd = null, history = [], coverage = null }) {
  const day = days[i]; if (!day) return null;
  const back = (k) => (i - k >= 0 ? days[i - k] : history[history.length - (k - i)]);
  // Fresh snow: the day itself and the 3 before it, older snow counting less (it gets skied in).
  const W = [1, .85, .5, .25];
  const snowOf = (k) => (k ? back(k) : day)?.snow || 0;
  const fresh = W.reduce((a, w, k) => a + snowOf(k) * w, 0);
  const raw = [0, 1, 2, 3].reduce((a, k) => a + snowOf(k), 0);
  const q = snowQuality(day, i > 0 ? days.slice(0, i) : history);
  const parts = [];
  const add = (name, pts, max, detail) => parts.push([name, clamp(Math.round(pts), 0, max), max, detail]);

  add('Fresh snow', 40 * Math.min(1, Math.pow(fresh / 12, 0.75)), 40,
    raw >= 0.1 ? `${raw.toFixed(raw < 10 ? 1 : 0)}″ over the last 4 days${snowOf(0) >= 0.5 ? `, ${snowOf(0).toFixed(1)}″ that day` : ''}` : 'no new snow');

  add('Snow quality', { blower: 15, powder: 12, 'packed-powder': 9, corn: 9, firm: 6, dense: 5, crust: 4, slush: 3, wet: 1, ice: 0 }[q?.key] ?? 6, 15, q?.label || '—');

  // Weather: sky (8) + temperature (7). Ideal = sun, and below freezing top to bottom.
  const hi = day.hiF, lo = day.loF, baseHi = baseDay?.hiF ?? hi;
  const cloud = day.dayCloud, snowing = (day.daySnowIn || 0) >= 0.5;
  const [sky, skyTxt] = snowing ? [4, 'snowing'] : !isNum(cloud) ? [4, ''] : cloud <= 25 ? [8, 'sunny'] : cloud <= 55 ? [6, 'partly sunny'] : cloud <= 85 ? [4, 'mostly cloudy'] : [2, 'overcast, flat light'];
  let temp = 7;
  if (isNum(lo) && lo < 0) temp = 2;                                            // painfully cold
  else if (isNum(baseHi) && baseHi > 32) temp = Math.max(0, 7 - Math.ceil((baseHi - 32) / 2)); // base above freezing
  if (isNum(hi) && hi > 45 && fresh < 2) temp = 0;                              // slush everywhere
  add('Weather', sky + temp, 15, [skyTxt, isNum(baseHi) ? `base high ${Math.round(baseHi)}°F` : ''].filter(Boolean).join(', ') || '—');

  // Coverage: lifts open when the resort is running, else snow depth at this elevation (48″+ = full). Unknown = neutral.
  if (coverage?.liftPct != null) add('Coverage', 10 * Math.min(1, coverage.liftPct / 80), 10, coverage.detail);
  else if (isNum(coverage?.depthIn)) add('Coverage', 10 * Math.pow(Math.min(1, Math.max(0, coverage.depthIn) / 48), 0.8), 10, coverage.detail);
  else add('Coverage', 7, 10, 'base depth unknown');

  const wh = windHolds(resortId, summitDay);
  const wind = wh.lifts.some((l) => l.odds === 'likely') ? 0 : wh.lifts.length ? 5 : wh.gust != null && wh.gust < 20 ? 10 : 8;
  add('Wind', wind, 10, wh.gust != null ? `gusts ~${wh.gust} mph up top${wh.lifts.length ? ` · ${wh.lifts.length} lift${wh.lifts.length > 1 ? 's' : ''} may hold` : ''}` : '—');

  add('Crowds', { Quiet: 10, Moderate: 7, Busy: 3, Chaos: 0 }[crowd?.label] ?? 7, 10, crowd?.label || '—');

  const score = parts.reduce((a, p) => a + p[1], 0);
  return { score, label: score >= 80 ? 'Epic' : score >= 65 ? 'Great' : score >= 50 ? 'Good' : score >= 35 ? 'Fair' : 'Meh', parts, quality: q, holds: wh };
}

// ---------- storm timeline ----------
// Pass on the usual drive and its elevation (ft), for chain-control / closure risk.
export const PASSES = { palisades: ['I-80 Donner Summit', 7239], kirkwood: ['SR-88 Carson Pass', 8574], stevens: ['US-2 Stevens Pass', 4061], crystal: ['SR-410', 3500], whistler: ['Sea-to-Sky Hwy 99', 2200] };
/**
 * hours rows: [iso, snowIn, tempF, gust, snowLevelFt, rainShare, liquidIn] for the next 72 h.
 * Returns the storm window, its peak, and road risk at the resort's pass.
 */
export function stormTimeline(hours, resortId) {
  if (!hours?.length) return null;
  const snowy = hours.map((h, k) => ({ k, t: h[0], s: h[1] || 0, sl: h[4], rain: h[5] || 0, liq: h[6] || 0 }));
  const on = snowy.filter((h) => h.s >= .1 || h.liq >= .02);
  if (!on.length) return { none: true, total: 0 };
  const start = on[0], end = on[on.length - 1], peak = snowy.reduce((a, b) => (b.s > a.s ? b : a), snowy[0]);
  const total = snowy.reduce((a, h) => a + h.s, 0);
  const pass = PASSES[resortId] || null;
  let chains = null, closure = null;
  for (let k = 0; k < snowy.length; k++) {
    const win6 = snowy.slice(k, k + 6).reduce((a, h) => a + h.s, 0), win12 = snowy.slice(k, k + 12).reduce((a, h) => a + h.s, 0);
    const belowPass = !pass || !isNum(snowy[k].sl) || snowy[k].sl <= pass[1] + 500;
    if (!chains && belowPass && win6 >= 1.5) chains = snowy[k].t;
    if (!closure && belowPass && (snowy[k].s >= 1.5 || win12 >= 12)) closure = snowy[k].t;
  }
  return { none: false, start: start.t, end: end.t, peak: { t: peak.t, rate: peak.s }, total, pass, chains, closure,
    rainLine: Math.min(...snowy.filter((h) => h.liq > .01 && isNum(h.sl)).map((h) => h.sl).concat([Infinity])) };
}
