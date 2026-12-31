import { el } from '../app/dom.js';
import { highlight } from './highlight.js';

const INDENT = '  ';
const SYMBOLS = [';', '()', '{ }', '=', '<', '>', '+', '!', '%', '[]', ':', '&&', '||'];
const OPENS_BLOCK = /\{\s*$/;
const IS_CASE = /^\s*(case\b.*|default\s*):\s*$/;
const indentOf = (line) => line.match(/^ */)[0];
/** Indentation for the line after this one. */
const indentAfter = (line) => indentOf(line) + (OPENS_BLOCK.test(line) || IS_CASE.test(line) ? INDENT : '');

/**
 * Code editor made for phones: a plain textarea with line numbers, a colored
 * copy of the text on top of it (a textarea can't have colors), a row of
 * symbols that are hard to reach on a phone keyboard, and buttons that insert
 * whole commands under the selected line.
 */
export class Editor {
  constructor({ onChange, describedBy }) {
    this.onChange = onChange;
    this.line = 0;
    this.history = [];

    this.gutter = el('div.gutter', { 'aria-hidden': 'true', onclick: (event) => this.#pickLine(event) });
    this.bar = el('div.line-bar', { hidden: true });
    this.colors = el('pre.colors', { 'aria-hidden': 'true' });
    this.input = el('textarea.code', {
      'aria-label': 'Your C++ code', 'aria-describedby': describedBy, wrap: 'off',
      autocapitalize: 'off', autocorrect: 'off', autocomplete: 'off', spellcheck: 'false',
      oninput: () => this.#changed({ typed: true }),
      onkeydown: (event) => this.#onKey(event),
      onclick: () => this.#follow(), onkeyup: () => this.#follow(),
      onfocus: () => { document.body.classList.add('typing'); this.#follow(); },
      onblur: () => document.body.classList.remove('typing'),
      onscroll: () => this.#followScroll(),
    });
    this.symbols = el('div.symbols', { role: 'group', 'aria-label': 'Symbols' }, SYMBOLS.map((symbol) => el('button', {
      type: 'button', onmousedown: keepFocus, onclick: () => this.#typeSymbol(symbol),
    }, symbol)));
    this.element = el('div.editor', {}, this.symbols, el('div.editor-body', {}, this.gutter, el('div.code-area', {}, this.bar, this.input, this.colors)));
  }

  get value() { return this.input.value; }

  /** Replaces all code without calling onChange. `gap` is the number of a line that waits for code. */
  load(code, gap = null) {
    this.input.value = code;
    this.history = [];
    // Start in the gap, or on the last line.
    const empty = this.#lines().findIndex((line) => line.length > 0 && !line.trim());
    this.line = gap ? gap - 1 : empty >= 0 ? empty : Math.max(this.#lines().length - 1, 0);
    this.mark(gap, 'gap');
    this.#refresh();
  }

  /** Highlights a line. `tone` is 'running', 'error' or 'gap'. */
  mark(line, tone = 'running') {
    this.bar.hidden = !line;
    if (!line) return;
    this.bar.className = `line-bar ${tone}`;
    this.bar.style.setProperty('--line', line - 1);
  }

  /** Adds a command under the selected line, with the right indentation. */
  insert(text) {
    const lines = this.#lines();
    const current = lines[this.line] ?? '';
    if (text.startsWith('}')) { this.#insertElse(lines, text); return; }

    const blank = !current.trim();
    const above = blank ? lines[this.line - 1] ?? '' : current;
    const home = IS_CASE.test(text) ? lines.slice(0, this.line + 1).findLast((line) => /^\s*switch\b/.test(line)) : null;
    const indent = home ? indentAfter(home) : blank && current.length ? current : indentAfter(above);
    const added = OPENS_BLOCK.test(text) ? [indent + text, indent + INDENT, `${indent}}`] : [indent + text];
    const at = blank ? this.line : this.line + 1;
    lines.splice(at, blank ? 1 : 0, ...added);
    this.#write(lines, at + (added.length > 1 ? 1 : 0));
  }

  /** Replaces all code, in a way that can be undone. */
  replace(code) { this.#write(code.split('\n'), 0); }

  move(by) {
    this.line = Math.max(0, Math.min(this.#lines().length - 1, this.line + by));
    this.#placeCaret();
    this.#refresh();
  }

  removeLine() {
    const lines = this.#lines();
    lines.splice(this.line, 1);
    this.#write(lines.length ? lines : [''], Math.min(this.line, Math.max(lines.length - 1, 0)));
  }

  undo() {
    const last = this.history.pop();
    if (!last) return;
    this.input.value = last.code;
    this.line = last.line;
    this.#changed({ keepHistory: true });
  }

  blur() { this.input.blur(); }

  // --- Internals ----------------------------------------------------------------
  #lines() { return this.input.value.split('\n'); }
  #isFocused() { return document.activeElement === this.input; }

  /** Turns the closest } into } else {, which is what the button is for. */
  #insertElse(lines, text) {
    let at = [this.line, this.line + 1].find((i) => lines[i]?.trim() === '}');
    if (at === undefined) at = lines.findLastIndex((line) => line.trim() === '}');
    if (at < 0) return;
    const indent = indentOf(lines[at]);
    lines.splice(at, 1, indent + text, indent + INDENT, `${indent}}`);
    this.#write(lines, at + 1);
  }

  #write(lines, line) {
    this.#remember();
    this.input.value = lines.join('\n');
    this.line = line;
    this.#placeCaret();
    this.#changed({ keepHistory: true });
  }

  #remember() {
    this.history.push({ code: this.lastValue ?? '', line: this.line });
    if (this.history.length > 100) this.history.shift();
  }

  #changed({ typed = false, keepHistory = false } = {}) {
    if (!keepHistory) this.#remember();
    if (typed) this.#follow();
    this.mark(null);
    this.#refresh();
    this.onChange(this.value);
  }

  #refresh() {
    this.lastValue = this.input.value;
    const count = this.#lines().length;
    this.line = Math.min(this.line, count - 1);
    this.gutter.replaceChildren(...Array.from({ length: count }, (_, i) => el(i === this.line ? 'span.current' : 'span', {}, String(i + 1))));
    this.input.style.setProperty('--lines', Math.max(count, 4));
    this.colors.replaceChildren(...highlight(this.input.value));
    this.input.classList.toggle('has-colors', this.#colorsWork());
    this.#followScroll();
  }

  /** The plain text is only hidden when the colored copy really covers it, so the code can always be read. */
  #colorsWork() {
    return this.colors.textContent === this.input.value && this.colors.offsetWidth > 0 && getComputedStyle(this.colors).position === 'absolute';
  }

  /** Long lines scroll sideways in the textarea, so the colors have to follow. */
  #followScroll() { this.colors.style.transform = `translateX(${-this.input.scrollLeft}px)`; }

  /** The selected line follows the text cursor. */
  #follow() {
    if (!this.#isFocused()) return;
    const line = this.input.value.slice(0, this.input.selectionStart).split('\n').length - 1;
    if (line === this.line) return;
    this.line = line;
    this.#refresh();
  }

  #placeCaret() {
    if (!this.#isFocused()) return; // moving the caret would open the keyboard
    const end = this.#lines().slice(0, this.line + 1).join('\n').length;
    this.input.setSelectionRange(end, end);
  }

  #pickLine(event) {
    const index = [...this.gutter.children].indexOf(event.target);
    if (index < 0) return;
    this.line = index;
    this.#placeCaret();
    this.#refresh();
  }

  #replaceSelection(text, caret = text.length) {
    const { selectionStart: start, selectionEnd: end, value } = this.input;
    this.input.value = value.slice(0, start) + text + value.slice(end);
    this.input.setSelectionRange(start + caret, start + caret);
    this.#changed({ typed: true });
  }

  #typeSymbol(symbol) {
    if (!this.#isFocused()) {
      this.input.focus();
      const end = this.#lines().slice(0, this.line + 1).join('\n').length;
      this.input.setSelectionRange(end, end);
    }
    if (symbol === '()' || symbol === '[]') this.#replaceSelection(symbol, 1);
    else if (symbol === '{ }') {
      const indent = indentOf(this.#lines()[this.line] ?? '');
      this.#replaceSelection(`{\n${indent}${INDENT}\n${indent}}`, 2 + indent.length + INDENT.length);
    } else this.#replaceSelection(symbol);
  }

  #onKey(event) {
    if (event.key === 'Enter' && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      const before = this.input.value.slice(0, this.input.selectionStart).split('\n').pop();
      this.#replaceSelection(`\n${indentAfter(before)}`);
    } else if (event.key === '}') {
      // Step the brace back one level when it is the first thing on the line.
      const start = this.input.selectionStart;
      const before = this.input.value.slice(0, start).split('\n').pop();
      if (before.length >= INDENT.length && !before.trim()) {
        event.preventDefault();
        this.input.setSelectionRange(start - INDENT.length, this.input.selectionEnd);
        this.#replaceSelection('}');
      }
    }
  }
}

/** Keeps the phone keyboard open when a button next to the editor is pressed. */
export function keepFocus(event) { event.preventDefault(); }
