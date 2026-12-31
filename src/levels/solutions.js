/**
 * One solution per level. The tests play them, and the help shows them to players
 * who are stuck. Indentation is added by format() in src/cpp/print.js.
 */
const times = (n, line) => Array(n).fill(line).join('\n');
const loop = (n, body) => `for (int i = 0; i < ${n}; i++) {\n${body}\n}`;

const TAKE = 'if (boxHere()) {\npickUp();\n}';
const FOLLOW = 'if (wallAhead()) {\nleft();\n} else {\nforward();\n}';
const GO = `void go(int steps) {\n${loop('steps', 'forward();')}\n}`;
const STEP = 'void step() {\n  while (laserAhead()) {\n    wait();\n  }\n  forward();\n}';
const COMPARE = 'if (weigh() > weighAhead()) {\n  swap();\n}';
const BUBBLE_SORT = `up();\nforward();\nfor (int pass = 0; pass < 4; pass++) {\n${loop(4, `${COMPARE}\nforward();`)}\n${loop(4, 'back();')}\n}`;
const THREE_WAYS = `  switch (color) {
    case RED:
      drop();
      break;
    case GREEN:
      right();
      drop();
      left();
      break;
    case BLUE:
      left();
      left();
      drop();
      left();
      left();
      break;
  }`;

// The farm: one step to the right when facing up, all the work in front, and flying up to it.
const STEP_RIGHT = 'right();\nforward();\nleft();';
const FINISH = 'while (workAhead()) {\nbuild();\n}';
const CLIMB = 'while (heightAhead() > height()) {\nup();\n}';

/** A program for the circuit board. */
const sketch = (setup, body, top = '') => `${top}void setup() {\n  ${setup.join('\n  ')}\n}\nvoid loop() {\n${body}\n}`;
const onOff = (test, pin) => `if (${test}) {\n  digitalWrite(${pin}, HIGH);\n} else {\n  digitalWrite(${pin}, LOW);\n}`;

