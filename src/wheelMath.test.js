import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ACTIVITIES,
  fisherYatesShuffle,
  getIndexAtPointer,
  getRotationForIndex,
  randomInteger,
} from './wheelMath.js';

test('every activity index lands under the pointer at its target rotation', () => {
  for (const count of [1, 2, 13, 37, 100]) {
    for (let index = 0; index < count; index += 1) {
      const rotation = getRotationForIndex(index, count);
      assert.equal(getIndexAtPointer(rotation, count), index);
    }
  }
});

test('wheel index selection wraps rotations and rejects an empty wheel', () => {
  assert.equal(getIndexAtPointer(-Math.PI * 4, 13), 0);
  assert.equal(getIndexAtPointer(0, 0), -1);
});

test('shuffle preserves every activity without mutating the original list', () => {
  const original = [...DEFAULT_ACTIVITIES];
  const shuffled = fisherYatesShuffle(original);
  assert.deepEqual([...shuffled].sort(), [...original].sort());
  assert.deepEqual(original, DEFAULT_ACTIVITIES);
});

test('secure random index stays within its requested range', () => {
  for (let count = 1; count <= 100; count += 1) {
    for (let sample = 0; sample < 10; sample += 1) {
      const index = randomInteger(count);
      assert.ok(Number.isInteger(index) && index >= 0 && index < count);
    }
  }
});
