import { el, icon } from '../app/dom.js';
import { CodeError, compile, explain, format, measure } from '../cpp/index.js';
import { commands, constants } from '../game/commands.js';
import { codeBox, highlight } from './highlight.js';
import { PATTERNS } from './patterns.js';

/**
 * Help on a level, from a small nudge to the whole answer. The player opens
 * as much as they need.
 *
 *   level      hints and solution
 *   getCode()  what is in the editor right now
 *   onUsed()   called when a hint or the answer is shown, since that costs a star
 *   onUse(code)                puts the answer in the editor
 *   onWatch(code, { show, mark })  plays the answer in the picture
 *   onClose()
 */
export function helpPanel({ level, solution, getCode, onUsed, onUse, onWatch, onClose }) {
  const answer = format(solution);
  return el('section.help', { 'aria-label': 'Help' },
    el('div.help-head', {},
      el('h2', {}, 'Help'),
      el('button.tool', { type: 'button', 'aria-label': 'Close help', onclick: onClose }, icon('close'))),
    el('p', {}, 'Open as much as you need. Start at the top.'),
    level.hints ? part('Give me a hint', () => hints(level, onUsed)) : null,
    part('Which commands do I need?', () => toolbox(answer)),
    part('Explain the code I have', () => ownCode(getCode())),
    part('Show me the answer', () => { onUsed(); return answerPart(answer, onUse, onWatch); }));
}

/** A row that opens. What is inside is made each time, so it is never old. */
function part(title, content) {
  const inside = el('div.help-inside');
  return el('details', { ontoggle: (event) => inside.replaceChildren(...(event.currentTarget.open ? [content()].flat() : [])) },
    el('summary', {}, title, icon('chevron')), inside);
}

function hints({ hints: list }, onUsed) {
  onUsed();
  const shown = el('ol.hints', {}, el('li', {}, list[0]));
  let next = 1;
  const more = el('button.button', { type: 'button', onclick() {
    shown.append(el('li', {}, list[next++]));
    if (next >= list.length) more.remove();
  } }, 'One more hint');
  return [shown, list.length > 1 ? more : null].filter(Boolean);
}

/** The commands and patterns the answer is made of, without showing the answer. */
function toolbox(answer) {
  const facts = measure(compile(answer, commands, constants));
  const names = Object.keys(facts.calls).filter((name) => commands[name]);
  const patterns = PATTERNS.filter(({ uses }) => facts.uses.has(uses));
  // "else" already shows how "if" looks.
  const useful = patterns.filter(({ uses }) => !(uses === 'if' && facts.uses.has('else')));
  return [
    el('dl.reference', {}, names.flatMap((name) => [
      el('dt', {}, `${name}(${(commands[name].names ?? []).join(', ')})`),
      el('dd', {}, commands[name].help)])),
    ...useful.map(({ title, code }) => el('div.pattern', {}, el('h3', {}, title), codeBox(code))),
  ];
}

function ownCode(code) {
  if (!code.trim()) return el('p', {}, 'There is no code yet. Write a line or two first.');
  let program;
  try { program = compile(code, commands, constants); } catch (error) {
    if (!(error instanceof CodeError)) throw error;
    return el('p', {}, `The cube can't read the code yet. Line ${error.line}: ${error.message}`);
  }
  return explained(code, program).element;
}

function answerPart(answer, onUse, onWatch) {
  const code = explained(answer, compile(answer, commands, constants));
  return [
    code.element,
    el('div.actions', {},
      el('button.button', { type: 'button', onclick: () => onWatch(answer, code) }, icon('play'), 'Watch the cube do it'),
      el('button.button', { type: 'button', onclick: () => onUse(answer) }, 'Put it in my code')),
    el('p.fine', {}, 'Read what every line does, and then try to write it yourself. That is how it sticks.'),
  ];
}

/** Code with an explanation under every line. `mark(line)` highlights the one that runs. */
function explained(code, program) {
  const texts = explain(program, commands);
  const rows = code.split('\n').map((line, i) => el('li', {},
    el('code', {}, highlight(line || ' ')),
    texts.has(i + 1) ? el('span.meaning', { style: `margin-left: ${line.search(/\S|$/)}ch` }, texts.get(i + 1)) : null));
  return {
    element: el('ol.explained', {}, rows),
    // Line 1 first, so the whole answer is in view when it starts to play.
    show: (calm) => rows[0].parentElement.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }),
    mark: (line) => rows.forEach((row, i) => row.classList.toggle('running', i + 1 === line)),
  };
}
