import test from 'node:test';
import assert from 'node:assert/strict';
import { snowFraction, slr, hourlySnowIn, processPoint, forecastUrl, resortPoints, MODELS, reportedDaily, pastDays, upcomingDays } from '../lib/snow.js';
import { precipType } from '../lib/detail.js';
import { RESORTS } from '../lib/resorts.js';
import { parseSnotelCsv, parseSnotelDailyCsv } from '../api/snotel.js';

test('rain/snow split', () => {
  assert.equal(snowFraction(-5), 1);
  assert.equal(snowFraction(1), 0.5);
  assert.equal(snowFraction(3), 0);
});

test('SLR increases as it gets colder, clamped', () => {
  assert.ok(slr(-10) > slr(-2));
  assert.ok(slr(0) < 12);
  assert.equal(slr(-40), 25);
  assert.equal(slr(5), 5);
});

test('1 inch of water at -6 C ≈ 15-17 inches of snow', () => {
  const s = hourlySnowIn(25.4, -6);
  assert.ok(s > 14 && s < 18, `got ${s}`);
  assert.equal(hourlySnowIn(10, 5), 0);
  assert.equal(hourlySnowIn(null, -5), null);
});

function fakeLoc({ days = 4, tempC = -4, precipPerHr = 1, offset = -28800 }) {
  const n = days * 24;
  const start = Date.UTC(2026, 10, 22, 0) ; // local midnight Nov 22 (strings are local)
  const time = Array.from({ length: n }, (_, i) => new Date(start + i * 3600e3).toISOString().slice(0, 16));
  const hourly = { time };
  MODELS.forEach(({ key }, m) => {
    hourly[`temperature_2m_${key}`] = time.map(() => tempC);
    // ECMWF wetter; GEM ends after 2 days (nulls)
    hourly[`precipitation_${key}`] = time.map((_, i) => (key === 'gem_seamless' && i >= 48 ? null : precipPerHr * (1 + m * 0.5)));
    hourly[`freezing_level_height_${key}`] = time.map(() => 1500);
    hourly[`wind_speed_10m_${key}`] = time.map(() => 20);
    hourly[`wind_gusts_10m_${key}`] = time.map(() => 40);
  });
  return { utc_offset_seconds: offset, hourly };
}

test('processPoint builds daily blend, range and current', () => {
  const nowMs = Date.UTC(2026, 10, 22, 12 + 8); // noon local PST
  const out = processPoint(fakeLoc({}), 8000, nowMs);
  assert.equal(out.days.length, 4);
  const d0 = out.days[0];
  assert.equal(d0.date, '2026-11-22');
  assert.equal(d0.nModels, 3);
  assert.ok(d0.min < d0.snow && d0.snow < d0.max);
  const d3 = out.days[3];
  assert.equal(d3.nModels, 2, 'GEM drops out after its horizon');
  assert.ok(Math.abs(out.current.tempF - 24.8) < 0.01);
  assert.ok(out.current.modeled24In > 0 && out.current.next24In > 0);
  assert.equal(Math.round(out.current.snowLevelFt), Math.round(1500 * 3.28084 - 1000));
});

test('warm day produces no snow', () => {
  const out = processPoint(fakeLoc({ tempC: 6 }), 4000, Date.UTC(2026, 10, 22, 20));
  assert.ok(out.days.every((d) => d.snow === 0));
});

test('forecast URL has 15 points for 5 resorts and right elevation in meters', () => {
  const pts = resortPoints(RESORTS);
  assert.equal(pts.length, 15);
  const u = new URL(forecastUrl(pts));
  assert.equal(u.searchParams.get('elevation').split(',').length, 15);
  assert.equal(u.searchParams.get('elevation').split(',')[2], String(Math.round(9050 / 3.28084)));
  assert.equal(u.searchParams.get('elevation').split(',')[1], String(Math.round(7625 / 3.28084)));
  assert.equal(u.searchParams.get('forecast_days'), '16');
});

