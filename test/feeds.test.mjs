import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveFeed } from '../api/status.js';
test('feeds resolve by id and by location', () => {
  assert.equal(resolveFeed('crystal-mountain')[1].type, 'mtnpowder');
  assert.equal(resolveFeed('', 39.6403, -106.3742, 'Vail')[0], 'vail');           // Vail by coordinates
  assert.equal(resolveFeed('', 45.2858, -111.4012, 'Big Sky Resort')[0], 'big-sky');
  assert.equal(resolveFeed('', 43.587, -110.828, 'Jackson Hole')[1].type, 'json');
  assert.equal(resolveFeed('', 10, 10, 'Nowhere')[1], null);
});
import { pageLiftCount } from '../api/status.js';
test('page lift count fallback', () => {
  assert.deepEqual(pageLiftCount('<div><span>6</span> / <span>13</span> Lifts Open</div>'), { open: 6, total: 13 });
  assert.equal(pageLiftCount('<p>nothing</p>'), null);
});
