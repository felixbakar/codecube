import { CodeError } from './errors.js';
import { whyEndless } from './explain.js';
import { msg } from './messages.js';

const MAX_TICKS = 6000;
const MAX_DEPTH = 60;
const BREAK = { type: 'break' };
const CONTINUE = { type: 'continue' };

const convert = (type, value) => {
  if (type === 'bool') return Boolean(value);
  if (type === 'float' || type === 'double') return Number(value);
  return Math.trunc(Number(value));
};

/**
 * Runs an analyzed program against a world.
 *
 * This is a generator, so the caller decides the tempo: it yields
 *   { line, variables, action }
 * after every step. `action` is set when the cube did something that should be
 * animated. A plain loop over the generator runs the program instantly, which
 * is how the hidden test worlds are checked.
 *
 * `everyLoop(world)` turns on Arduino style: setup() runs once and then loop()
 * again and again. It is called after each round and returns the action to
 * play, or null when it is time to stop. A command can also stop the program
 * by failing with the kind 'done'.
 */
export function* execute(program, world, commands, constants = {}, { everyLoop = null } = {}) {
  const functions = new Map(program.functions.map((fn) => [fn.name, fn]));
  const globals = new Map();
  let scopes = [globals];
  let ticks = 0;
  let depth = 0;

  const running = []; // the loops the program is inside right now, innermost last
  const tick = (line) => {
    if (++ticks <= MAX_TICKS) return;
    // The outermost loop that is still running is the one that never ends.
    const loop = running[0];
    throw new CodeError(loop?.line ?? line, msg.endless(loop && whyEndless(loop.test)), 'endless');
  };
  const find = (name) => {
    for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(name)) return scopes[i].get(name);
    return null;
  };
  const snapshot = () => {
    const variables = {};
    for (const scope of scopes) for (const [name, slot] of scope) variables[name] = slot.isList ? [...slot.value] : slot.value;
    return variables;
  };
  const event = (line, action = null) => ({ line, variables: snapshot(), action });

  function* callFunction(node, args) {
    const fn = functions.get(node.name);
    if (++depth > MAX_DEPTH) throw new CodeError(node.line, msg.tooDeep(fn.name), 'runtime');
    const outer = scopes;
    scopes = [globals, new Map(fn.params.map((p, i) => [p.name, { type: p.varType, value: convert(p.varType, args[i]) }]))];
    yield event(node.line);
    const result = yield* list(fn.body.body);
    scopes = outer;
    depth--;
    if (fn.returnType === 'void' || fn.name === 'main') return 0;
    if (result?.type !== 'return') throw new CodeError(fn.line, msg.noReturnReached(fn.name), 'runtime');
    return convert(fn.returnType, result.value);
  }

  function* evaluate(node) {
    switch (node.type) {
      case 'Literal': return node.value;
      case 'Name': {
        const slot = find(node.name);
        if (!slot && node.name in constants) return constants[node.name];
        if (!slot || slot.value === undefined) throw new CodeError(node.line, msg.noValueYet(node.name), 'runtime');
        return slot.value;
      }
      case 'Element': {
        const { list, index } = yield* locate(node);
        if (list[index] === undefined) throw new CodeError(node.line, msg.noValueInList(node.name, index), 'runtime');
        return list[index];
      }
      case 'Call': {
        tick(node.line);
        const args = [];
        for (const arg of node.args) args.push(yield* evaluate(arg));
        if (functions.has(node.name)) return yield* callFunction(node, args);
        const command = commands[node.name];
        if (command.read) {
          const value = command.read(world, (message, kind = 'runtime') => { throw new CodeError(node.line, message, kind); }, args);
          if (command.show) yield event(node.line, command.show(value, world));
          return value;
        }
        const action = command.run(world, args, (message, kind = 'runtime') => { throw new CodeError(node.line, message, kind); });
        yield event(node.line, action);
        return 0;
      }
      case 'Unary': {
        const value = yield* evaluate(node.value);
        return node.op === '!' ? !value : -value;
      }
      case 'Binary': return yield* binary(node);
      default: throw new Error(`Unknown expression ${node.type}`);
    }
  }

  /** Finds the list and checks that the index is inside it. */
  function* locate(node) {
    const index = Math.trunc(Number(yield* evaluate(node.index)));
    const list = find(node.name).value;
    if (index < 0 || index >= list.length) throw new CodeError(node.line, msg.outsideList(node.name, index, list.length), 'runtime');
    return { list, index };
  }

  function* binary(node) {
    const left = yield* evaluate(node.left);
    if (node.op === '&&') return Boolean(left) && Boolean(yield* evaluate(node.right));
    if (node.op === '||') return Boolean(left) || Boolean(yield* evaluate(node.right));
    const a = Number(left);
    const b = Number(yield* evaluate(node.right));
    switch (node.op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '==': return a === b;
      case '!=': return a !== b;
      case '<': return a < b;
      case '>': return a > b;
      case '<=': return a <= b;
      case '>=': return a >= b;
      default:
        if (b === 0) throw new CodeError(node.line, msg.divideByZero(), 'runtime');
        if (node.op === '%') return a % b;
        return node.valueType === 'float' ? a / b : Math.trunc(a / b);
    }
  }

  function* list(body) {
    for (const node of body) {
      const signal = yield* statement(node);
      if (signal) return signal;
    }
    return null;
  }

  function* scoped(work) {
    scopes.push(new Map());
    const signal = yield* work();
    scopes.pop();
    return signal;
  }

  /** Runs a loop body once. Returns a signal that should end the loop, if any. */
  function* loopBody(node) {
    const signal = yield* scoped(() => statement(node.body));
    return signal === CONTINUE ? null : signal;
  }

  function* statement(node) {
    tick(node.line);
    switch (node.type) {
      case 'Block': return yield* scoped(() => list(node.body));
      case 'Group': return yield* list(node.body);
      case 'Expression': yield* evaluate(node.value); return null;
      case 'Declare': {
        const value = node.value ? convert(node.varType, yield* evaluate(node.value)) : undefined;
        scopes[scopes.length - 1].set(node.name, { type: node.varType, value });
        yield event(node.line);
        return null;
      }
      case 'DeclareList': {
        const values = [];
        for (const value of node.values ?? []) values.push(convert(node.varType, yield* evaluate(value)));
        const size = node.size ? Math.trunc(Number(yield* evaluate(node.size))) : values.length;
        if (size < 1 || size > 1000) throw new CodeError(node.line, msg.badListSize(node.name), 'runtime');
        if (values.length > size) throw new CodeError(node.line, msg.tooManyValues(node.name, size), 'runtime');
        // Like in C++, missing values become 0 when some are given, and are unknown when none are.
        const value = Array.from({ length: size }, (_, i) => values[i] ?? (node.values ? 0 : undefined));
        scopes[scopes.length - 1].set(node.name, { type: node.varType, isList: true, value });
        yield event(node.line);
        return null;
      }
      case 'Assign': {
        const value = yield* evaluate(node.value);
        const slot = find(node.target.name);
        if (node.target.type === 'Element') {
          const { list, index } = yield* locate(node.target);
          list[index] = convert(slot.type, value);
        } else slot.value = convert(slot.type, value);
        yield event(node.line);
        return null;
      }
      case 'If': {
        const test = yield* evaluate(node.test);
        yield event(node.line);
        if (test) return yield* scoped(() => statement(node.then));
        return node.otherwise ? yield* scoped(() => statement(node.otherwise)) : null;
      }
      case 'Switch': {
        const value = Number(yield* evaluate(node.test));
        yield event(node.line);
        let start = -1;
        for (const [i, { label }] of node.cases.entries()) if (label && Number(yield* evaluate(label)) === value) { start = i; break; }
        if (start < 0) start = node.cases.findIndex(({ label }) => !label);
        if (start < 0) return null;
        // Runs on into the next case until there is a break, like in C++.
        const signal = yield* scoped(() => list(node.cases.slice(start).flatMap(({ body }) => body)));
        return signal === BREAK ? null : signal;
      }
      case 'While':
        running.push(node);
        while (yield* evaluate(node.test)) {
          tick(node.line);
          yield event(node.line);
          const signal = yield* loopBody(node);
          if (signal === BREAK) break;
          if (signal) { running.pop(); return signal; }
        }
        running.pop();
        return null;
      case 'For':
        return yield* scoped(function* () {
          if (node.init) yield* statement(node.init);
          running.push(node);
          while (!node.test || (yield* evaluate(node.test))) {
            tick(node.line);
            const signal = yield* loopBody(node);
            if (signal === BREAK) break;
            if (signal) { running.pop(); return signal; }
            if (node.update) yield* statement(node.update);
          }
          running.pop();
          return null;
        });
      case 'Break': return BREAK;
      case 'Continue': return CONTINUE;
      case 'Return': return { type: 'return', value: node.value ? yield* evaluate(node.value) : 0 };
      default: throw new Error(`Unknown statement ${node.type}`);
    }
  }

  const signal = yield* list(program.body);
  if (everyLoop && functions.has('setup')) yield* callFunction({ name: 'setup', line: functions.get('setup').line }, []);
  if (everyLoop && functions.has('loop')) {
    const { line } = functions.get('loop');
    let action;
    do {
      ticks = 0; // every round gets a fresh budget, since loop() is meant to go on forever
      yield* callFunction({ name: 'loop', line }, []);
      action = everyLoop(world);
      if (action) yield event(line, action);
    } while (action);
  }
  if (!signal && functions.has('main')) yield* callFunction({ name: 'main', line: functions.get('main').line }, []);
}
