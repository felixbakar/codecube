/** One solution per level. Kept out of src so they never ship with the game. */
const times = (n, line) => Array(n).fill(line).join('\n');
const loop = (n, body) => `for (int i = 0; i < ${n}; i++) {\n${body}\n}`;

export const solutions = {
  forward: `${times(3, 'forward();')}\npickUp();`,
  turn: `${times(3, 'forward();')}\nleft();\n${times(2, 'forward();')}\npickUp();`,
  pad: 'forward(); forward(); pickUp(); right(); forward(); forward(); left(); forward(); forward();',
  for: `${loop(5, 'forward();')}\npickUp();`,
  'every-cell': loop(5, 'forward();\npickUp();'),
  staircase: loop(3, 'forward();\nleft();\nforward();\nright();'),
  'fix-syntax': `forward();\nforward();\npickUp();\nleft();\n${loop(2, 'forward();')}`,
  'fix-logic': `${loop(3, 'forward();')}\nleft();\n${loop(2, 'forward();')}\npickUp();\nright();\nforward();\nforward();`,
  'if-box': loop(5, 'forward();\nif (boxHere()) {\n  pickUp();\n}'),
  while: 'while (!wallAhead()) {\n  forward();\n}\npickUp();',
  else: loop(13, 'if (wallAhead()) {\n  left();\n} else {\n  forward();\n}'),
  'find-pad': 'while (!onPad()) {\n  if (wallAhead()) {\n    left();\n  } else {\n    forward();\n  }\n}',
  'exam-1': 'while (!onPad()) {\n  if (boxHere()) {\n    pickUp();\n  }\n  if (wallAhead()) {\n    left();\n  } else {\n    forward();\n  }\n}',
  variable: 'int steps = 3;\nfor (int i = 0; i < steps; i++) {\n  forward();\n}\nleft();\nfor (int i = 0; i < steps; i++) {\n  forward();\n}',
  count: `int count = 0;\n${loop(5, 'forward();\nif (boxHere()) {\n  count++;\n}')}\nreport(count);`,
  measure: 'int steps = 0;\nwhile (!wallAhead()) {\n  forward();\n  steps++;\n}\nreport(steps);',
  'return-trip': 'int steps = 0;\nwhile (!wallAhead()) {\n  forward();\n  steps++;\n}\npickUp();\nleft();\nleft();\nfor (int i = 0; i < steps; i++) {\n  forward();\n}',
  'odd-even': loop(5, 'forward();\nif (i % 2 == 0) {\n  pickUp();\n}'),
  'fix-variables': `int count = 0;\n${loop(5, 'forward();\nif (boxHere()) {\n  count = count + 1;\n}')}\nreport(count);`,
  function: `void turnAround() {\n  left();\n  left();\n}\n${loop(3, 'forward();')}\npickUp();\nturnAround();\n${loop(5, 'forward();')}\npickUp();\nturnAround();\n${loop(2, 'forward();')}`,
  aisles: `void fetch() {\n  left();\n  ${loop(2, 'forward();')}\n  pickUp();\n  left();\n  left();\n  ${loop(2, 'forward();')}\n  left();\n}\nfetch();\nforward();\nforward();\nfetch();\nforward();\nforward();\nfetch();`,
  parameter: 'void go(int steps) {\n  for (int i = 0; i < steps; i++) {\n    forward();\n  }\n}\ngo(5);\nleft();\ngo(2);\nleft();\ngo(4);\npickUp();',
  return: 'int walk() {\n  int steps = 0;\n  while (!wallAhead()) {\n    forward();\n    steps++;\n  }\n  return steps;\n}\nint a = walk();\nright();\nint b = walk();\nreport(a + b);',
  'fix-functions': 'void go(int steps) {\n  for (int i = 0; i < steps; i++) {\n    forward();\n  }\n}\ngo(5);\nleft();\ngo(2);\npickUp();',
  'exam-2': `int count = 0;
void check() {
  if (boxHere()) {
    pickUp();
    count++;
  }
}
void row() {
  for (int i = 0; i < 5; i++) {
    forward();
    check();
  }
}
for (int r = 0; r < 4; r++) {
  row();
  if (r < 3) {
    if (r % 2 == 0) {
      left();
      forward();
      left();
    } else {
      right();
      forward();
      right();
    }
    check();
  }
}
report(count);`,
};
