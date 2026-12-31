import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, execute, measure, CodeError } from '../src/cpp/index.js';

const constants = { RED: 1, BLUE: 3 };

/** A tiny command set, so these tests do not depend on the game. */
const commands = {
  forward: { params: [], returns: 'void', run: () => 'forward' },
  pickUp: { params: [], returns: 'void', run: () => 'pickUp' },
  report: { params: ['int'], returns: 'void', run: (world, [value]) => { world.out.push(value); return 'report'; } },
  wallAhead: { params: [], returns: 'bool', read: () => false },
};

function run(code) {
  const world = { out: [] };
  for (const _ of execute(compile(code, commands, constants), world, commands, constants));
  return world.out;
}

const results = [
  ['order of operations', 'report(2 + 3 * 4);', [14]],
  ['integer division', 'report(7 / 2);', [3]],
  ['decimal division', 'float x = 7 / 2.0; report(x * 2);', [7]],
  ['remainder', 'report(7 % 3);', [1]],
  ['for', 'for (int i = 0; i < 3; i++) { report(i); }', [0, 1, 2]],
  ['for without braces', 'for (int i = 0; i < 2; ++i) report(i);', [0, 1]],
  ['while and compound assignment', 'int x = 8; while (x > 1) { x /= 2; } report(x);', [1]],
  ['break and continue', 'for (int i = 0; i < 9; i++) { if (i == 1) continue; if (i == 3) break; report(i); }', [0, 2]],
  ['else if', 'int x = 2; if (x == 1) { report(1); } else if (x == 2) { report(2); } else { report(3); }', [2]],
  ['inner variable does not leak', 'int x = 1; { int x = 5; report(x); } report(x);', [5, 1]],
  ['function with parameters and return', 'int add(int a, int b) { return a + b; } report(add(2, 3));', [5]],
  ['recursion', 'int f(int n) { if (n < 2) { return 1; } return n * f(n - 1); } report(f(5));', [120]],
  ['return leaves loops', 'int f() { while (true) { return 4; } return 0; } report(f());', [4]],
  ['global variable in a function', 'int n = 0; void up() { n++; } up(); up(); report(n);', [2]],
  ['main', '#include <iostream>\nvoid go() { report(1); }\nint main() { go(); return 0; }', [1]],
  ['comments', '// hi\nreport(1); /* two\nlines */ report(2);', [1, 2]],
  ['long dash from a phone keyboard', 'int x = 2; x—; report(x);', [1]],
  ['list with values', 'int a[3] = {5, 6, 7}; report(a[0] + a[2]);', [12]],
  ['list without a size', 'int a[] = {4, 5}; for (int i = 0; i < 2; i++) report(a[i]);', [4, 5]],
  ['write to a list', 'int a[3]; for (int i = 0; i < 3; i++) { a[i] = i * i; } a[1] += 10; a[2]++; report(a[1]); report(a[2]);', [11, 5]],
  ['short list is filled with zeros', 'int a[3] = {9}; report(a[2]);', [0]],
  ['list index from another list', 'int a[2] = {1, 0}; int b[2] = {7, 8}; report(b[a[0]]);', [8]],
  ['constants from the game', 'if (BLUE != RED) { report(BLUE); }', [3]],
  ['const', 'const int size = 2; int a[size] = {3, 4}; report(a[size - 1]);', [4]],
  ['prefix increment', 'int x = 1; ++x; report(x);', [2]],
  ['logic stops early', 'if (false && 1 / 0 == 1) { report(1); } if (true || 1 / 0 == 1) { report(2); }', [2]],
  ['switch', 'int x = 2; switch (x) { case 1: report(1); break; case 2: report(2); break; default: report(3); } report(9);', [2, 9]],
  ['switch falls through without break', 'switch (RED) { case RED: case BLUE: report(1); case 9: report(2); break; default: report(3); }', [1, 2]],
  ['switch picks default wherever it is', 'switch (7) { default: report(1); break; case 2: report(2); }', [1]],
  ['switch without a match', 'switch (7) { case 2: report(2); } report(5);', [5]],
  ['break in a switch does not leave the loop', 'for (int i = 0; i < 3; i++) { switch (i) { case 1: continue; default: break; } report(i); }', [0, 2]],
  ['return inside a switch', 'int f(int x) { switch (x) { case 1: return 10; case -1: return 20; } return 0; } report(f(-1));', [20]],
];
for (const [name, code, expected] of results) test(name, () => assert.deepEqual(run(code), expected));

