import { CodeError } from './errors.js';
import { msg } from './messages.js';
import { tokenize, TYPES, KEYWORDS } from './lexer.js';
import { didYouMean } from './suggest.js';

const ASSIGN = ['=', '+=', '-=', '*=', '/=', '%='];

/**
 * Parses the C++ subset used in the game.
 *
 * Returns { body, functions, parts, tokens } where body is a list of statements and
 * functions is a list of { type, name, params, body, line, order }.
 * Every node has `type` and `line`. `order` is the token position, which lets
 * the analyzer check that functions are defined before they are used.
 */
export function parse(source) {
  const tokens = tokenize(source);
  const functions = [];
  let i = 0;

  // --- Token helpers ---------------------------------------------------------
  const at = (offset = 0) => tokens[i + offset];
  const is = (value, offset = 0) => at(offset)?.type !== 'number' && at(offset)?.value === value;
  const isWord = (offset = 0) => at(offset)?.type === 'word';
  const isType = (offset = 0) => isWord(offset) && TYPES.includes(at(offset).value);
  const isPlainName = (offset = 0) => isWord(offset) && !TYPES.includes(at(offset).value) && !KEYWORDS.includes(at(offset).value);
  const line = () => (at() ?? tokens[tokens.length - 1]).line;
  const previousLine = () => (tokens[i - 1] ?? tokens[0]).line;
  const fail = (atLine, message) => { throw new CodeError(atLine, message); };
  const expect = (value, message) => { if (!is(value)) fail(previousLine(), message); i++; };

  function endStatement() {
    if (is(';')) { i++; return; }
    if (is(')')) fail(line(), msg.extraParen());
    if (is(':')) fail(line(), msg.colon());
    fail(previousLine(), msg.missingSemicolon());
  }

  // --- Expressions, lowest precedence first ----------------------------------
  const binaryLevel = (operators, next) => () => {
    let left = next();
    while (at()?.type === 'symbol' && operators.includes(at().value)) {
      const op = tokens[i++];
      left = { type: 'Binary', op: op.value, left, right: next(), line: op.line };
    }
    return left;
  };
  const product = binaryLevel(['*', '/', '%'], unary);
  const sum = binaryLevel(['+', '-'], product);
  const relation = binaryLevel(['<', '>', '<=', '>='], sum);
  const equality = binaryLevel(['==', '!='], relation);
  const conjunction = binaryLevel(['&&'], equality);
  const expression = binaryLevel(['||'], conjunction);

  function unary() {
    if (is('-') || is('!')) {
      const op = tokens[i++];
      return { type: 'Unary', op: op.value, value: unary(), line: op.line };
    }
    return atom();
  }

  function atom() {
    const token = at();
    if (!token) fail(previousLine(), msg.codeEndsEarly());
    if (token.type === 'number') {
      i++;
      return { type: 'Literal', value: token.value, valueType: token.isFloat ? 'float' : 'int', line: token.line };
    }
    if (token.value === '(') {
      i++;
      const inner = expression();
      expect(')', msg.missingCloseParen());
      return inner;
    }
    if (token.type === 'word') {
      if (token.value === 'true' || token.value === 'false') {
        i++;
        return { type: 'Literal', value: token.value === 'true', valueType: 'bool', line: token.line };
      }
      if (!isPlainName()) fail(token.line, msg.unexpected(token.value));
      i++;
      if (is('(')) return call(token);
      if (is('[')) return element(token);
      return { type: 'Name', name: token.value, line: token.line, order: i - 1 };
    }
    if ([';', ')', ','].includes(token.value)) fail(previousLine(), msg.missingBefore(token.value));
    if (token.value === ':') fail(token.line, msg.colon());
    return fail(token.line, msg.unexpected(token.value));
  }

  function call(nameToken) {
    const node = { type: 'Call', name: nameToken.value, args: [], line: nameToken.line, order: i - 1 };
    i++;
    if (is(')')) { i++; return node; }
    if (!at() || is(';') || is('{') || is('}')) fail(nameToken.line, msg.missingCloseParen());
    do { node.args.push(expression()); } while (is(',') && ++i);
    expect(')', msg.missingCloseParen());
    return node;
  }

  /** One value in a list: name[index]. */
  function element(nameToken) {
    i++;
    const index = expression();
    expect(']', msg.missingCloseBracket());
    return { type: 'Element', name: nameToken.value, index, line: nameToken.line };
  }

  // --- Statements ------------------------------------------------------------
  function declaration() {
    const isConst = is('const');
    if (isConst) i++;
    if (!isType()) fail(previousLine(), msg.constNeedsType());
    const typeToken = tokens[i++];
    if (typeToken.value === 'void') fail(typeToken.line, msg.voidVariable());
    const list = [];
    do {
      if (!isPlainName()) fail(typeToken.line, msg.variableNeedsName(typeToken.value));
      const name = tokens[i++];
      if (is('[')) { list.push(listDeclaration(typeToken, name, isConst)); continue; }
      let value = null;
      if (is('=')) { i++; value = expression(); }
      if (isConst && !value) fail(name.line, msg.constNeedsValue(name.value));
      list.push({ type: 'Declare', varType: typeToken.value, name: name.value, value, isConst, line: name.line });
    } while (is(',') && ++i);
    return list.length === 1 ? list[0] : { type: 'Group', body: list, line: typeToken.line };
  }

  /** int list[5]; or int list[] = {1, 2, 3}; */
  function listDeclaration(typeToken, name, isConst) {
    i++;
    const size = is(']') ? null : expression();
    expect(']', msg.missingCloseBracket());
    let values = null;
    if (is('=')) {
      i++;
      if (!is('{')) fail(name.line, msg.arrayNeedsBraces(name.value));
      i++;
      values = [];
      while (at() && !is('}')) {
        values.push(expression());
        if (is(',')) i++;
        else if (!is('}')) fail(previousLine(), msg.missingCloseBrace());
      }
      expect('}', msg.missingCloseBrace());
    }
    if (!size && !values) fail(name.line, msg.arrayNeedsSize(name.value));
    return { type: 'DeclareList', varType: typeToken.value, name: name.value, size, values, isConst, line: name.line };
  }

  const change = (target, op, right) => ({
    type: 'Assign', target, line: target.line,
    value: op === '=' ? right : { type: 'Binary', op: op[0], left: target, right, line: target.line },
  });
  const one = (atLine) => ({ type: 'Literal', value: 1, valueType: 'int', line: atLine });
  const isTarget = (node) => node.type === 'Name' || node.type === 'Element';

  /** A declaration, assignment or expression, without the ending semicolon. */
  function simple() {
    if (isType() || is('const')) return declaration();
    const startLine = line();
    if (is('++') || is('--')) {
      const op = tokens[i++].value;
      const target = unary();
      if (!isTarget(target)) fail(startLine, msg.cannotChange());
      return change(target, op, one(startLine));
    }
    const value = expression();
    const op = at()?.type === 'symbol' ? at().value : null;
    if (op === '++' || op === '--' || ASSIGN.includes(op)) {
      if (!isTarget(value)) fail(startLine, msg.cannotChange());
      i++;
      return change(value, op, op === '++' || op === '--' ? one(startLine) : expression());
    }
    return { type: 'Expression', value, line: startLine };
  }

  function condition(word) {
    expect('(', msg.missingOpenParen(word));
    const test = expression();
    if (is('=')) fail(line(), msg.assignInCondition());
    expect(')', msg.missingCloseParen());
    return test;
  }

  function bodyOf(word, headerLine) {
    if (is(';')) fail(headerLine, msg.semicolonAfterHeader(word));
    if (!at()) fail(headerLine, msg.nothingAfter(word));
    return statement();
  }

  function block() {
    const open = tokens[i++];
    const body = [];
    while (at() && !is('}')) body.push(statement());
    if (!at()) fail(open.line, msg.unclosedBrace());
    i++;
    return { type: 'Block', body, line: open.line };
  }

  function forLoop() {
    const node = { type: 'For', line: line(), init: null, test: null, update: null };
    i++;
    expect('(', msg.missingOpenParen('for'));
    const part = (read) => {
      const value = is(';') ? null : read();
      if (!is(';')) fail(node.line, msg.forParts());
      i++;
      return value;
    };
    node.init = part(simple);
    node.test = part(expression);
    if (!is(')')) node.update = simple();
    expect(')', msg.missingCloseParen());
    node.body = bodyOf('for', node.line);
    return node;
  }

  function ifStatement() {
    const node = { type: 'If', line: line(), otherwise: null };
    i++;
    node.test = condition('if');
    node.then = bodyOf('if', node.line);
    if (is('else')) {
      const elseLine = line();
      i++;
      node.otherwise = bodyOf('else', elseLine);
    }
    return node;
  }

  /**
   * switch (value) { case 1: … break; default: … }
   * `cases` is a list of { label, body, line }, where label is null for default.
   */
  function switchStatement() {
    const node = { type: 'Switch', line: line(), cases: [] };
    i++;
    node.test = condition('switch');
    if (!is('{')) fail(node.line, msg.switchNeedsBrace());
    const open = tokens[i++];
    while (at() && !is('}')) {
      if (is('case') || is('default')) {
        const word = tokens[i++];
        const label = word.value === 'case' ? expression() : null;
        if (!is(':')) fail(previousLine(), msg.caseNeedsColon(word.value === 'case' ? 'the value of the case' : 'default'));
        i++;
        node.cases.push({ type: 'Case', label, body: [], line: word.line });
      } else {
        if (!node.cases.length) fail(line(), msg.switchNeedsCase());
        node.cases[node.cases.length - 1].body.push(statement());
      }
    }
    if (!at()) fail(open.line, msg.unclosedBrace());
    i++;
    return node;
  }

  /** True for "name(int x) {" and "name() {": a function without its return type. */
  function looksLikeUntypedFunction() {
    if (!isPlainName() || !is('(', 1)) return false;
    if (isType(2)) return true;
    let depth = 0;
    for (let k = i + 1; k < tokens.length; k++) {
      if (tokens[k].value === '(') depth++;
      if (tokens[k].value === ')' && --depth === 0) return tokens[k + 1]?.value === '{';
    }
    return false;
  }

  function statement() {
    const start = at();
    const startLine = line();
    if (is('{')) return block();
    if (is('}')) fail(startLine, msg.extraBrace());
    if (is(';')) { i++; return { type: 'Group', body: [], line: startLine }; }
    if (is('for')) return forLoop();
    if (is('if')) return ifStatement();
    if (is('else')) fail(startLine, msg.elseWithoutIf());
    if (is('switch')) return switchStatement();
    if (is('case') || is('default')) fail(startLine, msg.caseOutside(start.value));
    if (is('while')) {
      i++;
      const test = condition('while');
      return { type: 'While', test, body: bodyOf('while', startLine), line: startLine };
    }
    if (is('return')) {
      i++;
      const value = is(';') ? null : expression();
      endStatement();
      return { type: 'Return', value, line: startLine };
    }
    if (is('break') || is('continue')) {
      i++;
      endStatement();
      return { type: start.value === 'break' ? 'Break' : 'Continue', line: startLine };
    }
    if (isType() && isWord(1) && is('(', 2)) fail(startLine, msg.functionInside(at(1).value));
    if (looksLikeUntypedFunction()) fail(startLine, msg.functionNeedsType(start.value));
    if (isPlainName() && isWord(1)) {
      fail(startLine, msg.unknownWord(start.value, didYouMean(start.value, [...TYPES, ...KEYWORDS])));
    }
    const node = simple();
    endStatement();
    return node;
  }

  function functionDefinition() {
    const returnType = tokens[i++].value;
    const name = tokens[i++];
    const order = i - 1;
    i++;
    const params = [];
    while (at() && !is(')')) {
      if (!isType() || is('void') || !isPlainName(1)) fail(name.line, msg.parameterForm());
      params.push({ varType: at().value, name: at(1).value });
      i += 2;
      if (is(',')) i++;
      else if (!is(')')) fail(name.line, msg.missingCloseParen());
    }
    expect(')', msg.missingCloseParen());
    if (!is('{')) fail(name.line, msg.functionNeedsBrace(name.value));
    functions.push({ type: 'Function', returnType, name: name.value, params, body: block(), line: name.line, order });
  }

  // --- Program ---------------------------------------------------------------
  const body = [];
  const parts = []; // functions and statements together, in the order they were written
  while (at()) {
    if (isType() && isWord(1) && is('(', 2)) {
      functionDefinition();
      parts.push(functions[functions.length - 1]);
    } else {
      body.push(statement());
      parts.push(body[body.length - 1]);
    }
  }
  return { body, functions, parts, tokens };
}
