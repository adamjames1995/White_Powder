import test from 'node:test';
import assert from 'node:assert/strict';
import { snowQuality, windHolds, crowdLevel, powderScore, stormTimeline } from '../lib/insights.js';

test('snow quality from ratio and freeze–thaw', () => {
  assert.equal(snowQuality({ snow: 10, liquidIn: 0.5 }).key, 'blower');
  assert.equal(snowQuality({ snow: 8, liquidIn: 1 }).key, 'dense');
  assert.equal(snowQuality({ snow: 0, liquidIn: 0, hiF: 45, loF: 25 }).key, 'corn');
  assert.equal(snowQuality({ snow: 0, liquidIn: 0, hiF: 30, loF: 18 }, [{ rainIn: 0.4 }]).key, 'ice');
});
test('wind holds flag exposed lifts', () => {
  const w = windHolds('palisades', { dayGustMph: 58 });
  assert.ok(w.lifts.find((l) => l.name === 'KT-22' && l.odds === 'likely'));
  assert.equal(windHolds('palisades', { dayGustMph: 20 }).lifts.length, 0);
});
test('crowds: Saturday powder day in Christmas week is packed; Tuesday is quiet', () => {
  assert.equal(crowdLevel('2026-12-26', { recentSnowIn: 10 }).label, 'Chaos');
  assert.equal(crowdLevel('2027-01-12').label, 'Quiet');
});
test('powder score rewards fresh light snow, penalizes wind and long drives', () => {
  const days = [{ snow: 2, liquidIn: .2, hiF: 28, loF: 18 }, { snow: 14, liquidIn: .8, hiF: 26, loF: 15 }];
  const a = powderScore({ days, i: 1, summitDay: { dayGustMph: 20 }, resortId: 'kirkwood', driveMin: 180 });
  const b = powderScore({ days, i: 1, summitDay: { dayGustMph: 70 }, resortId: 'kirkwood', driveMin: 420 });
  assert.ok(a.score > b.score && a.score >= 65, `${a.score} vs ${b.score}`);
});
test('storm timeline finds start, peak and chain risk', () => {
  const hours = Array.from({ length: 72 }, (_, k) => [`2026-12-04T${String(k % 24).padStart(2, '0')}:00`, k >= 10 && k < 20 ? 0.8 : 0, 25, 30, 5000, 0, k >= 10 && k < 20 ? .07 : 0]);
  const s = stormTimeline(hours, 'palisades');
  assert.equal(s.start, hours[10][0]); assert.ok(s.total > 7); assert.ok(s.chains);
});
test('bluebird day after a storm, cold to the base, beats the same snow under overcast', () => {
  const mk = (cloud) => [{ snow: 10, liquidIn: .7, hiF: 24, loF: 14 }, { snow: 0, liquidIn: 0, hiF: 26, loF: 12, dayCloud: cloud, daySnowIn: 0 }];
  const sun = powderScore({ days: mk(10), i: 1, summitDay: { dayGustMph: 12 }, baseDay: { hiF: 30 }, resortId: 'palisades' });
  const grey = powderScore({ days: mk(95), i: 1, summitDay: { dayGustMph: 12 }, baseDay: { hiF: 30 }, resortId: 'palisades' });
  assert.ok(sun.score - grey.score >= 6, `${sun.score} vs ${grey.score}`);
});
test('base above freezing costs a little; freezing to the base helps', () => {
  const days = [{ snow: 0 }, { snow: 0, liquidIn: 0, hiF: 28, loF: 15 }];
  const t = (baseHi) => powderScore({ days, i: 1, summitDay: { dayGustMph: 25 }, baseDay: { hiF: baseHi }, resortId: 'kirkwood' }).parts.find((p) => p[0] === 'Weather')[1];
  assert.ok(t(30) > t(34) && t(34) > t(42), `${t(30)} ${t(34)} ${t(42)}`);
});
test('day after a 10-inch storm that started as rain is powder, not ice, and scores well', () => {
  const days = [{ snow: 1, rainIn: .3, liquidIn: .5, hiF: 34, loF: 28 }, { snow: 10, rainIn: .15, liquidIn: .9, hiF: 27, loF: 18 }, { snow: 0, liquidIn: 0, hiF: 26, loF: 14, dayCloud: 10, daySnowIn: 0 }];
  const q = snowQuality(days[2], days.slice(0, 2));
  assert.equal(q.key, 'powder');
  const p = powderScore({ days, i: 2, summitDay: { dayGustMph: 15 }, baseDay: { hiF: 30 }, resortId: 'palisades' });
  assert.ok(p.score >= 70, `score ${p.score}`);
});

test('parts always add up to the score and each stays within its max', () => {
  const days = [{ snow: 3, liquidIn: .3, hiF: 30, loF: 20 }, { snow: 12, liquidIn: .7, hiF: 25, loF: 12, dayCloud: 5, daySnowIn: 0 }];
  const p = powderScore({ days, i: 1, summitDay: { dayGustMph: 10 }, baseDay: { hiF: 28 }, resortId: 'palisades', crowd: { label: 'Busy' } });
  assert.equal(p.parts.reduce((a, x) => a + x[1], 0), p.score);
  assert.equal(p.parts.reduce((a, x) => a + x[2], 0), 100);
  for (const x of p.parts) assert.ok(x[1] >= 0 && x[1] <= x[2]);
});
