import { el, icon } from '../app/dom.js';
import { commands } from '../game/commands.js';
import { codeBox } from './highlight.js';
import { PATTERNS } from './patterns.js';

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
    PATTERNS.map(({ title, code }) => el('section.pattern', {}, el('h3', {}, title), codeBox(code))),
    el('h2', {}, 'Operators'),
    el('dl.reference', {}, OPERATORS.flatMap(([sign, meaning]) => [el('dt', {}, sign), el('dd', {}, meaning)])),
    el('h2', {}, 'What real C++ does differently'),
    el('p', {}, 'The game runs a small part of C++. Loops, choices, variables and functions work the same way in real C++, but there the program always starts in a function called main:'),
    codeBox('int main() {\n  forward();\n  return 0;\n}'),
    el('p', {}, 'You can write main in the game too. Commands like forward() belong to the cube, so they only exist here.'));
  return { element, title: 'Commands and C++' };
}
