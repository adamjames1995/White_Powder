// "What's it doing right now" for the card and the resort page. Pure functions, so they can be tested.
export const LIVE_MAX_MS = 40 * 60e3; // a live weather code older than this is ignored (it refreshes every 20 min)

const LIVE_WX = { 71: ['light', 'Light snow', 7], 77: ['light', 'Snow grains', 7], 85: ['light', 'Snow showers', 7], 73: ['mod', 'Snowing', 16], 75: ['heavy', 'Heavy snow', 28], 86: ['heavy', 'Heavy snow showers', 28],
  61: ['mix', 'Light rain', 12], 63: ['mix', 'Rain', 12], 65: ['mix', 'Heavy rain', 12], 66: ['mix', 'Freezing rain', 12], 67: ['mix', 'Freezing rain', 12], 80: ['mix', 'Rain showers', 12], 81: ['mix', 'Rain showers', 12], 82: ['mix', 'Rain showers', 12], 51: ['mix', 'Drizzle', 12], 53: ['mix', 'Drizzle', 12], 55: ['mix', 'Drizzle', 12], 56: ['mix', 'Freezing drizzle', 12], 57: ['mix', 'Freezing drizzle', 12] };
const LIGHT = { kind: 'light', label: 'Light snow', n: 7 };

/** The live check, or null when it's missing or too old to trust. */
export const freshLive = (live, now = Date.now()) => { const t = live?.obsAt ?? live?.at; return Number.isFinite(t) && now - t <= LIVE_MAX_MS ? live : null; };

export const STATION_MAX_MS = 60 * 60e3;
/** st: the resort's own weather station { rh, tempF, sky, at }. True when it says snow, or when its air is saturated and
 *  below freezing while at least half the models have a trace of snow (light mountain snow that each model alone rounds away). */
export function stationSnow(st, c, now = Date.now()) {
  if (!st || !Number.isFinite(st.at) || Math.abs(now - st.at) > STATION_MAX_MS) return false;
  if (/snow|flurr/i.test(st.sky || '') && !/blowing|chance|possible/i.test(st.sky)) return true;
  return st.rh >= 95 && Number.isFinite(st.tempF) && st.tempF <= 32 && (c?.snowTraceShare || 0) >= 0.5;
}

/** What's falling. A live code that reports precipitation wins. A dry live code is one model's guess at one point and
 *  misses light mountain snow, so if the blend has snow this hour and at least half the models agree, we still say light snow. */
export function precipNow(live, c, now = Date.now(), station = null) {
  live = freshLive(live, now); c = c || {};
  if (live && Number.isFinite(live.code)) {
    const w = LIVE_WX[live.code];
    if (w) return w[0] === 'heavy' && (c.gustMph || 0) >= 35 ? { kind: 'blizzard', label: 'Blizzard', n: 40 } : { kind: w[0], label: w[1], n: w[2] };
    return (c.snowHourIn || 0) >= 0.02 && (c.snowModelShare || 0) >= 0.5 && (c.rainShareHour || 0) <= 0.25 || stationSnow(station, c, now) ? { ...LIGHT } : null;
  }
  const snow = c.snowNowIn || 0, liq = c.nowPrecip?.liquidIn || 0, rain = c.nowPrecip?.rainShare || 0;
  if (liq >= 0.01 && rain > 0.25 && rain <= 0.85) return { kind: 'mix', label: 'Rain/snow', n: 12 };
  if (snow < 0.02 || rain > 0.85) return stationSnow(station, c, now) ? { ...LIGHT } : null;
  if (snow >= 0.3 && (c.gustMph || 0) >= 35) return { kind: 'blizzard', label: 'Blizzard', n: 40 };
  if (snow >= 0.5) return { kind: 'heavy', label: 'Heavy snow', n: 28 };
  if (snow >= 0.15) return { kind: 'mod', label: 'Snowing', n: 16 };
  return { ...LIGHT };
}

/** Sky when nothing is definitely falling: fog, flurries, cloudy, partly, clear (or null on a clear night). */
export function skyKind(live, cur, day, now = Date.now()) {
  live = freshLive(live, now);
  const c = live ? { cloudPct: live.cloud, rh: live.rh, code: live.code } : cur;
  if (!c || !Number.isFinite(c.cloudPct)) return null;
  if (c.code === 45 || c.code === 48) return 'fog';
  // cloudy, and at least 3 in 10 models have some snow this hour or next
  if (c.cloudPct > 60 && (cur?.snowModelShare || 0) >= 0.3) return 'flurries';
  if (Number.isFinite(c.rh) && c.rh >= 94 && c.cloudPct >= 90) return 'fog'; // inside the cloud deck = fog on the hill
  if (c.cloudPct <= 25) return day ? 'clear' : null;
  if (c.cloudPct <= 60) return day ? 'partly' : 'cloudy';
  return 'cloudy';
}

// ---- cam picture age ----
export const CAM_STALE_MS = 45 * 60e3;
/** cam: { updated: ms the picture was last known to change }. */
export const camStale = (cam, now = Date.now()) => Number.isFinite(cam?.updated) && now - cam.updated > CAM_STALE_MS;
export function camAge(cam, now = Date.now()) {
  if (!Number.isFinite(cam?.updated)) return '';
  const m = Math.max(0, Math.round((now - cam.updated) / 60e3));
  const t = m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} days`;
  return cam.atLeast ? `${t}+ old` : `${t} old`;
}
