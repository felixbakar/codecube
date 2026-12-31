/**
 * The circuit board: pins, the parts connected to them, and a clock that counts
 * milliseconds. The commands have the same names as on a real ESP32 with Arduino.
 *
 * In a layout, `board` looks like this:
 *   duration: 4000                  how long the test runs, in ms
 *   parts: [{ kind, pin, at: [x, y], … }, …]
 *     outputs: led (color), pump
 *     inputs:  button (pressed: [[from, to], …]), light, soil or knob (values: [[ms, value], …])
 *   goal: what should happen, one of
 *     { pins, steps: [[[value, …], ms], …] }   the pins go through these steps, again and again
 *     { pins, follow: (read, memory) => [value, …] }  what the pins should show, from the inputs
 *     { pins, fade: true }                     goes softly up and down between 0 and 255
 *
 * World data has to be plain, so `follow` is worked out for every moment when
 * the board is made.
 */
export const HIGH = 1;
export const LOW = 0;
export const PIN_MODES = { INPUT: 1, OUTPUT: 3, INPUT_PULLUP: 5 }; // same numbers as on a real ESP32
export const LOOP_MS = 20;       // time one round of loop() takes
export const MAX_ANALOG = 4095;  // analogRead() has 12 bits
const SAMPLE_MS = 20;
const REACTION_MS = 200;         // how quickly the outputs have to follow the inputs
const TOLERANCE_MS = 45;         // how far off a step may be
const INPUTS = ['button', 'light', 'soil', 'knob'];

export const isInput = (part) => INPUTS.includes(part.kind);
export const partOn = (board, pin) => board.parts.find((part) => part.pin === pin) ?? null;

export function createBoard({ duration, parts, goal }) {
  const board = { duration, time: 0, parts: structuredClone(parts), modes: {}, outputs: {}, log: [], goal: { pins: goal.pins, steps: goal.steps ?? null, fade: goal.fade ?? false, wanted: null } };
  if (goal.follow) {
    const memory = {};
    board.goal.wanted = [];
    for (let t = 0; t < duration; t += SAMPLE_MS) board.goal.wanted.push(goal.follow((pin) => inputAt(partOn(board, pin), t), memory));
  }
  return board;
}

/** What an input reads at a moment. A pressed button connects the pin to ground, so it reads LOW. */
export function inputAt(part, t) {
  if (part.kind === 'button') return part.pressed.some(([from, to]) => t >= from && t < to) ? LOW : HIGH;
  const { values } = part;
  const next = values.findIndex(([ms]) => ms > t);
  if (next < 0) return values.at(-1)[1];
  if (next === 0) return values[0][1];
  const [[t0, a], [t1, b]] = [values[next - 1], values[next]];
  return Math.round(a + ((b - a) * (t - t0)) / (t1 - t0));
}

/** Lets time go by. Returns false when the test is over. */
export function passTime(board, ms) {
  board.time = Math.min(board.time + ms, board.duration);
  return board.time < board.duration;
}

/** Sets an output. Returns true if it changed. */
export function setOutput(board, pin, value) {
  if ((board.outputs[pin] ?? 0) === value) return false;
  board.outputs[pin] = value;
  board.log.push({ t: board.time, pin, value });
  return true;
}

// --- Did it work? -----------------------------------------------------------------
const after = (ms) => {
  const s = Number((ms / 1000).toFixed(1));
  return s ? `After ${s} second${s === 1 ? '' : 's'}` : 'At the start';
};
const NAMES = { led: 'lamp', pump: 'pump' };
const nameOf = (board, pin) => `the ${NAMES[partOn(board, pin).kind]} on pin ${pin}`;
const sentence = (text) => text[0].toUpperCase() + text.slice(1);

/** The history of some pins as steps: [{ values, from, to }]. */
function history(board, pins) {
  const now = pins.map(() => 0);
  const steps = [{ values: [...now], from: 0, to: board.duration }];
  for (const { t, pin, value } of board.log) {
    const i = pins.indexOf(pin);
    if (i < 0) continue;
    now[i] = value;
    const last = steps.at(-1);
    last.to = t;
    if (last.from === last.to) steps.pop();
    if (steps.at(-1)?.values.join() === now.join()) steps.at(-1).to = board.duration;
    else steps.push({ values: [...now], from: t, to: board.duration });
  }
  return steps;
}

/** Explains what is missing, or returns null when the goal is reached. */
export function boardProblem(board) {
  const { goal } = board;
  if (goal.steps) return stepsProblem(board, history(board, goal.pins));
  if (goal.fade) return fadeProblem(board);
  return followProblem(board, history(board, goal.pins));
}

