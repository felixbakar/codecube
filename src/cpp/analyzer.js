import { CodeError } from './errors.js';
import { msg } from './messages.js';
import { didYouMean } from './suggest.js';

/**
 * Checks what a real C++ compiler would check before anything runs: names,
 * number of arguments, functions defined before use and missing returns.
 * Also writes `valueType` on expressions so the interpreter can tell integer
 * division from decimal division.
 *
 * `commands` is the game's command registry: { name: { params, returns } }.
 * `constants` are ready-made whole numbers, like RED: { name: number }.
 *
 * A scope maps a name to { type, isList, isConst, size }.
 */
export function analyze(program, commands, constants = {}) {
  const userFunctions = new Map();
  const fail = (line, message) => { throw new CodeError(line, message); };

  for (const fn of program.functions) {
    if (commands[fn.name] || fn.name in constants || userFunctions.has(fn.name)) fail(fn.line, msg.functionExists(fn.name));
    userFunctions.set(fn.name, fn);
  }

  let scopes = [new Map()];
  let currentFunction = null;
  let loopDepth = 0;
  let switchDepth = 0;

  const find = (name) => {
    for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(name)) return scopes[i].get(name);
    return null;
  };
  const visibleNames = () => [...scopes.flatMap((scope) => [...scope.keys()]), ...Object.keys(constants)];
  const functionNames = () => [...Object.keys(commands), ...userFunctions.keys()];
  const withScope = (work) => { scopes.push(new Map()); work(); scopes.pop(); };

  function call(node, needsValue) {
    const fn = userFunctions.get(node.name);
    const command = commands[node.name];
    if (!fn && !command) fail(node.line, msg.unknownFunction(node.name, didYouMean(node.name, functionNames())));
    if (fn && fn.order > node.order) fail(node.line, msg.usedBeforeDefined(node.name));
    const wanted = (fn ?? command).params.length;
    if (node.args.length > wanted) fail(node.line, msg.tooManyArgs(node.name, wanted));
    if (node.args.length < wanted) fail(node.line, msg.tooFewArgs(node.name, wanted));
    node.args.forEach((arg) => expression(arg));
    const returns = fn ? fn.returnType : command.returns;
    if (needsValue && returns === 'void') fail(node.line, msg.voidAsValue(node.name));
    return returns;
  }

  function expression(node, needsValue = true) {
    switch (node.type) {
      case 'Literal': break;
      case 'Name': {
        const variable = find(node.name);
        if (variable?.isList) fail(node.line, msg.isList(node.name));
        if (variable) node.valueType = variable.type;
        else if (node.name in constants) node.valueType = 'int';
        else if (commands[node.name] || userFunctions.has(node.name)) fail(node.line, msg.missingCallParens(node.name));
        else fail(node.line, msg.notDeclared(node.name, didYouMean(node.name, [...visibleNames(), ...functionNames()])));
        break;
      }
      case 'Element': {
        const list = find(node.name);
        if (!list) fail(node.line, msg.notDeclared(node.name, didYouMean(node.name, visibleNames())));
        if (!list.isList) fail(node.line, msg.isNotList(node.name));
        expression(node.index);
        node.valueType = list.type;
        break;
      }
      case 'Call': node.valueType = call(node, needsValue); break;
      case 'Unary': {
        const inner = expression(node.value);
        node.valueType = node.op === '!' ? 'bool' : inner;
        break;
      }
      case 'Binary': {
        const types = [expression(node.left), expression(node.right)];
        if (['+', '-', '*', '/', '%'].includes(node.op)) {
          node.valueType = types.some((t) => t === 'float' || t === 'double') ? 'float' : 'int';
        } else node.valueType = 'bool';
        break;
      }
      default: throw new Error(`Unknown expression ${node.type}`);
    }
    return node.valueType;
  }

  const mentions = (node, name) => {
    if (!node || typeof node !== 'object') return false;
    if ((node.type === 'Name' || node.type === 'Element') && node.name === name) return true;
    return [node.left, node.right, node.value, node.index, ...(node.args ?? [])].some((child) => mentions(child, name));
  };

  /** Adds a variable or list to the innermost scope. */
  function declare(node, info) {
    if (node.name in constants) fail(node.line, msg.constantName(node.name));
    scopes[scopes.length - 1].set(node.name, info);
  }

  function statement(node) {
    switch (node.type) {
      case 'Block': withScope(() => node.body.forEach(statement)); break;
      case 'Group': node.body.forEach(statement); break;
      case 'Expression': expression(node.value, false); break;
      case 'Declare': {
        const scope = scopes[scopes.length - 1];
        if (scope.has(node.name)) fail(node.line, msg.alreadyDeclared(node.name));
        if (mentions(node.value, node.name) && find(node.name)) fail(node.line, msg.shadowsItself(node.name, node.varType));
        const valueType = node.value ? expression(node.value) : 'int';
        if (node.varType === 'auto') node.varType = valueType;
        declare(node, { type: node.varType, isConst: node.isConst });
        break;
      }
      case 'DeclareList': {
        if (scopes[scopes.length - 1].has(node.name)) fail(node.line, msg.alreadyDeclared(node.name));
        if (node.size) expression(node.size);
        node.values?.forEach((value) => expression(value));
        if (node.size?.type === 'Literal' && node.values?.length > node.size.value) fail(node.line, msg.tooManyValues(node.name, node.size.value));
        declare(node, { type: node.varType, isList: true, isConst: node.isConst });
        break;
      }
      case 'Assign': {
        const { target } = node;
        const variable = find(target.name);
        if (!variable && target.name in constants) fail(node.line, msg.isConst(target.name));
        if (!variable) fail(node.line, msg.notDeclared(target.name, didYouMean(target.name, visibleNames())));
        if (variable.isConst) fail(node.line, msg.isConst(target.name));
        expression(target);
        expression(node.value);
        break;
      }
      case 'If':
        expression(node.test);
        withScope(() => statement(node.then));
        if (node.otherwise) withScope(() => statement(node.otherwise));
        break;
      case 'While':
        expression(node.test);
        loopDepth++;
        withScope(() => statement(node.body));
        loopDepth--;
        break;
      case 'For':
        withScope(() => {
          if (node.init) statement(node.init);
          if (node.test) expression(node.test);
          loopDepth++;
          withScope(() => statement(node.body));
          loopDepth--;
          if (node.update) statement(node.update);
        });
        break;
      case 'Switch': switchCases(node); break;
      case 'Break':
      case 'Continue':
        if (!loopDepth && !(node.type === 'Break' && switchDepth)) fail(node.line, msg.loopWordOutside(node.type.toLowerCase()));
        break;
      case 'Return':
        if (currentFunction) {
          currentFunction.hasReturn = true;
          const isVoid = currentFunction.returnType === 'void';
          if (isVoid && node.value) fail(node.line, msg.returnValueInVoid(currentFunction.name));
          if (!isVoid && !node.value) fail(node.line, msg.returnNeedsValue(currentFunction.name, currentFunction.returnType));
        }
        if (node.value) expression(node.value);
        break;
      default: throw new Error(`Unknown statement ${node.type}`);
    }
  }

  function switchCases(node) {
    if (['float', 'double'].includes(expression(node.test))) fail(node.line, msg.switchOnDecimal());
    const seen = new Set();
    switchDepth++;
    withScope(() => node.cases.forEach(({ label, body, line }) => {
      const key = label ? caseValue(label) : 'default';
      if (key === null) fail(line, msg.caseNotConstant());
      if (seen.has(key)) fail(line, msg.caseTwice(label?.name ?? key));
      seen.add(key);
      body.forEach(statement);
    }));
    switchDepth--;
  }

  /** The value of a case label, or null when it is not a fixed whole number. */
  function caseValue(label) {
    if (label.type === 'Literal' && label.valueType !== 'float') return Number(label.value);
    if (label.type === 'Unary' && label.op === '-' && label.value.type === 'Literal') return -label.value.value;
    if (label.type !== 'Name') return null;
    if (find(label.name)) return find(label.name).isConst ? label.name : null;
    if (label.name in constants) return constants[label.name];
    expression(label); // explains names that don't exist
    return null;
  }

  function functionBody(fn) {
    const outer = scopes;
    scopes = [outer[0], new Map(fn.params.map((p) => [p.name, { type: p.varType }]))];
    currentFunction = fn;
    fn.body.body.forEach(statement);
    if (fn.returnType !== 'void' && fn.name !== 'main' && !fn.hasReturn) fail(fn.line, msg.missingReturn(fn.name, fn.returnType));
    currentFunction = null;
    scopes = outer;
  }

  // Walk functions and statements in the order they were written, so the first
  // error in the text is also the first one reported.
  for (const part of program.parts) {
    if (part.type === 'Function') functionBody(part);
    else statement(part);
  }
  return program;
}
