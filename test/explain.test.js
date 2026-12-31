import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, explain, format } from '../src/cpp/index.js';
import { commands, constants } from '../src/game/commands.js';
import { runInstantly } from '../src/game/rules.js';
import { createWorld } from '../src/game/world.js';
import { findLevel, levels } from '../src/levels/index.js';
import { solutions } from '../src/levels/solutions.js';

const meaning = (code) => explain(compile(code, commands, constants), commands);

test('every line of every answer is explained', () => {
  for (const { id } of levels) {
    const code = format(solutions[id]);
    const lines = meaning(code);
    code.split('\n').forEach((line, i) => {
      if (/^[\s}]*;?$/.test(line)) return; // only braces
      assert.ok(lines.get(i + 1)?.length > 5, `${id}, line ${i + 1}: ${line}`);
      assert.doesNotMatch(lines.get(i + 1), /undefined|…|\bnull\b/, `${id}, line ${i + 1}`);
    });
  }
});

test('explanations say what the code does', () => {
  const cases = [
    ['for (int i = 0; i < 3; i++) { forward(); }', /^Do this 3 times\. i counts from 0 to 2\./],
    ['for (int i = 5; i > 0; i--) { forward(); }', /Do this 5 times\. i counts down from 5 to 1/],
    ['for (int i = 3; i < 3; i++) { forward(); }', /never runs/],
    ['while (!wallAhead()) { forward(); }', /as long as the way ahead is clear/],
    ['while (boxHere() && scan() != RED) { left(); }', /there is a parcel in the cube's cell and the color of the parcel is not RED/],
    ['if (!(boxHere() && onPad())) { left(); }', /no parcel in the cube's cell or the cube isn't on the charging pad/],
    ['int x = 2; x++;', /called x\. It starts at 2\. Add 1 to x/],
    ['int x = 2; x -= 3;', /Take 3 away from x/],
    ['int i = 1; if (i % 2 != 0) { left(); }', /i is odd/],
  ];
  for (const [code, pattern] of cases) assert.match(meaning(code).get(1), pattern, code);
});

test('formatting only changes the indentation, and only once', () => {
  for (const code of Object.values(solutions)) {
    const pretty = format(code);
    assert.equal(format(pretty), pretty);
    assert.equal(pretty.replace(/^ +/gm, ''), code.replace(/^ +/gm, ''));
  }
  assert.equal(format('switch (x) {\ncase 1:\nleft();\nbreak;\n}\nright();'), 'switch (x) {\n  case 1:\n    left();\n    break;\n}\nright();');
});

test('a program that never ends says why, and what the cube was doing', () => {
  const stuck = (code) => runInstantly(compile(code, commands, constants), createWorld(findLevel('find-pad').layout)).error;
  const circle = stuck('while (!onPad()) {\n  forward();\n  left();\n}');
  assert.equal(circle.line, 1);
  assert.match(circle.message, /!onPad\(\) never becomes false\. The cube goes round and round in the same 4 cells/);
  assert.match(stuck('while (true) {\n  left();\n}').message, /stays in the same cell/);
  assert.match(stuck('while (true) { }').message, /never does anything/);
  assert.equal(stuck('forward();\nfor (int i = 0; i < 3; i--) {\n  left();\n}').line, 2);
});
