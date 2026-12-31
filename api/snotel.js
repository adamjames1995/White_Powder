// Proxy + parse NRCS SNOTEL hourly data (last 72 h): snow depth, SWE, temperature.
// Returns observed new snow over 24/72 h estimated from snow-depth rise.
export function parseSnotelCsv(csv) {
  const rows = csv
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('#'))
    .slice(1) // header
    .map((l) => {
      const [time, snwd, wteq, tobs] = l.split(',');
      const num = (v) => (v === undefined || v.trim() === '' ? null : Number(v));
      return { time: time.trim(), depth: num(snwd), swe: num(wteq), tempF: num(tobs) };
    })
    .filter((r) => r.time);
  const withDepth = rows.filter((r) => Number.isFinite(r.depth));
  if (!withDepth.length) return { depthIn: null, new24In: null, new72In: null, rows: rows.length };

  // Median of last 3 readings damps sensor noise.
  const last3 = withDepth.slice(-3).map((r) => r.depth).sort((a, b) => a - b);
  const now = last3[Math.floor(last3.length / 2)];
  const window = (hrs) => withDepth.slice(-hrs - 1, -1).map((r) => r.depth);
  const rise = (hrs) => {
    const w = window(hrs);
    return w.length ? Math.max(0, now - Math.min(...w)) : null;
  };
  const latest = rows[rows.length - 1];
  const sweRows = rows.filter((r) => Number.isFinite(r.swe));
  return {
    time: withDepth[withDepth.length - 1].time,
    depthIn: Math.round(now),
    new24In: rise(24),
    new72In: rise(72),
    sweIn: sweRows.length ? sweRows[sweRows.length - 1].swe : null,
    tempF: latest.tempF,
  };
}

/**
 * Daily CSV (start-of-day depth, SWE, accumulated precip, then the day's average temp) → new snow per REPORT day:
 * the row for day D covers the 24 h ending at the start of D, matching how resorts date their snow reports.
 * Depth change alone misses snow that fell while the pack settled, so when it was cold enough to snow we also
 * count the water the pack gained (never more than what fell) at 10:1, and keep whichever is larger.
 */
export function parseSnotelDailyCsv(csv) {
  const rows = csv.split('\n').filter((l) => l.trim() && !l.startsWith('#')).slice(1)
    .map((l) => {
      const [date, ...rest] = l.split(',');
      const [depth, swe, prec, tavg] = [0, 1, 2, 3].map((i) => { const v = rest[i]; return v === undefined || v.trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v); });
      return { date: date.trim().slice(0, 10), depth, swe, prec, tavg };
    })
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date));
  const out = [];
  const gain = (a, b) => (a == null || b == null ? null : Math.max(0, b - a));
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    const rise = gain(a.depth, b.depth), swe = gain(a.swe, b.swe), prec = gain(a.prec, b.prec);
    const fromWater = swe != null && prec != null && a.tavg != null && a.tavg <= 32 ? Math.min(swe, prec) * 10 : 0;
    out.push({ date: b.date, newIn: rise == null ? null : Math.round(Math.max(rise, fromWater) * 10) / 10, precipIn: prec == null ? null : Math.round(prec * 100) / 100 });
  }
  return out;
}

export default async function handler(req, res) {
  const triplet = String(req.query.triplet || '');
  if (!/^\d+:[A-Z]{2}:SNTL$/i.test(triplet)) return res.status(400).json({ error: 'bad triplet' });
  const url = `https://wcc.sc.egov.usda.gov/reportGenerator/view_csv/customSingleStationReport/hourly/${triplet}%7Cid=%22%22%7Cname/-72,0/SNWD::value,WTEQ::value,TOBS::value`;
  try {
    const dailyUrl = `https://wcc.sc.egov.usda.gov/reportGenerator/view_csv/customSingleStationReport/daily/${triplet}%7Cid=%22%22%7Cname/-16,0/SNWD::value,WTEQ::value,PREC::value,TAVG::value`;
    const [r, rd] = await Promise.all([fetch(url), fetch(dailyUrl).catch(() => null)]);
    if (!r.ok) throw new Error(`NRCS ${r.status}`);
    const out = parseSnotelCsv(await r.text());
    out.daily = rd && rd.ok ? parseSnotelDailyCsv(await rd.text()) : [];
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    res.status(200).json({ triplet, ...out });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
}
