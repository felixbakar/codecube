import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/app/store.js';
import { farmProgress } from '../src/farm/progress.js';
import { flowers, meadow, parts } from '../src/farm/parts.js';
import { levels } from '../src/levels/index.js';
import { Shape } from '../src/scene/geometry.js';

const memory = () => ({ get: async () => undefined, set: async () => {} });
const solid = (build) => {
  const shape = new Shape();
  build(shape);
  assert.ok(shape.vertices.length > 0 && shape.vertices.length % 3 === 0);
  assert.ok(shape.vertices.flat().every(Number.isFinite));
};

test('there is a part of the farm for every level', () => {
  assert.ok(parts.length >= levels.length, `${levels.length} levels need as many parts, but there are ${parts.length}`);
  assert.equal(new Set(parts.map((part) => part.name)).size, parts.length);
});

test('every part of the farm can be drawn', () => {
  for (const part of parts) {
    solid(part.build);
    assert.equal(part.at.length, 2, part.name);
  }
  solid(meadow);
  solid(flowers(levels.length * 2));
});

test('a solved level builds one part, and the other stars grow flowers', () => {
  const store = new Store(memory());
  assert.deepEqual(farmProgress(store), { built: 0, total: levels.length, flowers: 0, next: parts[0] });
  store.addStars(levels[0].id, { clear: true, short: false, hand: true });
  store.addStars(levels[5].id, { clear: true, short: true, hand: true });
  assert.deepEqual(farmProgress(store), { built: 2, total: levels.length, flowers: 3, next: parts[2] });
});
