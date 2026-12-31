/**
 * Error shown to the learner. `kind` decides how the cube reacts:
 *   compile  – found before the program starts, the cube never moves
 *   runtime  – something went wrong while running
 *   crash    – the cube drove into something
 *   endless  – the program never stops
 *   done     – not a mistake, the time on the circuit board is up
 */
export class CodeError extends Error {
  constructor(line, message, kind = 'compile') {
    super(message);
    this.line = line;
    this.kind = kind;
  }
}
