import { CodeError } from './errors.js';
import { msg } from './messages.js';

export const TYPES = ['int', 'bool', 'float', 'double', 'long', 'void', 'auto'];
export const KEYWORDS = ['for', 'while', 'if', 'else', 'return', 'break', 'continue', 'const', 'switch', 'case', 'default'];

const TOKEN = new RegExp([
  '(\\n)',                                                  // 1 newline
  '[ \\t\\r]+',
  '(//[^\\n]*|#[^\\n]*)',                                   // 2 line comment or #include
  '(/\\*[\\s\\S]*?\\*/)',                                   // 3 block comment
  '(\\d+\\.\\d+|\\d+)',                                     // 4 number
  '([A-Za-zÅÄÖåäö_][A-Za-zÅÄÖåäö_0-9]*)',                   // 5 word
  '(\\+\\+|--|\\+=|-=|\\*=|/=|%=|==|!=|<=|>=|&&|\\|\\||[-+*/%<>=!(){}\\[\\];:,])', // 6 symbol
  '([\\s\\S])',                                             // 7 anything else
].join('|'), 'g');

/** Undo what phone keyboards like to "improve" (long dashes, special spaces). */
function normalize(source) {
  return source.replace(/—/g, '--').replace(/–/g, '-').replace(/\u00a0/g, ' ');
}

/** Turns source text into tokens: { type, value, line, isFloat }. */
export function tokenize(source) {
  const tokens = [];
  let line = 1;
  for (const m of normalize(source).matchAll(TOKEN)) {
    if (m[1]) line++;
    else if (m[3]) line += m[3].split('\n').length - 1;
    else if (m[4]) tokens.push({ type: 'number', value: Number(m[4]), isFloat: m[4].includes('.'), line });
    else if (m[5]) tokens.push({ type: 'word', value: m[5], line });
    else if (m[6]) tokens.push({ type: 'symbol', value: m[6], line });
    else if (m[7]) throw new CodeError(line, msg.badCharacter(m[7]));
  }
  return tokens;
}
