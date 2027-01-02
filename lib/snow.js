// Forecast engine shared by the browser app and the alert job.
// Pulls GFS (HRRR-blended in the US), ECMWF IFS 0.25° and Canadian GEM from Open-Meteo,
// downscales temperature to base & summit elevation, and turns precipitation into
// snowfall with a temperature-based rain/snow split and snow-to-liquid ratio (SLR).

export const MODELS = [
  { key: 'gfs_seamless', label: 'GFS' },
  { key: 'ecmwf_ifs025', label: 'ECMWF' },
  { key: 'gem_seamless', label: 'GEM' },
];

const FT_PER_M = 3.28084;
const HOURLY = ['temperature_2m', 'precipitation', 'freezing_level_height', 'wind_speed_10m', 'wind_gusts_10m', 'cloud_cover'];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** Fraction of precipitation falling as snow, from 2 m temperature (°C). 50% at +1 °C. */
export function snowFraction(tC) {
  if (tC <= 0) return 1;
  if (tC >= 2) return 0;
  return (2 - tC) / 2;
}

/** Kuchera-style snow-to-liquid ratio from temperature (°C), clamped 5–25. */
export function slr(tC) {
  const tK = tC + 273.15;
  const r = tK <= 271.16 ? 12 + (271.16 - tK) : 12 + 2 * (271.16 - tK);
  return clamp(r, 5, 25);
}

/** Snowfall (inches) for one hour of precipitation (mm) at temperature (°C). */
export function hourlySnowIn(precipMm, tC) {
  if (!isNum(precipMm) || !isNum(tC)) return null;
  if (precipMm <= 0) return 0;
  return (precipMm * snowFraction(tC) * slr(tC)) / 25.4;
}

/** Build the Open-Meteo URL for a list of points {lat, lon, elevFt}. */
export function forecastUrl(points, { pastDays = 15, forecastDays = 16, apiKey, models = MODELS.map((m) => m.key) } = {}) {
  const host = apiKey ? 'https://customer-api.open-meteo.com' : 'https://api.open-meteo.com';
  const p = new URLSearchParams({
    latitude: points.map((x) => (+x.lat).toFixed(3)).join(','),
    longitude: points.map((x) => (+x.lon).toFixed(3)).join(','),
    elevation: points.map((x) => Math.round(x.elevFt / FT_PER_M)).join(','),
    hourly: HOURLY.join(','),
    models: models.join(','),
    past_days: String(pastDays),
    forecast_days: String(forecastDays),
    wind_speed_unit: 'mph',
    timezone: 'auto',
  });
  if (apiKey) p.set('apikey', apiKey);
  return `${host}/v1/forecast?${p}`;
}

/** Base + summit points for each resort, in a stable order: [r0 base, r0 summit, r1 base, ...]. */
/** Mid-mountain: halfway between base and summit. */
export const midFt = (r) => Math.round((r.baseFt + r.summitFt) / 2);

export function resortPoints(resorts) {
  return resorts.flatMap((r) => [
    { resort: r.id, level: 'base', lat: r.lat, lon: r.lon, elevFt: r.baseFt },
    { resort: r.id, level: 'mid', lat: r.lat, lon: r.lon, elevFt: midFt(r) },
    { resort: r.id, level: 'summit', lat: r.lat, lon: r.lon, elevFt: r.summitFt },
  ]);
}

