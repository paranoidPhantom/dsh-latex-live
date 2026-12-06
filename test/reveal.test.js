import test from 'node:test';
import assert from 'node:assert/strict';
import { revealProgress } from '../src/reveal.js';

test('reveal grows from zero to natural size within half a second', () => {
  assert.equal(revealProgress(-1), 0);
  assert.equal(revealProgress(0), 0);
  assert.ok(revealProgress(120) > 0 && revealProgress(120) < 1);
  assert.ok(revealProgress(240) > revealProgress(120));
  assert.equal(revealProgress(480), 1);
  assert.equal(revealProgress(500), 1);
});