const mistakes = [
  ['switch (1) { case 1 report(1); }', 1, /no colon/],
  ['switch (1) { case 1: case 1: break; }', 1, /already in this switch/],
  ['int x = 1;\nswitch (1) {\n case x: break; }', 3, /fixed value/],
  ['switch (1) { forward(); }', 1, /after a case/],
  ['switch (1) { case 1: forward();', 1, /never closed/],
  ['switch (1.5) { default: break; }', 1, /whole numbers/],
  ['switch (1) { case GREEN: break; }', 1, /GREEN hasn't been declared/],
  ['case 1: forward();', 1, /inside a switch/],
  ['forward():', 1, /colon/],
  ['forward()', 1, /semicolon/],
  ['forward();\nforward()\nforward();', 2, /semicolon/],
  ['forward;', 1, /parentheses are missing/],
  ['Forward();', 1, /Did you mean forward\? C\+\+ cares/],
  ['forwrd();', 1, /Did you mean forward/],
  ['jump();', 1, /no command called jump\.$/],
  ['forward(3);', 1, /doesn't take a value/],
  ['report();', 1, /needs 1 value/],
  ['report(1, 2);', 1, /got more/],
  ['report(forward());', 1, /doesn't answer with a value/],
  ['for (int i = 0; i < 3; i++) {\n  forward();', 1, /never closed/],
  ['forward();\n}', 2, /one } too many/],
  ['for (int i = 0; i < 3; i++);\n{ forward(); }', 1, /right after for/],
  ['for (int i = 0, i < 3, i++) { forward(); }', 1, /three parts/],
  ['for i in range(3):', 1, /parenthesis \( is missing/],
  ['x = 3;', 1, /x hasn't been declared.* int x = 0;/],
  ['int count = 0;\nreport(Count);', 2, /Did you mean count/],
  ['int x = 1;\nint x = 2;', 2, /already exists/],
  ['int x = 1;\nif (x == 1) {\n  int x = x + 1;\n}', 3, /creates a new variable/],
  ['int x = 2;\nif (x = 2) { forward(); }', 2, /==/],
  ['itn x = 3;', 1, /Did you mean int/],
  ['if (wallAhead() { forward(); }', 1, /closing parenthesis/],
  ['go(int n) {\n}', 1, /type is missing/],
  ['go() {\n}', 1, /type is missing/],
  ['go();\nvoid go() {\n}', 1, /before it exists/],
  ['int f() {\n  forward();\n}', 1, /no return/],
  ['void f() {\n  return 1;\n}', 2, /is void/],
  ['void f(steps) {\n}', 1, /type and a name/],
  ['void forward() {\n}', 1, /Pick another name/],
  ['break;', 1, /inside a loop/],
  ['else { forward(); }', 1, /right after an if/],
  ['forward();\npickup();', 2, /Did you mean pickUp/],
  ['int a[3];\nreport(a);', 2, /is a list/],
  ['int a = 3;\nreport(a[0]);', 2, /not a list/],
  ['int a[2] = {1, 2, 3};', 1, /room for 2 values/],
  ['int a[] ;', 1, /needs a size/],
  ['int a[3] = 5;', 1, /inside braces/],
  ['int a[3;', 1, /bracket/],
  ['const int x = 1;\nx = 2;', 2, /is const/],
  ['const int x;', 1, /needs its value/],
  ['RED = 2;', 1, /is const/],
  ['int RED = 2;', 1, /already uses/],
  ['if (Red == 1) { forward(); }', 1, /Did you mean RED/],
  ['3 = 4;', 1, /only a variable/],
];
for (const [code, line, pattern] of mistakes) {
  test(`mistake: ${JSON.stringify(code)}`, () => {
    assert.throws(() => run(code), (error) => {
      assert.ok(error instanceof CodeError, error.stack);
      assert.equal(error.kind, 'compile');
      assert.match(error.message, pattern);
      assert.equal(error.line, line);
      return true;
    });
  });
}

test('runtime errors', () => {
  const kind = (code) => { try { run(code); return 'none'; } catch (error) { return error.kind; } };
  assert.equal(kind('while (true) { }'), 'endless');
  assert.equal(kind('int x; report(x);'), 'runtime');
  assert.equal(kind('int a[3]; report(a[0]);'), 'runtime');
  assert.equal(kind('int a[3] = {1, 2, 3}; report(a[3]);'), 'runtime');
  assert.equal(kind('int a[3] = {1, 2, 3}; a[-1] = 2;'), 'runtime');
  assert.equal(kind('int z = 0; report(1 / z);'), 'runtime');
  assert.equal(kind('void f() { f(); } f();'), 'runtime');
});

test('measure counts statements the way the player sees lines', () => {
  const facts = measure(compile('int n = 2;\nfor (int i = 0; i < n; i++) {\n  forward();\n  if (wallAhead()) {\n    pickUp();\n  }\n}', commands));
  assert.equal(facts.statements, 5);
  assert.deepEqual(facts.calls, { forward: 1, wallAhead: 1, pickUp: 1 });
  assert.deepEqual([...facts.uses].sort(), ['for', 'if', 'loop', 'variable']);
});