const isLit = (value) => value > 0;
/** Names the outputs that are on, for example "pin 4" or "pin 4 and 5". */
const litPins = (board, values) => {
  const lit = board.goal.pins.filter((pin, i) => isLit(values[i]));
  return lit.length ? `pin${lit.length > 1 ? 's' : ''} ${lit.join(' and ')}` : null;
};

/** Leaves out moments that are too short to see, like the one between two rounds of loop(). */
const visible = (steps) => steps.reduce((list, step) => {
  const last = list.at(-1);
  if (last && (step.to - step.from < TOLERANCE_MS || last.values.join() === step.values.join())) last.to = step.to;
  else list.push({ ...step });
  return list;
}, []);

function stepsProblem(board, past) {
  const { steps, pins } = board.goal;
  if (!board.log.length) return 'Nothing happened on the board. Set the pin to OUTPUT and write HIGH to it.';
  const single = pins.length === 1;
  const should = (values) => (single ? `the lamp should be ${isLit(values[0]) ? 'on' : 'off'}` : `${litPins(board, values) ?? 'nothing'} should be on`);
  const was = (values) => (single ? `it was ${isLit(values[0]) ? 'on' : 'off'}` : `${litPins(board, values) ?? 'nothing'} ${values.filter(isLit).length > 1 ? 'were' : 'was'}`);
  const rounds = visible(past);
  // The board may be dark for a moment before the first step.
  if (rounds.length > 1 && rounds[0].values.join() !== steps[0][0].join() && rounds[0].to <= REACTION_MS) rounds.shift();
  for (const [i, step] of rounds.entries()) {
    const [values, ms] = steps[i % steps.length];
    const lasted = Math.round(step.to - step.from);
    const isLast = i === rounds.length - 1; // cut off by the end of the test
    if (step.values.join() !== values.join()) return `${after(step.from)}, ${should(values)}, but ${was(step.values)}.`;
    if (lasted > ms + TOLERANCE_MS || (!isLast && lasted < ms - TOLERANCE_MS)) return `${sentence(single ? was(values) : `${was(values)} on`)} for ${lasted} ms. It should be ${ms} ms.`;
  }
  return null;
}

function followProblem(board, past) {
  const { pins, wanted } = board.goal;
  if (!board.log.length) return 'Nothing happened on the board. Every output needs a digitalWrite or analogWrite in loop().';
  for (const [k, now] of wanted.entries()) {
    const t = k * SAMPLE_MS;
    const steady = wanted.slice(Math.max(k - REACTION_MS / SAMPLE_MS, 0), k + 1);
    const actual = past.find(({ from, to }) => t >= from && t < to)?.values ?? past.at(-1).values;
    for (const [i, pin] of pins.entries()) {
      // Give the program a moment to react when the inputs have just changed.
      const options = steady.map((values) => values[i]);
      if (t < REACTION_MS || options.some((value) => Math.abs(value - options[0]) > 12)) continue;
      if (now[i] > 0 && now[i] < 255) {
        if (Math.abs(now[i] - actual[i]) > 16) return `${after(t)}, ${nameOf(board, pin)} should shine with about ${now[i]}, but it was ${actual[i]}.`;
      } else if (isLit(now[i]) !== isLit(actual[i])) {
        return `${after(t)}, ${nameOf(board, pin)} should be ${now[i] ? 'on' : 'off'}, but it was ${actual[i] ? 'on' : 'off'}.`;
      }
    }
  }
  return null;
}

function fadeProblem(board) {
  const [pin] = board.goal.pins;
  const values = board.log.filter((entry) => entry.pin === pin).map((entry) => entry.value);
  const name = sentence(nameOf(board, pin));
  if (!values.length) return `${name} never lit up.`;
  if (values.some((value, i) => Math.abs(value - (values[i - 1] ?? 0)) > 30)) return `${name} jumps. Take smaller steps, so the light changes softly.`;
  const top = values.findIndex((value) => value >= 240);
  if (top < 0) return `${name} never got really bright. 255 is full strength.`;
  if (!values.slice(top).some((value) => value <= 15)) return `${name} should fade down again, all the way.`;
  return null;
}

export function describeBoard(board) {
  return board.parts.map((part) => `Pin ${part.pin}: ${isInput(part) ? `${part.kind} reads ${inputAt(part, board.time)}` : `${NAMES[part.kind]} is ${board.outputs[part.pin] ? 'on' : 'off'}`}.`).join(' ');
}
