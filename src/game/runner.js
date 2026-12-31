import { execute, CodeError } from '../cpp/index.js';
import { commands, constants, runOptions } from './commands.js';
import { cloneWorld } from './world.js';
import { runInstantly } from './rules.js';

const LINE_PAUSE = 230;      // ms to rest on a line that has no animation
const ENDLESS_PREVIEW = 14;  // steps to show before an endless loop is stopped
const REAL_TIME_MS = 50;     // time on a circuit board that is shown in one go

/**
 * Plays a program step by step.
 *
 * `perform(action, world, done)` animates one action, and `on` has the
 * callbacks step({ line, variables }), done() and error(CodeError).
 * The runner can play, pause and advance one step at a time.
 */
export class Runner {
  constructor({ program, world, perform, speed = () => 1, on }) {
    Object.assign(this, { world, perform, speed, on });
    // Find endless loops up front, so the player does not have to wait for them.
    const { error } = runInstantly(program, cloneWorld(world));
    this.endless = error?.kind === 'endless' ? error : null;
    this.steps = execute(program, world, commands, constants, runOptions(world));
    this.isRealTime = Boolean(world.board);
    this.count = 0;
    this.state = 'paused';
    this.busy = false;
  }

  play() {
    if (this.state === 'finished') return;
    this.state = 'playing';
    if (!this.busy) this.#advance();
  }

  pause() {
    if (this.state === 'playing') this.state = 'paused';
  }

  step() {
    if (this.state === 'finished' || this.busy) return;
    this.state = 'paused';
    this.#advance();
  }

  stop() {
    this.state = 'finished';
    clearTimeout(this.timer);
  }

  #finish(callback, value) {
    this.stop();
    callback(value);
  }

  /**
   * On a circuit board, loop() runs many times per second. Showing every line
   * would be far too slow, so this runs on until enough time has passed on the
   * board, and returns that as one action.
   */
  #gather(event) {
    let shown = event;
    let ms = 0;
    for (;;) {
      ms += event.action?.ms ?? 0;
      if (event.action?.name !== 'passTime' || event.action.ms >= REAL_TIME_MS) shown = event;
      if (ms >= REAL_TIME_MS) break;
      let result;
      try { result = this.steps.next(); } catch (error) { this.ended = { error }; break; }
      if (result.done) { this.ended = {}; break; }
      event = result.value;
    }
    return { line: shown.line, variables: event.variables, action: { name: 'passTime', ms } };
  }

  #advance() {
    if (this.endless && ++this.count > ENDLESS_PREVIEW) { this.#finish(this.on.error, this.endless); return; }
    let result;
    try {
      if (this.ended?.error) throw this.ended.error;
      result = this.ended ? { done: true } : this.steps.next();
    } catch (error) {
      if (!(error instanceof CodeError)) throw error;
      if (error.kind === 'done') { this.#finish(this.on.done); return; }
      this.#finish(this.on.error, error);
      return;
    }
    if (result.done) { this.#finish(this.on.done); return; }

    const { line, variables, action } = this.isRealTime && this.state === 'playing' ? this.#gather(result.value) : result.value;
    this.on.step({ line, variables });
    this.busy = true;
    const next = () => {
      this.busy = false;
      if (this.state === 'playing') this.#advance();
    };
    if (action) this.perform(action, this.world, () => { if (this.state !== 'finished') next(); });
    else this.timer = setTimeout(next, LINE_PAUSE / this.speed());
  }
}
