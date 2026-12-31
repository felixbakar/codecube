import { el, icon } from '../app/dom.js';
import { CodeError, compile, measure } from '../cpp/index.js';
import { commands, constants } from '../game/commands.js';
import { Runner } from '../game/runner.js';
import { statusOf } from '../game/status.js';
import { cloneWorld, describeWorld } from '../game/world.js';
import { Editor, keepFocus } from './editor.js';
import { helpPanel } from './helpPanel.js';
import { highlight } from './highlight.js';

const SPEEDS = [1, 2, 4];
const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The part a level and the free floor have in common: the 3D view, the editor
 * and the controls. The view around it decides what the result means:
 *   theme                            which stage to show, see src/scene/stages
 *   makeWorld()                      a fresh world for each run
 *   onFinish({ program, facts, world, usedHelp })  the program ran to the end
 *   onChange({ code, help })         the code was edited
 *   level, solution                  optional, turn on the help button
 */
export class Workbench {
  constructor({ stage, store, sound, theme, buttons = [], level = null, solution = null, makeWorld, onFinish, onChange }) {
    Object.assign(this, { stage, store, sound, theme, level, solution, makeWorld, onFinish, onChange });
    this.runner = null;
    this.usedHelp = false;

    this.messageText = el('span');
    this.message = el('div.message', { id: 'message', 'aria-live': 'polite', 'aria-atomic': 'true' }, this.messageText);
    this.help = el('div.help-slot');
    this.after = el('div.after'); // room for the result of a level
    this.status = el('span.facts');
    this.variables = el('span.variables');
    this.editor = new Editor({
      describedBy: 'message',
      onChange: (code) => {
        this.stop();
        if (!code.trim()) this.usedHelp = false; // an empty page is a fresh start
        this.onChange?.({ code, help: this.usedHelp });
      },
    });

    this.stepButton = el('button.button', { type: 'button', onclick: () => this.step() }, icon('step'), 'Step');
    this.runLabel = el('span', {}, 'Run');
    this.runButton = el('button.button.go', { type: 'button', onclick: () => this.toggle() }, this.runLabel);
    this.speedButton = el('button.button.speed', { type: 'button', onclick: () => this.#nextSpeed() });
    this.#showSpeed();

    const tool = (name, label, action) => el('button.tool', { type: 'button', 'aria-label': label, title: label, onmousedown: keepFocus, onclick: action }, icon(name));
    this.stageSlot = el('div.stage');
    this.element = el('div.workbench', {},
      el('div.stage-column', {},
        this.stageSlot,
        el('div.readout', {}, this.status, this.variables)),
      el('div.code-column', {},
        this.message, this.after, this.help,
        this.editor.element,
        buttons.length ? el('div.command-buttons', { role: 'group', 'aria-label': 'Commands' }, buttons.map((text) => el('button.command', {
          type: 'button', onmousedown: keepFocus, onclick: () => this.#insert(text),
        }, highlight(text)))) : null,
        el('div.tools', {},
          tool('up', 'Line up', () => this.editor.move(-1)),
          tool('down', 'Line down', () => this.editor.move(1)),
          tool('erase', 'Delete line', () => this.editor.removeLine()),
          tool('undo', 'Undo', () => this.editor.undo()),
          solution ? el('button.button.help-button', { type: 'button', onclick: () => this.openHelp() }, icon('bulb'), 'Help') : null,
          tool('reset', 'Start over', () => this.onReset?.())),
        el('div.controls', {}, this.stepButton, this.runButton, this.speedButton)),
    );
  }

  /** Call when the element is in the page. */
  start({ code, help = false, gap = null }) {
    this.stageSlot.append(this.stage.canvas);
    this.setCode(code, help, gap);
    this.showWorld(this.makeWorld());
  }

  /** `gap` is the number of a line that waits for code. */
  setCode(code, help = false, gap = null) {
    this.usedHelp = help;
    this.editor.load(code, gap);
  }

  showWorld(world) {
    this.world = world;
    this.startWorld = cloneWorld(world);
    this.stage.scene.show(world, this.theme);
    this.#readout({});
  }

  say(text, tone = 'plain') {
    this.messageText.textContent = text;
    this.message.dataset.tone = tone;
    this.message.hidden = !text;
    // Whenever something went wrong, help is one tap away.
    this.message.querySelector('button')?.remove();
    if (this.solution && tone !== 'plain') this.message.append(el('button.button', { type: 'button', onclick: () => this.openHelp() }, icon('bulb'), 'Help me'));
  }

  // --- Help -----------------------------------------------------------------------
  openHelp() {
    if (!this.help.firstChild) {
      this.help.append(helpPanel({
        level: this.level,
        solution: this.solution,
        getCode: () => this.editor.value,
        onUsed: () => { this.usedHelp = true; this.onChange?.({ code: this.editor.value, help: true }); },
        onUse: (code) => {
          this.stop();
          this.editor.replace(code);
          this.usedHelp = true;
          this.closeHelp();
          this.say('The answer is in your code now. Press Run to try it.');
          this.#scrollToScene();
        },
        onWatch: (code, lines) => this.#demo(code, lines),
        onClose: () => this.closeHelp(),
      }));
    }
    this.element.classList.add('reading');
    this.editor.blur();
    this.help.scrollIntoView({ block: 'start', behavior: isCalm() ? 'auto' : 'smooth' });
  }

  closeHelp() {
    this.help.replaceChildren();
    this.element.classList.remove('reading');
  }

  /** Plays the answer in the picture, without touching the player's own code. */
  #demo(code, { show, mark }) {
    this.sound.unlock();
    this.stop();
    this.editor.mark(null);
    this.element.classList.remove('reading');
    this.after.replaceChildren();
    this.say('');
    this.showWorld(this.makeWorld());
    const end = () => { mark(null); this.runner = null; this.#showState('Run'); };
    this.runner = new Runner({
      program: compile(code, commands, constants),
      world: this.world,
      ...this.#screen(),
      on: {
        step: ({ line, variables }) => { mark(line); this.#readout(variables); },
        done: () => { end(); this.react('cheer'); this.say('That was the answer. Now it is your turn.'); },
        error: (error) => { end(); throw error; },
      },
    });
    this.#showState('Pause');
    show(isCalm());
    this.runner.play();
  }

  /** How a program is shown, whoever wrote it. */
  #screen() {
    return {
      speed: () => this.store.settings.speed,
      perform: (action, world, done) => {
        this.sound.play(action.name ?? action, this.store.settings.speed);
        this.stage.scene.perform(action, world, done);
      },
    };
  }

  // --- Running --------------------------------------------------------------------
  toggle() {
    this.sound.unlock();
    if (this.runner?.state === 'playing') { this.runner.pause(); this.#showState('Continue'); return; }
    if (this.runner || this.#prepare()) { this.#showState('Pause'); this.runner.play(); }
  }

  step() {
    this.sound.unlock();
    if (this.runner?.state === 'playing') this.runner.pause();
    if (this.runner || this.#prepare()) { this.#showState('Continue'); this.runner.step(); }
  }

  stop() {
    this.runner?.stop();
    this.runner = null;
    this.stage.scene.stop();
    this.#showState('Run');
  }

  leave() {
    this.stop();
    document.body.classList.remove('typing');
  }

  #prepare() {
    this.editor.blur();
    this.closeHelp();
    this.after.replaceChildren();
    this.showWorld(this.makeWorld());
    this.#scrollToScene();

    let program;
    try {
      program = compile(this.editor.value, commands, constants);
    } catch (error) {
      this.#fail(error);
      this.#scrollToScene();
      return false;
    }
    if (!program.tokens.length) { this.say('Write at least one line of code first.', 'warning'); return false; }

    const facts = measure(program);
    this.say('');
    this.runner = new Runner({
      program,
      world: this.world,
      ...this.#screen(),
      on: {
        step: ({ line, variables }) => { this.editor.mark(line); this.#readout(variables); },
        done: () => this.#end(() => this.onFinish({ program, facts, world: this.world, usedHelp: this.usedHelp })),
        error: (error) => this.#end(() => this.#fail(error)),
      },
    });
    return true;
  }

  /** On a phone the picture sticks to the top, with the message or the code right under it. */
  #scrollToScene() {
    const stage = this.stageSlot.getBoundingClientRect();
    const underneath = this.message.parentElement.getBoundingClientRect();
    const sideBySide = underneath.left >= stage.right;
    if (sideBySide || (stage.top >= 0 && underneath.top >= stage.bottom && underneath.top < innerHeight - 220)) return;
    this.element.scrollIntoView({ block: 'start', behavior: isCalm() ? 'auto' : 'smooth' });
  }

  #end(then) {
    this.runner = null;
    this.editor.mark(null);
    this.#showState('Run');
    then();
    this.#scrollToScene();
  }

  /** Plays a reaction with its sound: crash, cheer or puzzled. */
  react(name) {
    this.sound.play(name);
    this.stage.scene.react(name);
  }

  #fail(error) {
    if (!(error instanceof CodeError)) throw error;
    this.editor.mark(error.line, 'error');
    this.say(`Line ${error.line}: ${error.message}`, 'error');
    this.react(error.kind === 'crash' ? 'crash' : 'puzzled');
  }

  // --- Small things -----------------------------------------------------------------
  #insert(text) {
    this.usedHelp = true;
    this.editor.insert(text);
  }

  #showState(label) {
    this.runLabel.textContent = label;
    this.runButton.dataset.state = label;
  }

  #nextSpeed() {
    const { speed } = this.store.settings;
    this.store.change({ speed: SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] });
    this.#showSpeed();
  }

  #showSpeed() {
    const { speed } = this.store.settings;
    this.speedButton.textContent = `${speed}×`;
    this.speedButton.setAttribute('aria-label', `Speed ${speed} times`);
  }

  #readout(variables) {
    this.status.textContent = statusOf(this.world, this.startWorld);
    this.variables.replaceChildren(...Object.entries(variables).map(([name, value]) => el('span', {}, `${name} = ${format(value)}`)));
    this.stage.canvas.setAttribute('aria-label', describeWorld(cloneWorld(this.world)));
  }
}

const format = (value) => Array.isArray(value) ? `[${value.map(format).join(', ')}]` : value === undefined ? '?' : typeof value === 'number' ? String(Number(value.toFixed(3))) : String(value);
