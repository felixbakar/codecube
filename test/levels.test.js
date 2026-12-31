import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, format, measure, CodeError } from '../src/cpp/index.js';
import { chapters, course, courseChapter, KINDS, levelAfter, levels as numberedLevels, path, startingCode } from '../src/levels/index.js';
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
    assert.ok(KINDS[level.kind], `unknown kind ${level.kind}`);
    if (level.kind !== 'watch') assert.ok(level.hints?.length >= 2, 'needs two hints');
    assert.equal(level.kind === 'fill', (level.code ?? '').split('___').length === 2, 'only levels to fill in have a gap, and only one');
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

    if (level.kind === 'watch') {
      assert.equal(format(level.code), format(solutions[level.id]), 'the code is already the answer');
      return;
    }
    let start;
    try { start = play(level, startingCode(level).code); } catch (error) {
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

test('one path goes through all chapters and the whole farm', () => {
  assert.equal(chapters.reduce((sum, chapter) => sum + chapter.farmParts, 0), course.length);
  assert.equal(new Set(path.map((level) => level.id)).size, numberedLevels.length + course.length);
  assert.equal(levelAfter(path[0]), path[1]);
  assert.equal(levelAfter(path.at(-1)), null);
  const last = numberedLevels.filter((level) => level.chapter === chapters[0].id).at(-1);
  assert.equal(levelAfter(last), course[0]);
});

test('the start is gentle: one new thing at a time, and first to look at', () => {
  assert.equal(path[0].kind, 'watch');
  const NEW = ['for', 'if', 'else', 'while', 'variable', 'function', 'parameter', 'return'];
  const known = new Set();
  for (const level of path.slice(0, path.findIndex((l) => l.id === 'exam-2') + 1)) {
    const { uses } = measure(compile(solutions[level.id], commands, constants));
    const fresh = NEW.filter((thing) => uses.has(thing) && !known.has(thing));
    // A parameter comes with the function that has it, and an answer with the sum of two numbers.
    assert.ok(fresh.length <= 1, `${level.id} introduces ${fresh.join(' and ')}`);
    if (fresh.length) assert.equal(level.kind, 'watch', `${level.id} is the first with ${fresh[0]}, so the code should be there already`);
    for (const thing of fresh) known.add(thing);
  }
  assert.deepEqual([...known], NEW);
});

test('starting code has its gap taken out', () => {
  assert.deepEqual(startingCode({ code: 'a();\n  ___\nb();' }), { code: 'a();\n  \nb();', gap: 2 });
  assert.deepEqual(startingCode({}), { code: '', gap: null });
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
