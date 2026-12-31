import { print } from './print.js';

const ALWAYS = { '==': 'is', '!=': 'is not', '<': 'is less than', '>': 'is more than', '<=': 'is at most', '>=': 'is at least' };
const isNumber = (node, value) => node?.type === 'Literal' && (value === undefined || node.value === value);
const isName = (node, name) => node?.type === 'Name' && node.name === name;

/**
 * Explains a program line by line in plain words. Returns a Map from line
 * number to text.
 *
 * `commands` is the command registry. Besides `help` it may have words that
 * make the sentences better:
 *   yes, no  for sensors that answer true or false: "the way ahead is blocked"
 *   says     for sensors that answer with a number: "the color of the parcel"
 */
export function explain(program, commands) {
  const lines = new Map();
  const add = (line, text) => { if (text) lines.set(line, lines.has(line) ? `${lines.get(line)} ${text}` : text); };
  const own = new Set(program.functions.map((fn) => fn.name));

  /** A value in words: "the color of the parcel", "i", "3". */
  function value(node) {
    if (node.type === 'Call' && commands[node.name]?.says) return commands[node.name].says;
    if (node.type === 'Call' && commands[node.name]?.yes) return `whether ${commands[node.name].yes}`;
    if (node.type === 'Call' && own.has(node.name)) return `the answer from ${node.name}()`;
    if (node.type === 'Binary' && '+-*/'.includes(node.op)) return `${value(node.left)} ${{ '+': 'plus', '-': 'minus', '*': 'times', '/': 'divided by' }[node.op]} ${value(node.right)}`;
    return print(node);
  }

  /** A condition in words: "the way ahead is blocked and i is less than 3". */
  function condition(node, wanted = true) {
    if (node.type === 'Unary' && node.op === '!') return condition(node.value, !wanted);
    if (node.type === 'Call' && commands[node.name]?.yes) return commands[node.name][wanted ? 'yes' : 'no'];
    if (node.type === 'Binary') {
      const { op, left, right } = node;
      if (op === '&&' || op === '||') return `${condition(left, wanted)} ${(op === '&&') === wanted ? 'and' : 'or'} ${condition(right, wanted)}`;
      if (left.type === 'Binary' && left.op === '%' && isNumber(left.right, 2) && isNumber(right) && ['==', '!='].includes(op)) {
        return `${value(left.left)} is ${((right.value === 0) === (op === '==')) === wanted ? 'even' : 'odd'}`;
      }
      if (ALWAYS[op]) return wanted ? `${value(left)} ${ALWAYS[op]} ${value(right)}` : `it is not true that ${value(left)} ${ALWAYS[op]} ${value(right)}`;
    }
    if (node.type === 'Literal') return node.value ? 'true, so always' : 'false, so never';
    return `${print(node)} is ${wanted}`;
  }

  /** The usual kind of for loop, described by how many rounds it takes. */
  function rounds({ init, test, update }) {
    if (init?.type !== 'Declare' || test?.type !== 'Binary' || !isName(test.left, init.name)) return null;
    const { name } = init;
    const step = update?.type === 'Assign' && isName(update.target, name) && update.value.type === 'Binary' && isName(update.value.left, name) && isNumber(update.value.right) ? (update.value.op === '-' ? -1 : 1) * update.value.right.value : 0;
    const up = step > 0 && ['<', '<='].includes(test.op);
    const down = step < 0 && ['>', '>='].includes(test.op);
    if (!up && !down) return null;
    if (isNumber(init.value) && isNumber(test.right)) {
      let count = 0;
      let last = init.value.value;
      const goesOn = { '<': (i) => i < test.right.value, '<=': (i) => i <= test.right.value, '>': (i) => i > test.right.value, '>=': (i) => i >= test.right.value }[test.op];
      for (let i = init.value.value; goesOn(i) && count < 1000; i += step) { count++; last = i; }
      if (!count) return 'This loop never runs, because its condition is false from the start.';
      return `Do this ${count} ${count === 1 ? 'time' : 'times'}. ${name} counts ${down ? 'down ' : ''}from ${init.value.value} to ${last}.`;
    }
    if (isNumber(init.value, 0) && test.op === '<' && step === 1) return `Do this ${value(test.right)} times. ${name} counts the rounds, starting from 0.`;
    return `${name} starts at ${value(init.value)}. Do this as long as ${condition(test)}.`;
  }

  function assignment({ target, value: right }) {
    const name = print(target);
    if (right.type === 'Unary' && right.op === '!' && print(right.value) === name) return `Flip ${name}: true becomes false, and false becomes true.`;
    if (right.type === 'Binary' && print(right.left) === name) {
      const amount = value(right.right);
      if (right.op === '+') return `Add ${amount} to ${name}.`;
      if (right.op === '-') return `Take ${amount} away from ${name}.`;
      if (right.op === '*') return `Multiply ${name} by ${amount}.`;
      if (right.op === '/') return `Divide ${name} by ${amount}.`;
    }
    return `Put ${value(right)} in ${name}.`;
  }

  function call(node) {
    if (own.has(node.name)) return `Run your own command ${node.name}().`;
    const { help = '' } = commands[node.name] ?? {};
    return help.match(/^.*?[.](?=\s|$)/)?.[0] ?? help;
  }

  function choice(node, isElse) {
    add(node.line, `${isElse ? 'Otherwise, if' : 'If'} ${condition(node.test)}, do this:`);
    statement(node.then);
    if (!node.otherwise) return;
    if (node.otherwise.type === 'If') { choice(node.otherwise, true); return; }
    add(node.otherwise.line, 'Otherwise, do this:');
    statement(node.otherwise);
  }

  let inSwitch = false;
  function statement(node) {
    switch (node.type) {
      case 'Block': case 'Group': node.body.forEach(statement); break;
      case 'Expression': add(node.line, node.value.type === 'Call' ? call(node.value) : ''); break;
      case 'Declare': {
        const { name, value: start, isConst } = node;
        if (!start) add(node.line, `Make a variable called ${name}, without a value so far.`);
        else if (isConst) add(node.line, `Give ${value(start)} the name ${name}.`);
        else if (start.type === 'Literal') add(node.line, `Make a variable called ${name}. It starts at ${print(start)}.`);
        else add(node.line, `Make a variable called ${name}, and save ${value(start)} in it.`);
        break;
      }
      case 'DeclareList': add(node.line, `Make a list called ${node.name}${node.values ? ` with ${node.values.length} ${node.values.length === 1 ? 'value' : 'values'}. The first one is ${node.name}[0]` : ` with room for ${print(node.size)} values`}.`); break;
      case 'Assign': add(node.line, assignment(node)); break;
      case 'If': choice(node, false); break;
      case 'While': {
        const before = inSwitch;
        inSwitch = false;
        add(node.line, `Do this again and again, as long as ${condition(node.test)}:`);
        statement(node.body);
        inSwitch = before;
        break;
      }
      case 'For': {
        const before = inSwitch;
        inSwitch = false;
        add(node.line, rounds(node) ?? `Do this as long as ${node.test ? condition(node.test) : 'nothing stops it'}.`);
        statement(node.body);
        inSwitch = before;
        break;
      }
      case 'Switch': {
        const before = inSwitch;
        inSwitch = true;
        add(node.line, `Look at ${value(node.test)}, and jump to the case that fits.`);
        for (const { label, body, line } of node.cases) {
          add(line, label ? `If it is ${print(label)}:` : 'If no other case fits:');
          body.forEach(statement);
        }
        inSwitch = before;
        break;
      }
      case 'Break': add(node.line, inSwitch ? 'Done with this case, so leave the switch.' : 'Leave the loop right away.'); break;
      case 'Continue': add(node.line, 'Skip the rest, and begin the next round.'); break;
      case 'Return': add(node.line, node.value ? `Stop here, and answer with ${value(node.value)}.` : 'Stop here, and go back to where the command was called.'); break;
      default: break;
    }
  }

  for (const part of program.parts) {
    if (part.type !== 'Function') { statement(part); continue; }
    const { name, params, line } = part;
    if (name === 'setup') add(line, 'What is in setup() runs once, when the board starts.');
    else if (name === 'loop') add(line, 'What is in loop() runs again and again after that.');
    else if (name === 'main') add(line, 'The program starts here.');
    else add(line, `Make your own command called ${name}.${params.length ? ` It takes ${params.map((p) => p.name).join(' and ')} from the parentheses.` : ''} It only runs when you call it.`);
    part.body.body.forEach(statement);
  }
  return new Map([...lines].map(([line, text]) => [line, text[0].toUpperCase() + text.slice(1)]));
}

/** The reason a loop never stops, for the message to the player. */
export function whyEndless(test) {
  if (!test) return 'it has no condition that could stop it';
  return `${print(test)} never becomes false`;
}