test('SNOTEL CSV parsing estimates new snow from depth rise', () => {
  const lines = ['#comment', '#more', 'Date,Snow Depth (in),Snow Water Equivalent (in),Air Temperature Observed (degF)'];
  for (let h = 0; h < 73; h++) {
    const depth = h < 48 ? 30 : 30 + (h - 48) * 0.5; // +12" over last 24 h
    lines.push(`2026-11-${String(19 + Math.floor(h / 24)).padStart(2, '0')} ${String(h % 24).padStart(2, '0')}:00,${depth},${(8 + h * 0.01).toFixed(2)},${h === 72 ? '' : 25}`);
  }
  const o = parseSnotelCsv(lines.join('\n'));
  assert.equal(o.depthIn, 42);
  assert.ok(o.new24In >= 11 && o.new24In <= 12.5, `got ${o.new24In}`);
  assert.ok(o.new72In >= o.new24In);
});

test('SNOTEL daily CSV gives per-day new snow from depth change', () => {
  const csv = ['#x', 'Date,Snow Depth (in) Start of Day Values', '2026-11-18,30', '2026-11-19,36', '2026-11-20,34', '2026-11-21,', '2026-11-22,40'].join('\n');
  const d = parseSnotelDailyCsv(csv);
  assert.deepEqual(d.map((x) => x.newIn), [6, 0, null, null]);
  assert.equal(d[0].date, '2026-11-19'); // reported the morning after
});

test('processPoint splits past days into history', () => {
  const nowMs = Date.UTC(2026, 10, 24, 20); // Nov 24 noon PST; fake data starts Nov 22
  const out = processPoint(fakeLoc({}), 8000, nowMs);
  assert.deepEqual(out.history.map((d) => d.date), ['2026-11-22', '2026-11-23']);
  assert.equal(out.days[0].date, '2026-11-24');
});

test('detail: Day/Night periods, SLR, precip type, hourly per date', async () => {
  const { buildDetail, precipType, compass } = await import('../lib/detail.js');
  const n = 72, start = Date.UTC(2026, 10, 22, 0);
  const time = Array.from({ length: n }, (_, i) => new Date(start + i * 3600e3).toISOString().slice(0, 16));
  const h = { time };
  for (const { key } of MODELS) {
    h[`temperature_2m_${key}`] = time.map((_, i) => (i < 30 ? -5 : 4));
    h[`apparent_temperature_${key}`] = time.map(() => -10);
    h[`relative_humidity_2m_${key}`] = time.map(() => 80);
    h[`precipitation_${key}`] = time.map((_, i) => (i >= 18 && i < 42 ? 1 : 0));
    h[`wind_speed_10m_${key}`] = time.map(() => 10);
    h[`wind_direction_10m_${key}`] = time.map(() => 112.5);
    h[`wind_gusts_10m_${key}`] = time.map(() => 20);
    h[`cloud_cover_${key}`] = time.map(() => 90);
  }
  const d = buildDetail({ utc_offset_seconds: 0, hourly: h }, 8000, Date.UTC(2026, 10, 22, 10));
  assert.equal(d.periods[0].date, '2026-11-22');
  assert.equal(d.periods[0].part, 'Day');
  const night = d.periods[1];
  assert.equal(night.part, 'Night');
  assert.equal(night.type, 'snow');
  assert.ok(night.snowIn > 3 && night.slr >= 15, JSON.stringify({ s: night.snowIn, slr: night.slr }));
  assert.equal(d.periods[2].type, 'rain');
  assert.equal(compass(112.5), 'ESE');
  assert.equal(precipType(0, 0), 'none');
  assert.equal(night.pop, 100);
  assert.equal(d.hours.filter((x) => x.date === '2026-11-23').length, 24);
});

// Real station rows and resort totals from Palisades, Dec 31 2026 (OpenSnow showed 66" for the 27th–31st).
const PALI_CSV = ['#x', 'Date,Depth,SWE,Precip,Tavg', '2026-12-24,39,11.1,12.60,', '2026-12-25,31,10.4,12.60,', '2026-12-26,36,10.8,13.00,', '2026-12-27,44,12.2,14.40,',
  '2026-12-28,41,12.2,14.40,', '2026-12-29,36,11.0,14.60,', '2026-12-30,34,11.3,16.30,', '2026-12-31,40,16.4,18.00,'].join('\n');
