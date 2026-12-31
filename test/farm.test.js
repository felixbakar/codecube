import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/app/store.js';
import { farmProgress, isOpen, nextOnPath } from '../src/farm/progress.js';
import { flowers, isAcrossTheRoad, meadow, pieces, ROCKET_PIECES, spinning, still, together } from '../src/farm/parts.js';
import { runInstantly } from '../src/game/rules.js';
import { commands, constants } from '../src/game/commands.js';
import { createWorld } from '../src/game/world.js';
import { compile } from '../src/cpp/index.js';
import { course, findLevel, levels } from '../src/levels/index.js';
import { arrivals } from '../src/scene/farmland.js';
import { Shape } from '../src/scene/geometry.js';

const memory = () => ({ get: async () => undefined, set: async () => {} });
const ALL = { clear: true, short: true, hand: true };
const solid = (build, name) => {
  const shape = new Shape();
  build(shape);
  assert.ok(shape.vertices.length > 0 && shape.vertices.length % 3 === 0, name);
  assert.ok(shape.vertices.flat().every(Number.isFinite), name);
};
const run = (id, code) => runInstantly(compile(code, commands, constants), createWorld(findLevel(id).layout));

test('every piece of the farm can be drawn', () => {
  const names = Object.keys(pieces);
  for (const name of names) solid(pieces[name].build, name);
  solid(together(still(names)));
  assert.equal(still(names).length + spinning(names).length, names.length);
  for (const name of spinning(names)) assert.equal(pieces[name].spins.center.length, 3);
  for (const name of ROCKET_PIECES) assert.ok(pieces[name], name);
  assert.ok(names.some(isAcrossTheRoad) && !isAcrossTheRoad('the foundation'));
  solid(meadow);
  solid(flowers(180));
});

test('a new piece ends up exactly where it belongs', () => {
  for (const [name, place] of Object.entries(arrivals)) {
    const matrix = place(1);
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1].forEach((value, i) => assert.ok(Math.abs(matrix[i] - value) < 1e-9, `${name} ${i}`));
  }
});

test('the farm is what has been built on the course, and other stars grow flowers', () => {
  const store = new Store(memory());
  assert.deepEqual(farmProgress(store), { built: 0, total: course.length, next: course[0], isReady: false, pieces: [], flowers: 0 });
  store.addStars(course[0].id, ALL);
  store.addStars(levels[0].id, { clear: true, short: false, hand: true });
  assert.deepEqual(farmProgress(store), { built: 1, total: course.length, next: course[1], isReady: false, pieces: course[0].builds, flowers: 2 });
  for (const level of [...course, ...levels]) store.addStars(level.id, ALL);
  const done = farmProgress(store);
  assert.equal(done.next, null);
  assert.equal(done.pieces.length, Object.keys(pieces).length);
  assert.ok(done.flowers <= 180);
});

test('the farm is built in order, and all other levels are open', () => {
  const store = new Store(memory());
  assert.ok(levels.every((level) => isOpen(level, store)));
  assert.deepEqual(course.map((level) => isOpen(level, store)), course.map((_, i) => i === 0));
  store.addStars(course[0].id, ALL);
  assert.ok(isOpen(course[1], store) && !isOpen(course[2], store));
});

test('the next thing to do follows the path, and skips what is done', () => {
  const store = new Store(memory());
  assert.equal(nextOnPath(store).id, levels[0].id);
  const first = levels.filter((level) => level.chapter === course[0].after);
  for (const level of first) store.addStars(level.id, ALL);
  assert.equal(nextOnPath(store), course[0]);
  assert.ok(farmProgress(store).isReady);
  store.addStars(course[0].id, ALL);
  store.addStars(course[1].id, ALL);
  assert.equal(nextOnPath(store), levels[first.length]);
});

test('mistakes on the farm are explained', () => {
  const message = (id, code) => run(id, code).error?.message ?? null;
  assert.match(message('farm-floor', 'build();build();'), /no work left/);
  assert.match(message('farm-floor', 'forward();'), /can't drive through/);
  assert.match(message('farm-roof', 'build();'), /goes 2 blocks up, and the cube is at 0/);
  assert.match(message('farm-corn', 'plant();'), /something to dig in front of the cube, so use dig\(\);/);
  assert.match(message('farm-launch', 'launch();'), /waits for the countdown 5, 4, 3, 2, 1\. The cube hasn't reported anything yet/);
  assert.match(message('farm-launch', 'report(5);report(4);launch();'), /reported 5, 4\./);
  assert.match(message('forward', 'plant();'), /only works on the farm/);
});

test('the cube can not drive on a road that is not there yet, and wallAhead does not call it a wall', () => {
  const { world, error } = run('farm-road', 'while (!wallAhead()) {\nif (workAhead()) {\nbuild();\n} else {\nforward();\n}\n}');
  assert.equal(error, null);
  assert.equal(world.x, 5);
  const layout = { start: [0, 0, 0], farm: { area: 'pasture', jobs: [{ at: [1, 0], flat: true, steps: [{ kind: 'BUILD', height: 0, pieces: ['road 1'] }] }] } };
  const early = runInstantly(compile('forward();', commands, constants), createWorld(layout));
  assert.match(early.error.message, /nothing to drive on yet/);
});
