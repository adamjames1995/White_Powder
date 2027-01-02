import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Nothing else imports app.js (it needs a browser), so a syntax slip there would otherwise reach production.
test('app.js parses', () => {
  const r = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: readFileSync(new URL('../app.js', import.meta.url)), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
