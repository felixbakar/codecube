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

  // Groundwork
  dig: loop(3, 'dig();\nback();'),
  'four-sides': loop(4, 'build();\nleft();'),
  wall: loop(5, 'left();\nbuild();\nright();\nforward();'),
  nested: loop(4, 'left();\nfor (int j = 0; j < 3; j++) {\n  build();\n}\nright();\nforward();'),
  stairs: loop(4, 'left();\nfor (int j = 0; j <= i; j++) {\n  build();\n}\nright();\nforward();'),
  list: `int heights[5] = {2, 0, 3, 1, 2};\n${loop(5, 'left();\nfor (int j = 0; j < heights[i]; j++) {\n  build();\n}\nright();\nforward();')}`,
  'read-blueprint': loop(5, 'left();\nint h = blueprint();\nfor (int j = 0; j < h; j++) {\n  build();\n}\nright();\nforward();'),
  'level-ground': loop(5, 'left();\nwhile (heightAhead() < 2) {\n  build();\n}\nwhile (heightAhead() > 2) {\n  dig();\n}\nright();\nforward();'),
  'fix-site': `int heights[4] = {1, 3, 2, 4};\n${loop(4, 'left();\nfor (int j = 0; j < heights[i]; j++) {\n  build();\n}\nright();\nforward();')}`,
  'exam-3': `int count = 0;
void work() {
  int h = blueprint();
  if (h < 0) {
    dig();
  }
  for (int j = 0; j < h; j++) {
    build();
    count++;
  }
}
${loop(5, 'left();\nwork();\nright();\nright();\nwork();\nleft();\nforward();')}
report(count);`,

  // Air mail
  'take-off': `up();\n${loop(5, 'forward();')}\ndown();`,
  rooftop: `${loop(3, 'up();')}\n${loop(4, 'forward();')}`,
  skyline: `${loop(5, 'while (heightAhead() > height()) {\n  up();\n}\nforward();')}\nwhile (height() > 0) {\n  down();\n}`,
  'roof-parcels': 'while (!onPad()) {\n  while (heightAhead() > height()) {\n    up();\n  }\n  forward();\n  while (!landed()) {\n    down();\n  }\n  if (boxHere()) {\n    pickUp();\n  }\n}',
  deliver: 'forward();\npickUp();\nup();\nup();\nforward();\nforward();\ndrop();',
  'find-roof': 'forward();\npickUp();\nup();\nup();\nleft();\nwhile (colorAhead() != scan()) {\n  right();\n  forward();\n  left();\n}\ndrop();',
  and: `up();\n${loop(5, 'forward();\nif (boxHere() && scan() != RED) {\n  pickUp();\n}')}`,
  tallest: `int best = 0;\n${loop(5, 'left();\nif (heightAhead() > best) {\n  best = heightAhead();\n}\nright();\nforward();')}\nreport(best);`,
  'fix-flight': `up();\n${loop(5, 'while (heightAhead() > height()) {\n  up();\n}\nforward();')}\nwhile (!landed()) {\n  down();\n}`,
  'exam-4': `int best = 0;
int place = 0;
${loop(5, 'left();\nif (heightAhead() > best) {\n  best = heightAhead();\n  place = i;\n}\nright();\nforward();')}
for (int i = 5; i > place; i--) {
  back();
}
left();
while (height() < best) {
  up();
}
drop();`,

  // The greenhouse
  'first-plant': `${loop(3, 'forward();')}\nwater(40);`,
  thirsty: loop(5, 'left();\nif (readSoil() < 40) {\n  water(40);\n}\nright();\nforward();'),
  'else-if': loop(5, 'left();\nif (readSoil() < 20) {\n  water(50);\n} else if (readSoil() < 40) {\n  water(30);\n}\nright();\nforward();'),
  exact: loop(5, 'left();\nwater(60 - readSoil());\nright();\nforward();'),
  'watering-plan': `int plan[5] = {20, 35, 10, 40, 25};\n${loop(5, 'left();\nwater(plan[i]);\nright();\nforward();')}`,
  average: `int sum = 0;\n${loop(5, 'left();\nsum += readSoil();\nright();\nforward();')}\nreport(sum / 5);`,
  'both-sides': `void care() {\n  if (readSoil() < 40) {\n    water(40);\n  }\n}\n${loop(5, 'left();\ncare();\nright();\nright();\ncare();\nleft();\nforward();')}`,
  'fix-garden': `int soil[5];\nint sum = 0;\n${loop(5, 'left();\nsoil[i] = readSoil();\nsum += soil[i];\nright();\nforward();')}\nreport(sum / 5);`,
  'exam-5': `int soil[5];
int sum = 0;
int count = 0;
${loop(5, 'left();\nsoil[i] = readSoil();\nsum += soil[i];\nright();\nforward();')}
for (int i = 4; i >= 0; i--) {
  back();
  left();
  if (soil[i] < sum / 5) {
    water(20);
    count++;
  }
  right();
}
report(count);`,
};
