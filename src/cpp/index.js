import { parse } from './parser.js';
import { analyze } from './analyzer.js';

export { CodeError } from './errors.js';
export { explain } from './explain.js';
export { execute } from './interpreter.js';
export { measure } from './metrics.js';
export { format, print } from './print.js';

/** Source text in, checked program out. Throws CodeError on the first mistake. */
export function compile(source, commands, constants) {
  return analyze(parse(source), commands, constants);
}
