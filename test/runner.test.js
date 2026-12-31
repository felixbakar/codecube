import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/cpp/index.js';
import { commands, constants } from '../src/game/commands.js';
import { createRandom } from '../src/game/random.js';
import { whatIsMissing } from '../src/game/rules.js';
import { Runner } from '../src/game/runner.js';
import { createWorld } from '../src/game/world.js';
import { findLevel } from '../src/levels/index.js';
import { solutions } from '../src/levels/solutions.js';

/** Plays a level like the screen does, but without waiting for the pictures. */
function play(id, code, { step = false } = {}) {
  const level = findLevel(id);
  const world = createWorld(level.layout, createRandom(4));
  const actions = [];
  let end = null;
  const runner = new Runner({
    program: compile(code, commands, constants),
    world,
    perform: (action, _, done) => { actions.push(action); queue.push(done); },
    on: { step() {}, done: () => { end = 'done'; }, error: (error) => { end = error.message; } },
  });
  const queue = [];
  if (step) for (let i = 0; i < 40; i++) { runner.step(); while (queue.length) queue.shift()(); }
  runner.play();
  while (queue.length) queue.shift()();
  return { world, level, actions, end };
}

test('the circuit board gives the same result on screen as in the instant check', () => {
  for (const id of ['blink', 'button', 'millis', 'exam-8']) {
    const { world, level, end } = play(id, solutions[id]);
    assert.equal(end, 'done', id);
    assert.equal(whatIsMissing(world, level), null, id);
  }
});

test('time on the circuit board is shown in pieces that are long enough to see', () => {
  const { actions } = play('button', solutions.button);
  const total = actions.reduce((sum, { ms }) => sum + ms, 0);
  assert.ok(total >= 4400 && total <= 4500, `${total} ms`);
  assert.ok(actions.length < 95, `${actions.length} pieces`);
});

test('a mistake on the circuit board is reported on the way', () => {
  assert.match(play('blink', 'void setup() { pinMode(5, OUTPUT); }\nvoid loop() { digitalWrite(5, HIGH); delay(200); digitalWrite(8, LOW); }').end, /nothing is connected to pin 8/);
  assert.match(play('blink', 'void setup() { while (true) { } }').end, /never ends/);
});