// In the browser: try Open-Meteo directly; if it's rate-limited (429), erroring or slow, use our
// cached relay (/api/forecast), which shares results across users for ~30 min.
export async function fetchForecast(points, opts = {}) {
  const inBrowser = typeof window !== 'undefined' && !opts.apiKey;
  if (!inBrowser || opts.noRelay) return fetchForecastFrom(forecastUrl(points, opts), opts);
  const direct = forecastUrl(points, opts);
  try {
    return await fetchForecastFrom(direct, { ...opts, timeoutMs: Math.min(opts.timeoutMs || 25000, 12000) });
  } catch (e) {
    opts.onStage?.(`relay (${e.message})`);
    return fetchForecastFrom(`/api/forecast?${direct.split('?')[1]}`, { ...opts, timeoutMs: opts.timeoutMs || 25000 });
  }
}
async function fetchForecastFrom(url, opts = {}) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl && setTimeout(() => ctrl.abort(), opts.timeoutMs || 25000);
  try {
    const res = await fetch(url, ctrl ? { signal: ctrl.signal } : {});
    opts.onStage?.(`downloading (${res.status})`);
    const body = await res.text();
    opts.onStage?.('parsing');
    if (!res.ok) {
      let reason = body;
      try { reason = JSON.parse(body).reason || body; } catch {}
      throw new Error(`Open-Meteo ${res.status}: ${String(reason).slice(0, 200)}`);
    }
    const json = JSON.parse(body);
    return Array.isArray(json) ? json : [json];
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Forecast request timed out');
    throw e;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Local "now" key 'YYYY-MM-DDTHH' for a location, using its UTC offset. */
export function localHourKey(utcOffsetSeconds, nowMs = Date.now()) {
  return new Date(nowMs + utcOffsetSeconds * 1000).toISOString().slice(0, 13);
}

/**
 * Forecast snow is totalled by ski day, not calendar day: 3 pm to 3 pm, credited to the day you'd ski it
 * (Thursday evening + overnight + Friday until 3 pm = Friday). OpenSnow does the same with a 6 pm split.
 * From 3 pm on, today's bar is done and upcomingDays() starts at tomorrow, with no snow lost in between.
 */
export const ROLL_HOUR = 15;
/** Forecast days still ahead, given the resort's local date ('YYYY-MM-DD') and hour. */
export const upcomingDays = (days, today, hour) => days.filter((d) => (hour >= ROLL_HOUR ? d.date > today : d.date >= today));

/**
 * Process one Open-Meteo location response for a point at elevFt.
 * Returns hourly per-model series, a daily table (blend + per-model), and current conditions.
 */
export function processPoint(loc, elevFt, nowMs = Date.now()) {
  const h = loc.hourly;
  const times = h.time;
  const n = times.length;
  const elevM = elevFt / FT_PER_M;

  const models = {};
  for (const { key } of MODELS) {
    const t = h[`temperature_2m_${key}`];
    const p = h[`precipitation_${key}`];
    if (!t || !p || !t.some(isNum)) continue;
    const snow = new Array(n);
    for (let i = 0; i < n; i++) snow[i] = hourlySnowIn(p[i], t[i]);
    models[key] = {
      temp: t,
      precip: p,
      snow,
      fzl: h[`freezing_level_height_${key}`] || [],
      wind: h[`wind_speed_10m_${key}`] || [],
      gust: h[`wind_gusts_10m_${key}`] || [],
      cloud: h[`cloud_cover_${key}`] || [],
      rh: h[`relative_humidity_2m_${key}`] || [],
    };
  }
  const keys = Object.keys(models);
  const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

  // Hourly blend of available models.
  const blendSnow = new Array(n);
  const blendTemp = new Array(n);
  for (let i = 0; i < n; i++) {
    blendSnow[i] = mean(keys.map((k) => models[k].snow[i]).filter(isNum));
    blendTemp[i] = mean(keys.map((k) => models[k].temp[i]).filter(isNum));
  }

  // Snow level (ft): freezing level − 1000 ft. Fallback: estimate from temp with a 6.5 °C/km lapse.
  const snowLevelFt = (i) => {
    const fz = keys.map((k) => models[k].fzl[i]).filter(isNum);
    let fzM = fz.length ? mean(fz) : null;
    if (fzM === null && isNum(blendTemp[i])) fzM = elevM + blendTemp[i] / 0.0065;
    return fzM === null ? null : Math.max(0, fzM * FT_PER_M - 1000);
  };

  // Daily aggregation by local date.
  const nowKey = localHourKey(loc.utc_offset_seconds || 0, nowMs);
  const today = nowKey.slice(0, 10);
  const byDate = new Map();
  for (let i = 0; i < n; i++) {
    const d = times[i].slice(0, 10);
    if (!byDate.has(d)) byDate.set(d, []);
    byDate.get(d).push(i);
  }
  const days = [];
  const history = [];
  for (const [date, idx] of byDate) {
    const out = date < today ? history : days;
    // Snow and rain: forecast days use the 3 pm – 3 pm ski day (hourly precip is for the hour just ended);
    // past days stay on the calendar. Temperature, wind and sky below always use the calendar day.
    const snowIdx = date < today ? idx : Array.from({ length: 24 }, (_, j) => idx[0] + ROLL_HOUR - 23 + j).filter((i) => i >= 0 && i < n);
    const perModel = {};
    for (const k of keys) {
      const s = snowIdx.map((i) => models[k].snow[i]).filter(isNum);
      perModel[k] = s.length >= snowIdx.length * 0.75 ? s.reduce((a, b) => a + b, 0) : null;
    }
    const vals = Object.values(perModel).filter(isNum);
    if (!vals.length) continue;
    // Liquid precip and the share falling as rain (blend of models), for snow vs. mixed coloring.
    const liq = [], rain = [];
    for (const k of keys) {
      if (perModel[k] == null) continue;
      let l = 0, r = 0;
      for (const i of snowIdx) {
        const p = models[k].precip[i], t = models[k].temp[i];
        if (!isNum(p) || !isNum(t)) continue;
        l += p; r += p * (1 - snowFraction(t));
      }
      liq.push(l / 25.4); rain.push(r / 25.4);
    }
    const liquidIn = mean(liq) ?? 0, rainIn = mean(rain) ?? 0;
    const temps = idx.map((i) => blendTemp[i]).filter(isNum);
    const gusts = idx.flatMap((i) => keys.map((k) => models[k].gust[i])).filter(isNum);
    const levels = idx.map(snowLevelFt).filter(isNum).sort((a, b) => a - b);
    out.push({
      date,
      snow: mean(vals),
      min: Math.min(...vals),
      max: Math.max(...vals),
      models: perModel,
      nModels: vals.length,
      liquidIn,
      rainIn,
      mixed: liquidIn > 0.02 && rainIn / liquidIn > 0.25,
      hiF: temps.length ? cToF(Math.max(...temps)) : null,
      loF: temps.length ? cToF(Math.min(...temps)) : null,
      gustMph: gusts.length ? Math.max(...gusts) : null,
      // typical (median of models) daytime gust 9a–3p — what decides lift holds
      dayGustMph: (() => { const g = idx.filter((i) => { const hh = +times[i].slice(11, 13); return hh >= 9 && hh <= 15; }).map((i) => mean(keys.map((k) => models[k].gust[i]).filter(isNum))).filter(isNum); return g.length ? Math.max(...g) : null; })(),
      snowLevelFt: levels.length ? levels[Math.floor(levels.length / 2)] : null,
      // daytime sky 9a–3p: average cloud cover (%) and snow falling while you ski
      ...(() => {
        const day = idx.filter((i) => { const hh = +times[i].slice(11, 13); return hh >= 9 && hh <= 15; });
        const cl = day.map((i) => mean(keys.map((k) => models[k].cloud[i]).filter(isNum))).filter(isNum);
        return { dayCloud: cl.length ? Math.round(mean(cl)) : null, daySnowIn: day.reduce((a, i) => a + (isNum(blendSnow[i]) ? blendSnow[i] : 0), 0) };
      })(),
    });
  }

  // Current conditions + modeled recent snow.
  let cur = times.findIndex((t) => t.slice(0, 13) === nowKey);
  if (cur < 0) cur = 0;
  const pastSum = (hrs) => {
    let s = 0;
    for (let i = Math.max(0, cur - hrs + 1); i <= cur; i++) if (isNum(blendSnow[i])) s += blendSnow[i];
    return s;
  };
  const near = models.gfs_seamless ? 'gfs_seamless' : keys[0];
  const current = near
    ? {
        tempF: cToF(models[near].temp[cur]),
        windMph: models[near].wind[cur] ?? null,
        gustMph: models[near].gust[cur] ?? null,
        snowLevelFt: snowLevelFt(cur),
        modeled24In: pastSum(24),
        modeled72In: pastSum(72),
        // snowing right now: this hour's or next hour's blended snowfall
        // sky right now (model mean): cloud % and humidity, for the card's weather backdrop
        cloudPct: (() => { const v = keys.map((k) => models[k].cloud[cur]).filter(isNum); return v.length ? Math.round(mean(v)) : null; })(),
        rh: (() => { const v = keys.map((k) => models[k].rh[cur]).filter(isNum); return v.length ? Math.round(mean(v)) : null; })(),
        snowNowIn: Math.max(isNum(blendSnow[cur]) ? blendSnow[cur] : 0, isNum(blendSnow[cur + 1]) ? blendSnow[cur + 1] : 0),
        // this hour only: backs up a dry live weather code
        snowHourIn: isNum(blendSnow[cur]) ? blendSnow[cur] : 0,
        rainShareHour: (() => {
          let l = 0, r = 0;
          for (const k of keys) { const p = models[k].precip[cur], t = models[k].temp[cur]; if (isNum(p) && isNum(t)) { l += p; r += p * (1 - snowFraction(t)); } }
          return l > 0 ? r / l : 0;
        })(),
        // share of models (0-1) with measurable snow this hour or next: "flurries possible"
        snowModelShare: (() => {
          let have = 0, yes = 0;
          for (const k of keys) {
            const wet = [cur, cur + 1].filter((i) => i < n && isNum(models[k].precip[i]) && isNum(models[k].temp[i]));
            if (!wet.length) continue;
            have++; if (wet.some((i) => models[k].precip[i] * snowFraction(models[k].temp[i]) >= 0.1)) yes++;
          }
          return have ? yes / have : 0;
        })(),
        // same, counting even a trace: too weak alone, but meaningful when the mountain's own sensors read saturated air
        snowTraceShare: (() => {
          let have = 0, yes = 0;
          for (const k of keys) {
            const hrs = [cur, cur + 1].filter((i) => i < n && isNum(models[k].precip[i]) && isNum(models[k].temp[i]));
            if (!hrs.length) continue;
            have++; if (hrs.some((i) => models[k].precip[i] * snowFraction(models[k].temp[i]) >= 0.02)) yes++;
          }
          return have ? yes / have : 0;
        })(),
        // precipitation happening now (this hour or next, whichever is wetter) and how much of it is rain
        nowPrecip: (() => {
          let best = { liq: 0, rain: 0 };
          for (const i of [cur, cur + 1]) {
            if (i >= n) continue;
            let l = 0, r = 0, c = 0;
            for (const k of keys) {
              const p = models[k].precip[i], t = models[k].temp[i];
              if (!isNum(p) || !isNum(t)) continue;
              c++; l += p; r += p * (1 - snowFraction(t));
            }
            if (c && l / c > best.liq) best = { liq: l / c, rain: r / c };
          }
          return { liquidIn: best.liq / 25.4, rainShare: best.liq > 0 ? best.rain / best.liq : 0 };
        })(),
        next24In: (() => {
          let s = 0;
          for (let i = cur + 1; i <= Math.min(n - 1, cur + 24); i++) if (isNum(blendSnow[i])) s += blendSnow[i];
          return s;
        })(),
      }
    : null;

  // Next 72 hours, compact rows: [iso hour, snow in, temp °F, gust mph, snow level ft, rain share 0–1, liquid in]
  const hours = [];
  for (let i = cur; i < Math.min(n, cur + 72); i++) {
    let l = 0, rr = 0, c = 0;
    for (const k of keys) { const pp = models[k].precip[i], tt = models[k].temp[i]; if (!isNum(pp) || !isNum(tt)) continue; c++; l += pp; rr += pp * (1 - snowFraction(tt)); }
    const g = mean(keys.map((k) => models[k].gust[i]).filter(isNum)), sl = snowLevelFt(i);
    hours.push([times[i], +(blendSnow[i] || 0).toFixed(2), isNum(blendTemp[i]) ? Math.round(cToF(blendTemp[i])) : null, isNum(g) ? Math.round(g) : null,
      isNum(sl) ? Math.round(sl / 100) * 100 : null, l > 0 ? +(rr / l).toFixed(2) : 0, c ? +(l / c / 25.4).toFixed(3) : 0]);
  }
  return { days, history, current, hours, modelsAvailable: keys, skiDays: true };
}

export function cToF(c) {
  return isNum(c) ? (c * 9) / 5 + 32 : null;
}

/** Fetch + process all resorts. Returns { [resortId]: { base, summit } }. */
export async function loadResorts(resorts, opts = {}) {
  const points = resortPoints(resorts);
  let locs;
  try {
    locs = await fetchForecast(points, opts);
  } catch (e) {
    // Fallback: lighter request (GFS only, 3 days of history) before giving up.
    console.warn('Full forecast failed, retrying lighter request:', e);
    opts.onStage?.(`retrying lighter request (${e.message})`);
    locs = await fetchForecast(points, { ...opts, models: ['gfs_seamless'], pastDays: 3 });
  }
  const out = {};
  // Crunch one point at a time and yield in between, so taps (switching views, scrolling) never wait on a batch.
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  let slice = now();
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    out[pt.resort] ??= {};
    out[pt.resort][pt.level] = processPoint(locs[i], pt.elevFt, opts.nowMs);
    // time-sliced: after ~16 ms of work, give the browser a turn (taps, paints) — no fixed delays
    if (!opts.noYield && typeof MessageChannel === 'function' && now() - slice > 16) {
      await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
      slice = now();
    }
  }
  return out;
}

