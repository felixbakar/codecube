import { el, icon } from '../app/dom.js';
import { commands } from '../game/commands.js';

const PATTERNS = [
  ['Repeat a number of times', 'for (int i = 0; i < 3; i++) {\n  forward();\n}'],
  ['Repeat until something happens', 'while (!wallAhead()) {\n  forward();\n}'],
  ['Choose', 'if (boxHere()) {\n  pickUp();\n} else {\n  forward();\n}'],
  ['Remember a number', 'int count = 0;\ncount++;\ncount = count + 2;'],
  ['Loop inside a loop', 'for (int i = 0; i < 4; i++) {\n  for (int j = 0; j < 3; j++) {\n    build();\n  }\n}'],
  ['Check several things in order', 'if (scan() == RED) {\n  left();\n} else if (scan() == BLUE) {\n  right();\n} else {\n  forward();\n}'],
  ['Pick between many cases', 'switch (scan()) {\n  case RED:\n    left();\n    break;\n  case BLUE:\n    right();\n    break;\n  default:\n    forward();\n}'],
  ['Leave a loop early', 'for (int code = 0; code < 10; code++) {\n  enterCode(code);\n  if (!wallAhead()) {\n    break;\n  }\n}'],
  ['Remember yes or no', 'bool found = false;\nif (scan() == RED) {\n  found = true;\n}'],
  ['A program for a circuit board', 'void setup() {\n  pinMode(5, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(5, HIGH);\n  delay(500);\n  digitalWrite(5, LOW);\n  delay(500);\n}'],
  ['Keep many values in a list', 'int plan[3] = {20, 35, 10};\nwater(plan[0]);\nplan[2] = 15;'],
  ['Make a command', 'void turnAround() {\n  left();\n  left();\n}'],
  ['Send a value to a function', 'void go(int steps) {\n  for (int i = 0; i < steps; i++) {\n    forward();\n  }\n}'],
  ['Get an answer from a function', 'int twice(int n) {\n  return n * 2;\n}'],
];
const OPERATORS = [
  ['==  !=', 'equal, not equal'], ['<  >  <=  >=', 'less, greater'], ['&&  ||  !', 'and, or, not'],
  ['+  -  *  /', 'plus, minus, times, divided by'], ['%', 'what is left after a division'], ['++  --', 'add one, take away one'],
];

/** Reference page. The command list comes straight from the command registry. */
export function helpView() {
  const element = el('main.page', {},
    el('header.bar', {}, el('a.icon-link', { href: '#/', 'aria-label': 'All levels' }, icon('back')), el('h1', {}, 'Commands and C++')),
    el('h2', {}, 'The cube\'s commands'),
    [...new Set(Object.values(commands).map((command) => command.group))].map((group) => el('section', {}, el('h3', {}, group),
      el('dl.reference', {}, Object.entries(commands).filter(([, command]) => command.group === group).flatMap(([name, command]) => [
        el('dt', {}, `${name}(${command.params.map((type, i) => `${type} ${command.names[i]}`).join(', ')})`),
        el('dd', {}, command.help),
      ])))),
    el('h2', {}, 'Patterns'),
    PATTERNS.map(([title, code]) => el('section.pattern', {}, el('h3', {}, title), el('pre', {}, code))),
    el('h2', {}, 'Operators'),
    el('dl.reference', {}, OPERATORS.flatMap(([sign, meaning]) => [el('dt', {}, sign), el('dd', {}, meaning)])),
    el('h2', {}, 'What real C++ does differently'),
    el('p', {}, 'The game runs a small part of C++. Loops, choices, variables and functions work the same way in real C++, but there the program always starts in a function called main:'),
    el('pre', {}, 'int main() {\n  forward();\n  return 0;\n}'),
    el('p', {}, 'You can write main in the game too. Commands like forward() belong to the cube, so they only exist here.'));
  return { element, title: 'Commands and C++' };
}
