/**
 * Small pieces of code to learn from. `uses` matches the names in
 * src/cpp/metrics.js, so the help on a level can pick the ones that fit.
 */
export const PATTERNS = [
  { uses: 'for', title: 'Repeat a number of times', code: 'for (int i = 0; i < 3; i++) {\n  forward();\n}' },
  { uses: 'while', title: 'Repeat until something happens', code: 'while (!wallAhead()) {\n  forward();\n}' },
  { uses: 'if', title: 'Only do it sometimes', code: 'if (boxHere()) {\n  pickUp();\n}' },
  { uses: 'else', title: 'Choose between two things', code: 'if (boxHere()) {\n  pickUp();\n} else {\n  forward();\n}' },
  { uses: 'variable', title: 'Remember a number', code: 'int count = 0;\ncount++;\ncount = count + 2;' },
  { uses: 'nested', title: 'Loop inside a loop', code: 'for (int i = 0; i < 4; i++) {\n  for (int j = 0; j < 3; j++) {\n    build();\n  }\n}' },
  { uses: 'else if', title: 'Check several things in order', code: 'if (scan() == RED) {\n  left();\n} else if (scan() == BLUE) {\n  right();\n} else {\n  forward();\n}' },
  { uses: 'switch', title: 'Pick between many cases', code: 'switch (scan()) {\n  case RED:\n    left();\n    break;\n  case BLUE:\n    right();\n    break;\n  default:\n    forward();\n}' },
  { uses: 'break', title: 'Leave a loop early', code: 'for (int code = 0; code < 10; code++) {\n  enterCode(code);\n  if (!wallAhead()) {\n    break;\n  }\n}' },
  { uses: 'bool', title: 'Remember yes or no', code: 'bool found = false;\nif (scan() == RED) {\n  found = true;\n}' },
  { uses: 'logic', title: 'Two conditions at once', code: 'if (boxHere() && scan() != RED) {\n  pickUp();\n}' },
  { uses: 'list', title: 'Keep many values in a list', code: 'int plan[3] = {20, 35, 10};\nwater(plan[0]);\nplan[2] = 15;' },
  { uses: 'function', title: 'Make a command', code: 'void turnAround() {\n  left();\n  left();\n}' },
  { uses: 'parameter', title: 'Send a value to a function', code: 'void go(int steps) {\n  for (int i = 0; i < steps; i++) {\n    forward();\n  }\n}' },
  { uses: 'return', title: 'Get an answer from a function', code: 'int twice(int n) {\n  return n * 2;\n}' },
  { uses: 'board', title: 'A program for a circuit board', code: 'void setup() {\n  pinMode(5, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(5, HIGH);\n  delay(500);\n  digitalWrite(5, LOW);\n  delay(500);\n}' },
];