const addDays = (iso, k) => new Date(Date.parse(`${iso}T12:00:00Z`) + k * 864e5).toISOString().slice(0, 10);

/**
 * Daily snowfall from a resort's own snow report. Dates are REPORT days, like the resort and OpenSnow use:
 * the bar for the 31st is the 24-hour total reported on the morning of the 31st.
 *   snow: { date, h24, h48, h72, d7 } — the resort's rolling totals (null when not published)
 *   log:  { 'YYYY-MM-DD': inches }    — 24-hour totals saved from earlier reports (exact, so they win)
 *   weightOf(date): how much of a multi-day total belongs to that day (e.g. the station's precipitation)
 * Days nobody saved are filled in from the rolling totals: e.g. 72 h − 24 h is what fell on the two days before.
 * Returns Map(date → inches); days the report can't account for are left out.
 */
export function reportedDaily(snow, log = {}, weightOf = () => null) {
  const out = new Map(Object.entries(log || {}).filter(([, v]) => isNum(v)));
  if (!snow?.date) return out;
  if (isNum(snow.h24)) out.set(snow.date, snow.h24);
  for (const [total, n] of [[snow.h48, 2], [snow.h72, 3], [snow.d7, 7]]) {
    if (!isNum(total)) continue;
    const dates = Array.from({ length: n }, (_, k) => addDays(snow.date, -k));
    const missing = dates.filter((d) => !out.has(d));
    if (!missing.length) continue;
    const left = Math.max(0, total - dates.reduce((a, d) => a + (out.get(d) || 0), 0));
    const w = missing.map((d) => { const v = weightOf(d); return isNum(v) && v > 0 ? v : 0; });
    const sum = w.reduce((a, b) => a + b, 0);
    missing.forEach((d, i) => out.set(d, sum > 0 ? (left * w[i]) / sum : left / missing.length));
  }
  return out;
}

