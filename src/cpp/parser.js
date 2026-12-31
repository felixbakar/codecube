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
      return { type: 'Name', name: token.value, line: token.line, order: i - 1 };
    }
    if ([';', ')', ','].includes(token.value)) fail(previousLine(), msg.missingBefore(token.value));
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

  // --- Statements ------------------------------------------------------------
  function declaration() {
    const typeToken = tokens[i++];
    if (typeToken.value === 'void') fail(typeToken.line, msg.voidVariable());
    const list = [];
    do {
      if (!isPlainName()) fail(typeToken.line, msg.variableNeedsName(typeToken.value));
      const name = tokens[i++];
      let value = null;
      if (is('=')) { i++; value = expression(); }
      list.push({ type: 'Declare', varType: typeToken.value, name: name.value, value, line: name.line });
    } while (is(',') && ++i);
    return list.length === 1 ? list[0] : { type: 'Group', body: list, line: typeToken.line };
  }

  const nameNode = (token) => ({ type: 'Name', name: token.value, line: token.line, order: i });
  const step = (token, sign) => ({
    type: 'Assign', name: token.value, line: token.line,
    value: { type: 'Binary', op: sign, left: nameNode(token), right: { type: 'Literal', value: 1, valueType: 'int', line: token.line }, line: token.line },
  });

  /** A declaration, assignment or expression, without the ending semicolon. */
  function simple() {
    if (isType()) return declaration();
    if ((is('++') || is('--')) && isPlainName(1)) {
      const sign = at().value[0];
      i += 2;
      return step(tokens[i - 1], sign);
    }
    if (isPlainName() && at(1)?.type === 'symbol') {
      const token = at();
      const op = at(1).value;
      if (op === '++' || op === '--') { i += 2; return step(token, op[0]); }
      if (ASSIGN.includes(op)) {
        i += 2;
        let value = expression();
        if (op !== '=') value = { type: 'Binary', op: op[0], left: nameNode(token), right: value, line: token.line };
        return { type: 'Assign', name: token.value, value, line: token.line };
      }
    }
    return { type: 'Expression', value: expression(), line: line() };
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