const PALI = { date: '2026-12-31', time: '2026-12-31T10:47', h24: 26, h48: null, h72: 49, d7: 71 };
const hist = ['25', '26', '27', '28', '29', '30'].map((d) => ({ date: `2026-12-${d}`, snow: 1 }));

test('past bars match the resort report even while the snowpack settles', () => {
  const p = pastDays({ history: hist, today: '2026-12-31', snow: PALI, daily: parseSnotelDailyCsv(PALI_CSV) });
  assert.equal(p.at(-1).date, '2026-12-31');
  assert.deepEqual(p.slice(-5).map((d) => Math.round(d.snow)), [17, 0, 2, 21, 26]);
  assert.equal(Math.round(p.slice(-5).reduce((a, d) => a + d.snow, 0)), 66);
});

test('saved daily reports win over the split of multi-day totals', () => {
  const m = reportedDaily(PALI, { '2026-12-30': 19 });
  assert.equal(m.get('2026-12-30'), 19);
  assert.equal(m.get('2026-12-29'), 4);
  assert.equal(Math.round([...m.values()].reduce((a, b) => a + b, 0)), 71);
});

test('no report or station: past days stay modeled and end yesterday', () => {
  const p = pastDays({ history: hist, today: '2026-12-31' });
  assert.equal(p.at(-1).date, '2026-12-30');
  assert.ok(p.every((d) => d.src === 'est' && d.snow === 1));
});

test('station counts cold snowfall hidden by settling, but not rain', () => {
  const csv = (t) => ['#x', 'h', `2026-12-01,40,10,12,${t}`, '2026-12-02,40,11,13,'].join('\n');
  assert.equal(parseSnotelDailyCsv(csv(25))[0].newIn, 10);
  assert.equal(parseSnotelDailyCsv(csv(38))[0].newIn, 0);
});

test('modeled past days keep their rain share, so bars can be colored snow / mix / rain', () => {
  const rainy = hist.map((d) => ({ ...d, liquidIn: 1, rainIn: 0.9 }));
  const p = pastDays({ history: rainy, today: '2026-12-31' });
  assert.ok(p.every((d) => precipType(d.liquidIn, d.rainIn) === 'rain'));
  assert.equal(precipType(1, 0.5), 'mix');
  assert.equal(precipType(1, 0.1), 'snow');
});

test('ski days run 3 pm to 3 pm: evening snow counts for tomorrow, and none is lost at the 3 pm switch', () => {
  const n = 96, time = Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 11, 30) + i * 3600e3).toISOString().slice(0, 16));
  const run = (wet, hour) => {
    const hourly = { time };
    for (const { key } of MODELS) {
      hourly[`temperature_2m_${key}`] = time.map(() => -5);
      hourly[`precipitation_${key}`] = time.map((t) => (wet.includes(t) ? 1 : 0));
    }
    return processPoint({ utc_offset_seconds: 0, hourly }, 8000, Date.UTC(2026, 11, 31, hour)).days;
  };
  const wetDay = (t) => run([t], 12).filter((d) => d.snow > 0).map((d) => d.date);
  assert.deepEqual(wetDay('2026-12-30T22:00'), ['2026-12-31'], 'last night is today');
  assert.deepEqual(wetDay('2026-12-31T15:00'), ['2026-12-31'], 'the hour ending 3 pm is still today');
  assert.deepEqual(wetDay('2026-12-31T16:00'), ['2027-01-01'], 'the hour after is tomorrow');
  const days = run(['2026-12-31T20:00'], 16);
  assert.equal(upcomingDays(days, '2026-12-31', 14)[0].date, '2026-12-31');
  assert.equal(upcomingDays(days, '2026-12-31', 15)[0].date, '2027-01-01');
  assert.ok(upcomingDays(days, '2026-12-31', 15)[0].snow > 0, "tonight's snow is in tomorrow's bar");
});