export const solutions = {
  // From zero
  'zero-run': 'forward();\npickUp();',
  'zero-one-more': 'forward();\nforward();\npickUp();',
  'zero-order': 'forward();\npickUp();',
  'zero-two': 'forward();\nforward();\npickUp();\nforward();\npickUp();',
  'zero-right': 'right();\nforward();\npickUp();',
  'zero-left': 'left();\nforward();\npickUp();',
  'zero-corner': 'forward();\nforward();\nright();\nforward();\npickUp();',
  'zero-build': 'build();\nbuild();',
  'zero-dig': 'dig();\nright();\ndig();',
  'zero-bridge': `forward();\nbuild();\n${times(3, 'forward();')}`,
  'zero-fly': 'up();\nforward();\nforward();\ndown();',
  'zero-semicolon': 'forward();\nforward();\npickUp();',
  'zero-wrong-turn': 'forward();\nforward();\nleft();\nforward();\npickUp();',
  'exam-zero': 'forward();\nforward();\npickUp();\nright();\nforward();\nforward();\npickUp();\nleft();\nforward();\nforward();',

  // Again and again
  'loop-watch': `${loop(4, 'forward();')}\npickUp();`,
  'loop-number': `${loop(5, 'forward();')}\npickUp();`,
  'loop-fill': `${loop(3, 'forward();')}\npickUp();`,
  'loop-tower': loop(3, 'build();'),
  'loop-pair': loop(3, 'forward();\npickUp();'),
  'loop-outside': `${loop(3, 'forward();')}\npickUp();`,
  'loop-bridge': `${loop(3, 'build();\nforward();')}\nforward();`,
  'loop-twice': `${loop(4, 'forward();')}\nleft();\n${loop(2, 'forward();')}\npickUp();`,
  'loop-square': loop(3, 'forward();\nforward();\npickUp();\nleft();'),
  'loop-i': loop(4, 'report(i);\nforward();'),
  'loop-one-too-many': `${loop(3, 'forward();')}\npickUp();`,
  'exam-loops': `${loop(3, 'build();\nforward();')}\nleft();\n${loop(2, 'forward();\npickUp();')}\nforward();`,

  // Look first
  'if-watch': `forward();\n${TAKE}`,
  'if-fill': `forward();\n${TAKE}`,
  'if-second': `forward();\n${TAKE}\nforward();\n${TAKE}`,
  'if-loop': loop(3, `forward();\n${TAKE}`),
  'if-wall': 'if (wallAhead()) {\nright();\n}\nforward();',
  'if-wall-left': 'forward();\nif (wallAhead()) {\nleft();\n}\nforward();',
  'else-watch': 'if (wallAhead()) {\nright();\n} else {\nforward();\n}\nforward();',
  'else-fill': loop(5, FOLLOW),
  'else-write': loop(7, FOLLOW),
  'if-not': 'if (!wallAhead()) {\nforward();\n}',
  'fix-if': loop(4, `forward();\n${TAKE}`),
  'exam-choices': `${loop(3, `forward();\n${TAKE}`)}\nleft();\n${loop(3, `forward();\n${TAKE}`)}`,

  // Keep going
  'while-watch': 'while (!wallAhead()) {\nforward();\n}',
  'while-fill': 'while (!wallAhead()) {\nforward();\n}',
  'while-corner': 'while (!wallAhead()) {\nforward();\n}\nleft();\nwhile (!wallAhead()) {\nforward();\n}',
  'while-check': `while (!wallAhead()) {\nforward();\n${TAKE}\n}`,
  'while-pad': 'while (!onPad()) {\nforward();\n}',
  'while-home': `while (!onPad()) {\n${FOLLOW}\n}`,
  'fix-while': `while (!onPad()) {\n${FOLLOW}\n}`,
  'while-all': `while (!onPad()) {\n${TAKE}\nforward();\n}`,

  // Boxes for numbers
  'var-watch': `int steps = 4;\n${loop('steps', 'forward();')}\npickUp();`,
  'var-change': `int steps = 5;\n${loop('steps', 'forward();')}\npickUp();`,
  'var-report': 'int parcels = 4;\nreport(parcels);',
  'var-plus': 'int count = 0;\ncount++;\ncount++;\ncount++;\nreport(count);',
  'var-count-fill': `int count = 0;\n${loop(5, 'forward();\nif (boxHere()) {\ncount++;\n}')}\nreport(count);`,
  'var-measure-fill': 'int steps = 0;\nwhile (!wallAhead()) {\nforward();\nsteps++;\n}\nreport(steps);',
  'var-home': `int steps = 0;\nwhile (!wallAhead()) {\nforward();\nsteps++;\n}\npickUp();\nleft();\nleft();\n${loop('steps', 'forward();')}`,
  'var-rest': loop(4, 'report(i % 2);\nforward();'),
  'fix-start': `int count = 0;\n${loop(5, 'forward();\nif (boxHere()) {\ncount++;\n}')}\nreport(count);`,
  'exam-numbers': 'int count = 0;\nwhile (!wallAhead()) {\nforward();\nif (boxHere()) {\ncount++;\n}\n}\nreport(count);',

  // Your own commands
  'fn-watch': `void fetch() {\nforward();\npickUp();\n}\n\n${times(3, 'fetch();')}`,
  'fn-body': `void fetch() {\nforward();\npickUp();\n}\n\n${times(4, 'fetch();')}`,
  'fn-call': 'void turnAround() {\nleft();\nleft();\n}\n\nforward();\npickUp();\nturnAround();\nforward();\nforward();\npickUp();',
  'fn-aisle': 'void fetch() {\nleft();\nforward();\nforward();\npickUp();\nleft();\nleft();\nforward();\nforward();\nleft();\n}\n\nfetch();\nforward();\nforward();\nfetch();',
  'fn-go': `${GO}\n\ngo(3);\nleft();\ngo(2);\npickUp();`,
  'fn-go-change': `${GO}\n\ngo(4);\nleft();\ngo(3);\npickUp();`,
  'fn-answer': 'int add(int a, int b) {\nreturn a + b;\n}\n\nreport(add(2, 3));',
  'fn-answer-fill': 'int walk() {\nint steps = 0;\nwhile (!wallAhead()) {\nforward();\nsteps++;\n}\nreturn steps;\n}\n\nint a = walk();\nreport(a);',
  'fix-go': `${GO}\n\ngo(3);\npickUp();`,
  'fn-rows': `void check() {\n${TAKE}\n}\nvoid row() {\n${loop(5, 'forward();\ncheck();')}\n}\n\nrow();\nleft();\nforward();\nleft();\nrow();`,

  // Levels that ask for a little more
  forward: `${times(3, 'forward();')}\npickUp();`,
  turn: `${times(3, 'forward();')}\nleft();\n${times(2, 'forward();')}\npickUp();`,
  pad: 'forward(); forward(); pickUp(); right(); forward(); forward(); left(); forward(); forward();',
  for: `${loop(5, 'forward();')}\npickUp();`,
  'every-cell': loop(5, 'forward();\npickUp();'),
  staircase: loop(3, 'forward();\nleft();\nforward();\nright();'),
  'fix-syntax': 'forward();\nforward();\npickUp();\nleft();\nforward();\nforward();',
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

  // The vault
  plate: `forward();\nleft();\n${loop(2, 'forward();')}\n${loop(2, 'back();')}\nright();\n${loop(4, 'forward();')}`,
  laser: loop(4, 'while (laserAhead()) {\n  wait();\n}\nforward();'),
  'laser-hall': `${STEP}\n${loop(4, 'step();')}\nleft();\n${loop(2, 'step();')}\npickUp();`,
  code: `forward();\nleft();\nint code = readScreen();\nright();\nforward();\nenterCode(code);\n${loop(3, 'forward();')}`,
  'code-sum': `int sum = 0;\n${loop(4, 'left();\nsum += readScreen();\nright();\nforward();')}\nenterCode(sum);\nforward();`,
  digits: `forward();\nleft();\nint number = readScreen();\nright();\nforward();\nenterCode(number / 10);\nforward();\nenterCode(number % 10);\n${loop(2, 'forward();')}`,
  bool: `bool red = false;\n${loop(5, 'left();\nif (colorAhead() == RED) {\n  red = true;\n}\nright();\nforward();')}\nif (red) {\n  left();\n} else {\n  right();\n}\nforward();`,
  crack: `${loop(2, 'forward();')}\nfor (int code = 0; code < 10; code++) {\n  enterCode(code);\n  if (!wallAhead()) {\n    break;\n  }\n}\n${loop(2, 'forward();')}`,
  'fix-vault': `${loop(3, 'while (laserAhead()) {\n  wait();\n}\nforward();')}\nleft();\nint code = readScreen() + 7;\nright();\nenterCode(code);\nforward();\nforward();`,
  'exam-6': `${STEP}\nstep();\nstep();\nleft();\nint number = readScreen();\nright();\nenterCode(number / 10 + number % 10);\n${loop(3, 'step();')}\npickUp();\nleft();\nforward();\npickUp();`,

  // The sorting line
  bin: loop(4, 'pickUp();\ndrop();'),
  feed: 'while (boxHere()) {\n  pickUp();\n  drop();\n}',
  ride: 'forward();\nleft();\nleft();\nforward();\nright();\nforward();',
  'two-bins': 'while (boxHere()) {\n  int color = scan();\n  pickUp();\n  if (color == RED) {\n    drop();\n  } else {\n    right();\n    drop();\n    left();\n  }\n}',
  switch: `while (boxHere()) {\n  int color = scan();\n  pickUp();\n${THREE_WAYS}\n}`,
  default: `while (boxHere()) {
  int color = scan();
  pickUp();
  switch (color) {
    case RED:
    case GREEN:
      drop();
      break;
    case BLUE:
      right();
      drop();
      left();
      break;
    default:
      left();
      left();
      drop();
      left();
      left();
  }
}`,
  tally: `int count[4] = {0, 0, 0, 0};\nwhile (boxHere()) {\n  count[scan()]++;\n  pickUp();\n  drop();\n}\nint best = 0;\n${loop(4, 'if (count[i] > best) {\n  best = count[i];\n}')}\nreport(best);`,
  swap: `up();\nforward();\n${COMPARE}`,
  'bubble-pass': `up();\nforward();\n${loop(4, `${COMPARE}\nforward();`)}`,
  'bubble-sort': BUBBLE_SORT,
  'fix-sort': BUBBLE_SORT,
  'exam-7': `int sum = 0;\nint count = 0;\nwhile (boxHere()) {\n  int color = scan();\n  sum += weigh();\n  count++;\n  pickUp();\n${THREE_WAYS}\n}\nreport(sum / count);`,

  // The circuit board
  'lights-on': sketch(['pinMode(5, OUTPUT);', 'digitalWrite(5, HIGH);'], ''),
  blink: sketch(['pinMode(5, OUTPUT);'], 'digitalWrite(5, HIGH);\ndelay(500);\ndigitalWrite(5, LOW);\ndelay(500);'),
  traffic: sketch(['pinMode(G, OUTPUT);', 'pinMode(Y, OUTPUT);', 'pinMode(R, OUTPUT);'], [['G', 1000], ['Y', 300], ['R', 1000]].map(([pin, ms]) => `digitalWrite(${pin}, HIGH);\ndelay(${ms});\ndigitalWrite(${pin}, LOW);`).join('\n'), 'const int G = 4;\nconst int Y = 5;\nconst int R = 6;\n'),
  button: sketch(['pinMode(5, OUTPUT);', 'pinMode(9, INPUT_PULLUP);'], onOff('digitalRead(9) == LOW', 5)),
  'night-light': sketch(['pinMode(5, OUTPUT);'], `int light = analogRead(0);\n${onOff('light < 1000', 5)}`),
  dimmer: sketch(['pinMode(5, OUTPUT);'], 'int knob = analogRead(1);\nanalogWrite(5, knob / 16);'),
  fade: sketch(['pinMode(5, OUTPUT);'], 'for (int i = 0; i <= 255; i += 5) {\n  analogWrite(5, i);\n  delay(20);\n}\nfor (int i = 255; i >= 0; i -= 5) {\n  analogWrite(5, i);\n  delay(20);\n}'),
  toggle: sketch(['pinMode(5, OUTPUT);', 'pinMode(9, INPUT_PULLUP);'], 'int now = digitalRead(9);\nif (now == LOW && before == HIGH) {\n  on = !on;\n}\ndigitalWrite(5, on);\nbefore = now;', 'bool on = false;\nint before = HIGH;\n'),
  flicker: sketch(['pinMode(5, OUTPUT);'], 'int light = analogRead(0);\nif (light < 900) {\n  digitalWrite(5, HIGH);\n}\nif (light > 1300) {\n  digitalWrite(5, LOW);\n}'),
  millis: sketch(['pinMode(6, OUTPUT);', 'pinMode(4, OUTPUT);'], `${onOff('millis() / 300 % 2 == 0', 6)}\n${onOff('millis() / 500 % 2 == 0', 4)}`),
  'fix-board': sketch(['pinMode(5, OUTPUT);', 'pinMode(9, INPUT_PULLUP);'], 'if (digitalRead(9) == LOW) {\n  digitalWrite(5, HIGH);\n  delay(200);\n  digitalWrite(5, LOW);\n  delay(200);\n}'),
  'exam-8': sketch(['pinMode(5, OUTPUT);', 'pinMode(6, OUTPUT);'], `${onOff('analogRead(0) < 1200', 5)}\n${onOff('analogRead(1) < 1500', 6)}`),

  // Your farm. The cube faces the work, so it steps sideways to the next mark.
  'farm-pegs': 'forward();\nforward();\nbuild();',
  'farm-floor': `build();\n${STEP_RIGHT}\nbuild();`,
  'farm-walls': `forward();\nforward();\n${loop(4, 'build();')}`,
  'farm-roof': `up();\nup();\nbuild();\n${STEP_RIGHT}\nbuild();\nbuild();`,
  'farm-windows': loop(3, `build();\n${STEP_RIGHT}`),
  'farm-porch': loop(3, 'forward();\nleft();\nif (workAhead()) {\nbuild();\n}\nright();'),
  'farm-path': `${FINISH}\nright();\nforward();\nleft();\n${FINISH}`,
  'farm-fence': `${loop(5, 'build();\nleft();\nforward();\nright();')}\n${FINISH}`,
  'farm-road': 'while (!wallAhead()) {\nif (workAhead()) {\nbuild();\n} else {\nforward();\n}\n}',
  'farm-greenhouse': `void finish() {\n${FINISH}\n}\n\nfinish();\nright();\nright();\nfinish();\nleft();\nforward();\nforward();\nfinish();`,
  'farm-well': 'forward();\nint count = 0;\nwhile (workAhead()) {\nbuild();\ncount++;\n}\nreport(count);',
  'farm-lights': loop(5, `if (i % 2 == 0) {\nbuild();\n}\n${STEP_RIGHT}`),
  'farm-barn': loop(3, 'for (int j = 0; j < 3; j++) {\nbuild();\n}\nleft();\nforward();\nright();'),
  'farm-corn': `int rows[3] = {4, 6, 5};\n${loop(3, 'dig();\nfor (int j = 0; j < rows[i]; j++) {\nplant();\n}\nright();\nforward();\nleft();')}`,
  'farm-windmill': `forward();\nwhile (workAhead()) {\n${CLIMB}\nbuild();\n}\nright();\n${FINISH}`,
  'farm-pasture': `void put(int count) {\n${loop('count', 'build();')}\nleft();\nforward();\nright();\n}\n\nput(3);\nput(1);\nput(2);\nput(4);\nput(1);`,
  'farm-animals': loop(4, `while (workAhead()) {\nswitch (jobAhead()) {\n${[['BUILD', 'build'], ['PLANT', 'plant'], ['ANIMAL', 'letOut']].map(([kind, command]) => `case ${kind}:\n${command}();\nbreak;`).join('\n')}\n}\n}\nleft();\nforward();\nright();`),
  'farm-garage': loop(5, `while (workAhead()) {\n${CLIMB}\nbuild();\n}\n${STEP_RIGHT}`),
  'farm-rocket': `forward();\nwhile (workAhead()) {\nif (jobAhead() == DIG) {\ndig();\n} else {\n${CLIMB}\nbuild();\n}\n}`,
  'farm-launch': 'for (int i = 5; i > 0; i--) {\nreport(i);\n}\nlaunch();',
};