/**
 * Past-day bars: resort report first, then the SNOTEL station, then the model.
 *   daily: the station's per-day rows from /api/snotel (also report days). today: local date at the resort.
 * With reported data the list runs through today (this morning's report), as OpenSnow's does.
 */
export function pastDays({ history = [], today, snow, log, daily = [] }, count = 15) {
  const station = new Map(daily.map((d) => [d.date, d]));
  const model = new Map(history.map((d) => [d.date, d]));
  const before = (date) => model.get(addDays(date, -1)); // the 24 h leading up to that morning
  const precipKnown = daily.some((d) => isNum(d.precipIn));
  const rep = reportedDaily(snow, log, (date) => (precipKnown ? station.get(date)?.precipIn : before(date)?.snow));
  const observed = (date) => rep.get(date) ?? station.get(date)?.newIn ?? null;
  const dates = history.map((d) => d.date);
  if (today && isNum(observed(today))) dates.push(today);
  const any = dates.some((d) => isNum(observed(d)));
  return dates.slice(-count).map((date) => {
    const v = observed(date);
    if (isNum(v)) return { date, snow: v, src: 'rep' };
    const m = (any && before(date)) || model.get(date);
    return { date, snow: m?.snow ?? 0, mixed: m?.mixed, liquidIn: m?.liquidIn, rainIn: m?.rainIn, src: 'est' };
  });
}

export const sumDays = (days, from, count) =>
  days.slice(from, from + count).reduce((a, d) => a + (d.snow || 0), 0);
