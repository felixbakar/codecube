import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, measure, CodeError } from '../src/cpp/index.js';
import { chapters, course, courseChapter, levelAfter, levels as numberedLevels } from '../src/levels/index.js';
import { commands, constants } from '../src/game/commands.js';
import { createRandom } from '../src/game/random.js';
import { createWorld, isInside } from '../src/game/world.js';
import { judge, runInstantly, NEEDS } from '../src/game/rules.js';
import { solutions } from '../src/levels/solutions.js';
import { AREAS } from '../src/farm/areas.js';
import { pieces } from '../src/farm/parts.js';

const levels = [...numberedLevels, ...course];

function play(level, code, seed = 99) {
  const program = compile(code, commands, constants);
  const { world, error } = runInstantly(program, createWorld(level.layout, createRandom(seed)));
  if (error) return { cleared: false, message: `Line ${error.line}: ${error.message}` };
  return judge({ program, facts: measure(program), world, level, usedHelp: false });
}

test('level ids are unique', () => {
  assert.equal(new Set(levels.map((l) => l.id)).size, levels.length);
  assert.equal(new Set([...chapters, courseChapter].map((c) => c.id)).size, chapters.length + 1);
});

test('there is no solution without a level', () => {
  for (const id of Object.keys(solutions)) assert.ok(levels.some((l) => l.id === id), id);
});

for (const level of levels) {
  test(`${level.isCourse ? 'farm' : 'level'} ${level.number} ${level.id}`, () => {
    assert.ok(level.title && level.task && level.win, 'needs title, task and win');
    assert.ok(level.hints?.length >= 2, 'needs two hints');
    for (const need of level.needs ?? []) assert.ok(NEEDS[need], `unknown need ${need}`);
    for (const name of Object.keys(level.maxCalls ?? {})) assert.ok(commands[name], `unknown command ${name}`);

    for (let seed = 1; seed <= 40; seed++) {
      const world = createWorld(level.layout, createRandom(seed));
      const things = [...world.walls, ...world.plants, ...world.blocks, ...world.screens, ...world.bins, ...world.belts, ...world.lasers, ...world.doors, ...world.plates, ...(world.farm?.jobs ?? []), ...(world.farm?.blocked ?? [])];
      const cells = things.map((t) => `${t.x},${t.y}`);
      assert.equal(new Set(cells).size, cells.length, 'two things in the same cell');
      assert.equal(new Set(world.boxes.map((b) => `${b.x},${b.y}`)).size, world.boxes.length, 'two parcels in the same cell');
      for (const t of [...things, ...world.boxes, ...world.blueprint, world, world.pad ?? world]) assert.ok(isInside(t.x, t.y), 'outside the grid');
      // The only thing the cube may start on is a parcel that just arrived.
      const underCube = world.feed ? cells : [...cells, ...world.boxes.map((b) => `${b.x},${b.y}`)];
      assert.ok(!underCube.includes(`${world.x},${world.y}`), 'the cube starts on something');
      if (!world.blocks.length) for (const b of world.boxes) assert.ok(!cells.includes(`${b.x},${b.y}`), 'a parcel inside an obstacle');
    }

    assert.ok(solutions[level.id], 'needs a solution in src/levels/solutions.js');
    const result = play(level, solutions[level.id]);
    assert.ok(result.cleared, result.message);
    assert.ok(result.stars.short, `the solution uses ${measure(compile(solutions[level.id], commands, constants)).statements} statements, target is ${level.target}`);
    assert.ok(result.stars.hand);

    let start;
    try { start = play(level, level.code ?? ''); } catch (error) {
      assert.ok(error instanceof CodeError);
      start = { cleared: false };
    }
    assert.equal(start.cleared, false, 'the starting code already clears the level');
  });
}

test('the farm course builds every piece once, and starts with what was built before', () => {
  const standing = [];
  for (const level of course) {
    const { farm } = createWorld(level.layout, createRandom(1));
    assert.ok(AREAS[farm.area], farm.area);
    assert.ok(farm.standing.length >= standing.length && standing.every((name) => farm.standing.includes(name)), level.id);
    standing.push(...level.builds);
  }
  assert.equal(new Set(standing).size, standing.length, 'a piece is built twice');
  for (const name of standing) assert.ok(pieces[name], `no piece called ${name}`);
  assert.deepEqual(Object.keys(pieces).filter((name) => !standing.includes(name)), [], 'pieces that nobody builds');
});

test('the farm and the other levels each continue with their own next level', () => {
  assert.equal(levelAfter(course[0]), course[1]);
  assert.equal(levelAfter(course.at(-1)), null);
  assert.equal(levelAfter(numberedLevels[0]), numberedLevels[1]);
  assert.equal(levelAfter(numberedLevels.at(-1)), null);
});

test('counting cells does not clear a level that changes', () => {
  const level = levels.find((l) => l.id === 'while');
  const outcomes = [1, 2, 3, 4, 5, 6].map((seed) => {
    const world = createWorld(level.layout, createRandom(seed));
    const code = `while (false) {}\n${'forward();\n'.repeat(world.boxes[0].x)}pickUp();`;
    return play(level, code, seed).cleared;
  });
  assert.ok(outcomes.every((cleared) => cleared === false));
});
