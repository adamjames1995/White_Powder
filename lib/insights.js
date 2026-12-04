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
export function holidayDates(year) {
  const set = new Set(), add = (d, from, to) => { for (let k = from; k <= to; k++) { const x = new Date(d); x.setUTCDate(x.getUTCDate() + k); set.add(iso(x)); } };
  add(nthDow(year, 10, 4, 4), 1, 3);                         // Thanksgiving Fri–Sun
  add(new Date(Date.UTC(year, 11, 20)), 0, 12);              // Christmas → New Year's Day
  add(new Date(Date.UTC(year - 1, 11, 20)), 0, 12);
  add(nthDow(year, 0, 1, 3), -2, 0);                         // MLK weekend
  add(nthDow(year, 1, 1, 3), -2, 5);                         // Presidents' week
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
export function powderScore({ days, i, summitDay, baseDay = null, resortId, driveMin = null, crowd = null, history = [] }) {
  const day = days[i]; if (!day) return null;
  const prevDay = i > 0 ? days[i - 1] : history[history.length - 1];
  // Fresh snow fades with age: today 70 %, yesterday 60 %, 2 days ago 30 %, 3 days ago 15 % (all lightly skied in).
  const back = (k) => (i - k >= 0 ? days[i - k] : history[history.length - (k - i)]);
  const W = [[0, .7, 'that day'], [1, .6, 'day before'], [2, .3, '2 days before'], [3, .15, '3 days before']];
  const fresh = W.reduce((a, [k, w]) => a + ((k ? back(k) : day)?.snow || 0) * w, 0);
  const freshTxt = W.map(([k, , t]) => [(k ? back(k) : day)?.snow || 0, t]).filter(([v]) => v >= 0.1).map(([v, t]) => `${v.toFixed(1)}″ ${t}`).join(' + ') || 'none';
  const q = snowQuality(day, i > 0 ? days.slice(0, i) : history);
  const parts = [];
  let s = 22;
  parts.push(['Starting point', 22, 'every day starts here']);
  const snowPts = clamp(Math.round(7 * Math.pow(fresh, .8)), 0, 52); s += snowPts; parts.push(['Fresh snow', snowPts, `${freshTxt} → counts as ${fresh.toFixed(1)}″`]);
  const qPts = { blower: 10, powder: 6, 'packed-powder': 2, dense: -4, wet: -14, ice: -14, slush: -8, crust: -6, corn: 4, firm: -2 }[q?.key] ?? 0;
  s += qPts; parts.push(['Snow quality', qPts, q?.label || '—']);
  const wh = windHolds(resortId, summitDay), wPts = wh.lifts.some((l) => l.odds === 'likely') ? -14 : wh.lifts.length ? -6 : wh.gust != null && wh.gust < 20 ? 2 : 0;
  s += wPts; parts.push(['Wind', wPts, wh.gust != null ? `gusts ~${wh.gust} mph up top${wPts === 2 ? ' — calm' : ''}` : '—']);
  const hi = day.hiF, lo = day.loF, baseHi = baseDay?.hiF ?? hi, coldToBase = isNum(baseHi) && baseHi <= 32;
  // Ideal: below freezing all day, top to bottom. Above 32°F at the base starts to cost points.
  let tPts = 0;
  if (isNum(lo) && lo < 0) tPts = -6;                                    // painfully cold
  else {
    if (isNum(hi) && hi >= 15 && hi <= 30) tPts += 3;                    // cold enough to keep snow light
    if (coldToBase) tPts += 2;                                           // stays wintry all the way down
    else if (isNum(baseHi)) tPts -= Math.min(6, Math.ceil((baseHi - 32) / 2)); // 33–34° −1 … 43°+ −6
    if (isNum(hi) && hi > 45 && fresh < 2) tPts = Math.min(tPts, -6);    // slush everywhere
  }
  s += tPts; parts.push(['Temperature', tPts, isNum(hi) ? `${Math.round(lo)}–${Math.round(hi)}°F${isNum(baseHi) ? `, base high ${Math.round(baseHi)}°` : ''}` : '—']);
  // Sky / visibility from daytime cloud cover and snow falling while you ski.
  const cloud = day.dayCloud, snowing = (day.daySnowIn || 0) >= 0.5;
  if (isNum(cloud) || snowing) {
    const [sPts, sTxt] = snowing ? [-2, 'snowing — low visibility'] : cloud <= 25 ? [5, 'bluebird sun'] : cloud <= 55 ? [2, 'partly sunny'] : cloud <= 85 ? [0, 'mostly cloudy'] : [-4, 'overcast — flat light'];
    s += sPts; parts.push(['Sky', sPts, `${sTxt}${isNum(cloud) ? ` (${cloud}% cloud)` : ''}`]);
    // The best day there is: sun after a storm, cold to the base.
    const storm = (prevDay?.snow || 0) + (i > 1 ? days[i - 2]?.snow || 0 : 0);
    if (!snowing && isNum(cloud) && cloud <= 35 && storm >= 4 && coldToBase) { s += 6; parts.push(['Bluebird powder day', 6, `${storm.toFixed(1)}″ just fell, sun's out`]); }
  }
  if (crowd) { const c = { Quiet: 3, Moderate: 0, Busy: -4, Chaos: -8 }[crowd.label] ?? 0; s += c; parts.push(['Crowds', c, crowd.label]); } // quiet helps, busy hurts
  if (isNum(driveMin)) { const d = -clamp(Math.round((driveMin - 60) / 25), 0, 14); s += d; parts.push(['Drive', d, `${Math.round(driveMin / 6) / 10} h each way`]); }
  const score = clamp(Math.round(s), 0, 100);
  if (score !== Math.round(s)) parts.push([score === 100 ? 'Capped at 100' : 'Floor at 0', score - Math.round(s), '']);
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
