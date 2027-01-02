import test from 'node:test';
import assert from 'node:assert/strict';
import { precipNow, skyKind, camStale, camAge } from '../lib/wxnow.js';
import { trackImage, ownAge } from '../api/webcams.js';

const now = Date.UTC(2027, 0, 2, 10), live = (x, min = 5) => ({ cloud: 100, rh: 80, code: 3, at: now - min * 60e3, ...x });

test('dry live code: snow in the blend this hour still shows light snow', () => {
  assert.equal(precipNow(live(), { snowHourIn: 0.3, snowModelShare: 0.5 }, now).label, 'Light snow');
  assert.equal(precipNow(live(), { snowHourIn: 0, snowNowIn: 0.3, snowModelShare: 1 }, now), null); // only next hour
  assert.equal(precipNow(live(), { snowHourIn: 0.1, snowModelShare: 0.34 }, now), null); // one model: flurries, not snow
  assert.equal(precipNow(live(), { snowHourIn: 0.1, snowModelShare: 1, rainShareHour: 0.6 }, now), null);
});
test('live precipitation wins; an old live code is ignored', () => {
  assert.equal(precipNow(live({ code: 73 }), {}, now).label, 'Snowing');
  assert.equal(precipNow(live({ code: 75 }), { gustMph: 40 }, now).kind, 'blizzard');
  assert.equal(precipNow(live({ code: 73 }, 41), {}, now), null);
  assert.equal(precipNow(live({}, 41), { snowNowIn: 0.2 }, now).label, 'Snowing');
});
test('flurries possible only when cloudy and models split', () => {
  assert.equal(skyKind(live(), { snowModelShare: 0.34 }, true, now), 'flurries');
  assert.equal(skyKind(live(), { snowModelShare: 0 }, true, now), 'cloudy');
  assert.equal(skyKind(live({ cloud: 30 }), { snowModelShare: 1 }, true, now), 'partly');
  assert.equal(skyKind(live({ code: 45 }), { snowModelShare: 1 }, true, now), 'fog');
  assert.equal(skyKind(live({ cloud: 10 }, 60), { cloudPct: 95, rh: 50 }, true, now), 'cloudy');
  assert.equal(skyKind(null, null, true, now), null);
});
test('cam age', () => {
  const at = (m) => ({ updated: now - m * 60e3 });
  assert.equal(camStale(at(44), now), false); assert.equal(camStale(at(46), now), true); assert.equal(camStale({}, now), false);
  assert.equal(camAge({ ...at(630), atLeast: true }, now), '11 h+ old'); assert.equal(camAge(at(50), now), '50 min old'); assert.equal(camAge({}), '');
  assert.deepEqual(trackImage({ h: 'a', at: 1 }, 'a', 9), { h: 'a', at: 1 }); assert.deepEqual(trackImage({ h: 'a', at: 1 }, 'b', 9), { h: 'b', at: 9 });
});
test('a frozen cam ages, a changed one resets, no Redis means unknown', async (t) => {
  const url = 'https://cdn-www.ozolio.com/pub.api?cmd=avatar&oid=CID_PGUS00000B0B', db = new Map(); let pic = 'one';
  const store = async (c, k, v) => (c === 'GET' ? db.get(k) ?? null : void db.set(k, v));
  t.mock.method(globalThis, 'fetch', async () => new Response(pic, { headers: { 'content-type': 'image/jpeg' } }));
  assert.equal((await ownAge(url, { store, now: 1000 })).updated, 1000);
  assert.equal((await ownAge(url, { store, now: 9000 })).updated, 1000);
  pic = 'two'; assert.equal((await ownAge(url, { store, now: 9500 })).updated, 9500);
  assert.equal(await ownAge(url, { store: async () => { throw new Error('no redis'); } }), null);
  assert.equal(await ownAge('https://example.com/a.jpg', { store }), null);
});
