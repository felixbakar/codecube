import { el } from '../app/dom.js';
import { KEYWORDS, TYPES } from '../cpp/lexer.js';
import { commands, constants } from '../game/commands.js';

// Looser than the real lexer, since half-written code has to get colors too.
const PIECES = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|#[^\n]*)|(\d+(?:\.\d+)?)|([A-Za-zÅÄÖåäö_][A-Za-zÅÄÖåäö_0-9]*)|(\s+)|([\s\S])/g;

function kindOf(word, isCall) {
  if (TYPES.includes(word)) return 'type';
  if (KEYWORDS.includes(word)) return 'keyword';
  if (word === 'true' || word === 'false' || word in constants) return 'constant';
  if (isCall) return commands[word] ? 'command' : 'own';
  return null;
}

/** Splits code into colored pieces. The text stays exactly the same. */
export function highlight(code) {
  const nodes = [];
  const add = (text, kind) => nodes.push(kind ? el(`span.tok-${kind}`, {}, text) : text);
  for (const match of code.matchAll(PIECES)) {
    const [text, comment, number, word, space] = match;
    if (comment) add(text, 'comment');
    else if (number) add(text, 'number');
    else if (word) add(text, kindOf(word, /^\s*\(/.test(code.slice(match.index + text.length, match.index + text.length + 4))));
    else add(text, space ? null : 'symbol');
  }
  return nodes;
}

/** A box with colored code. */
export const codeBox = (code) => el('pre', {}, highlight(code));
