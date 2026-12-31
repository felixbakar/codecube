import { COLOR, shade, SURFACE } from '../materials.js';
import { numberBars } from './cube.js';

const GLOW = SURFACE.GLOW;
const PLASTIC = { color: [0.10, 0.11, 0.12], material: 0.4 };
const METAL = { color: [0.78, 0.80, 0.83], material: 0.75 };
const GOLD = { color: [0.90, 0.72, 0.30], material: 0.8 };
export const LEVELS = 8; // steps of brightness that are drawn

const LED = {
  red: { off: [0.42, 0.10, 0.09], on: [1, 0.24, 0.16] },
  yellow: { off: [0.46, 0.36, 0.10], on: [1, 0.86, 0.30] },
  green: { off: [0.10, 0.34, 0.15], on: [0.32, 1, 0.42] },
  blue: { off: [0.10, 0.18, 0.42], on: [0.36, 0.62, 1] },
};
const mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** A number lying on the mat, readable from the front. */
function addNumber(shape, value, x, z, size, color) {
  for (const bar of numberBars(value)) {
    const [u, v, w, h] = [-bar.z * size, -(bar.y - 0.36) * size, bar.width * size, bar.height * size];
    shape.box([x + u, 0.034, z + v], [w, 0.004, h], { color, material: GLOW });
  }
}
/** The small sign in front of a part that says which pin it is on. */
function addPinSign(shape, pin) {
  shape.box([0, 0.015, 0.4], [0.34, 0.03, 0.2], { color: COLOR.paper, material: 0.2, radius: 0.01 });
  addNumber(shape, pin, 0, 0.4, 0.8, [0.08, 0.10, 0.12]);
}

/** A big lamp in `level` steps of brightness, from 0 to LEVELS. */
export const led = (color, level, pin) => (shape) => {
  const { off, on } = LED[color];
  const light = level / LEVELS;
  const look = level ? { color: mixed(off, on, 0.35 + 0.65 * light), material: GLOW } : { color: off, material: 0.85 };
  for (const x of [-0.09, 0.09]) shape.box([x, 0.09, 0], [0.03, 0.18, 0.03], METAL);
  // When it is lit there are no shadows on it, so darker and brighter parts give it its shape.
  const tone = (amount) => (level ? { ...look, color: shade(look.color, amount) } : look);
  shape.cylinder([0, 0.2, 0], 1, 0.25, 0.06, { ...tone(0.62), sides: 28 });
  shape.cylinder([0, 0.34, 0], 1, 0.21, 0.26, { ...tone(0.82), sides: 28 });
  shape.blob([0, 0.47, 0], [0.42, 0.36, 0.42], look);
  if (level) {
    // Light on the mat, stronger near the lamp.
    for (let i = 0; i < 3; i++) shape.ring([0, 0.006 + i * 0.001, 0], i ? 0.26 + i * 0.05 : 0, 0.31 + i * 0.05, { color: mixed([0.16, 0.34, 0.28], on, light * (0.75 - i * 0.22)), material: GLOW });
    shape.blob([0, 0.5, 0.06], [0.24, 0.27, 0.32], { color: mixed(look.color, [1, 1, 0.94], 0.35 + 0.4 * light), material: GLOW });
  }
  addPinSign(shape, pin);
};

export const button = (pressed, pin) => (shape) => {
  shape.box([0, 0.08, 0], [0.52, 0.14, 0.52], { ...PLASTIC, radius: 0.02 });
  shape.box([0, 0.155, 0], [0.46, 0.02, 0.46], METAL);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    shape.cylinder([x * 0.18, 0.17, z * 0.18], 1, 0.025, 0.02, { ...PLASTIC, sides: 10 });
    shape.box([x * 0.29, 0.03, z * 0.14], [0.1, 0.02, 0.05], METAL);
  }
  shape.cylinder([0, pressed ? 0.18 : 0.23, 0], 1, 0.14, 0.14, { color: pressed ? [1, 0.52, 0.16] : [0.88, 0.30, 0.12], material: pressed ? GLOW : 0.5, sides: 28 });
  addPinSign(shape, pin);
};

/** Light sensor under a small sun that gets brighter and darker with the value. */
export const lightSensor = (level, pin) => (shape) => {
  const t = level / LEVELS;
  shape.box([0, 0.03, 0], [0.5, 0.05, 0.4], { color: [0.10, 0.24, 0.48], material: 0.45, radius: 0.012 });
  shape.cylinder([0, 0.09, 0], 1, 0.13, 0.08, { color: [0.86, 0.62, 0.36], material: 0.5, sides: 26 });
  for (let i = -2; i <= 2; i++) shape.box([i * 0.04, 0.132, 0], [0.014, 0.006, 0.18 - Math.abs(i) * 0.03], { color: [0.40, 0.14, 0.10], material: 0.4 });
  const sun = { color: mixed([0.17, 0.20, 0.36], [1, 0.90, 0.42], t), material: GLOW };
  shape.blob([0, 0.62, -0.12], 0.26, sun);
  if (level > 2) for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const reach = 0.18 + 0.05 * t;
    shape.box([Math.cos(a) * reach, 0.62 + Math.sin(a) * reach, -0.12], [0.035, 0.035, 0.03], sun);
  }
  addPinSign(shape, pin);
};

/** Moisture sensor in a pot. The plant itself comes from nature.js. */
export const soilSensor = (pin) => (shape) => {
  shape.cylinder([0, 0.15, 0], 1, 0.2, 0.28, { color: COLOR.clay, material: 0.18, sides: 26 });
  shape.cylinder([0, 0.29, 0], 1, 0.235, 0.05, { color: shade(COLOR.clay, 1.1), material: 0.2, sides: 26 });
  shape.cylinder([0, 0.312, 0], 1, 0.19, 0.02, { color: COLOR.soil, material: 0.1 });
  shape.box([0.12, 0.42, 0.08], [0.09, 0.26, 0.02], { color: [0.10, 0.44, 0.24], material: 0.4 });
  shape.box([0.12, 0.52, 0.092], [0.06, 0.04, 0.01], PLASTIC);
  addPinSign(shape, pin);
};
export const SOIL_TOP = 0.32;

export const knob = (pin) => (shape) => {
  shape.box([0, 0.07, 0], [0.5, 0.12, 0.44], { color: [0.10, 0.36, 0.60], material: 0.45, radius: 0.02 });
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (0.75 + (i / 10) * 1.5);
    shape.box([Math.cos(a) * 0.2, 0.135, Math.sin(a) * 0.2], [0.018, 0.01, 0.018], { color: COLOR.white, material: 0.3 });
  }
  addPinSign(shape, pin);
};
/** The part that turns. It points at +x. */
export function knobTop(shape) {
  shape.cylinder([0, 0.2, 0], 1, 0.15, 0.16, { ...PLASTIC, sides: 26 });
  shape.cylinder([0, 0.285, 0], 1, 0.12, 0.02, { color: [0.20, 0.21, 0.23], material: 0.5, sides: 26 });
  shape.box([0.07, 0.298, 0], [0.12, 0.012, 0.028], { color: [1, 0.75, 0.2], material: GLOW });
}
export const knobAngle = (value) => (value / 4095) * 270 + 135; // degrees

export const pump = (running, pin) => (shape) => {
  shape.cylinder([0, 0.16, 0], 0, 0.15, 0.4, { color: [0.12, 0.42, 0.72], material: 0.55, sides: 26 });
  shape.cylinder([-0.23, 0.16, 0], 0, 0.11, 0.1, { ...METAL, sides: 22 });
  shape.box([0, 0.03, 0], [0.5, 0.05, 0.3], PLASTIC);
  shape.cylinder([0.1, 0.36, 0], 1, 0.035, 0.14, { ...PLASTIC, sides: 12 });
  shape.box([0, 0.24, 0.13], [0.1, 0.05, 0.05], { color: running ? [0.3, 1, 0.45] : [0.12, 0.26, 0.16], material: running ? GLOW : 0.4 });
  if (running) for (const [x, y, s] of [[0.1, 0.52, 0.1], [0.02, 0.6, 0.075], [0.19, 0.62, 0.07], [0.1, 0.7, 0.06]]) shape.blob([x, y, 0], s, { color: [0.42, 0.74, 1], material: GLOW });
  addPinSign(shape, pin);
};

/** The microcontroller board. Takes up the back row, with its USB port to the left. */
const BOARD = { x: 2.5, z: -0.12, w: 3.4, d: 1.0 };
export function board(shape) {
  const { x, z, w, d } = BOARD;
  shape.box([x, 0.07, z], [w, 0.06, d], { color: [0.05, 0.09, 0.13], material: 0.5, radius: 0.02 });
  for (const s of [-1, 1]) {
    shape.box([x - 0.1, 0.115, z + s * (d / 2 - 0.08)], [w - 0.5, 0.04, 0.1], PLASTIC);
    for (let i = 0; i < 19; i++) shape.box([x - 0.1 - (w - 0.62) / 2 + (i * (w - 0.62)) / 18, 0.15, z + s * (d / 2 - 0.08)], [0.05, 0.05, 0.05], GOLD);
  }
  // The radio module with its metal lid and the antenna drawn on the board.
  shape.box([x + 0.95, 0.12, z], [1.05, 0.05, 0.62], { color: [0.03, 0.05, 0.07], material: 0.4 });
  shape.box([x + 0.78, 0.17, z], [0.66, 0.08, 0.54], { ...METAL, radius: 0.015 });
  for (let i = 0; i < 6; i++) shape.box([x + 1.2 + i * 0.05, 0.149, z + (i % 2 ? 0.02 : -0.02)], [0.02, 0.008, 0.42], GOLD);
  // USB port, two buttons, a chip and the power light.
  shape.box([x - w / 2 + 0.1, 0.16, z], [0.34, 0.12, 0.3], { ...METAL, radius: 0.04 });
  shape.box([x - w / 2 - 0.08, 0.16, z], [0.02, 0.06, 0.2], PLASTIC);
  for (const s of [-1, 1]) {
    shape.box([x - 1.12, 0.125, z + s * 0.2], [0.16, 0.06, 0.12], METAL);
    shape.cylinder([x - 1.12, 0.165, z + s * 0.2], 1, 0.035, 0.03, { ...PLASTIC, sides: 14 });
  }
  shape.box([x - 0.55, 0.125, z], [0.3, 0.05, 0.3], { ...PLASTIC, radius: 0.01 });
  shape.box([x - 0.85, 0.12, z + 0.22], [0.06, 0.04, 0.05], { color: [0.3, 1, 0.45], material: GLOW });
  for (let i = 0; i < 5; i++) shape.box([x - 0.2 + (i % 3) * 0.12, 0.115, z - 0.18 + (i % 2) * 0.32], [0.06, 0.03, 0.035], { color: i % 2 ? COLOR.cardboard : [0.2, 0.2, 0.22], material: 0.4 });
}

const WIRES = [[0.92, 0.30, 0.16], [0.98, 0.76, 0.16], [0.24, 0.66, 0.34], [0.22, 0.50, 0.92], [0.86, 0.86, 0.84]];
/** A wire from the board to a part: along the mat, with a corner on the way. */
export function wire(shape, part, index) {
  const [px, pz] = part.at;
  const from = Math.max(BOARD.x - 1.35, Math.min(BOARD.x + 1.35, px + (index % 2 ? 0.16 : -0.16)));
  const front = BOARD.z + BOARD.d / 2 - 0.08;
  const look = { color: WIRES[index % WIRES.length], material: 0.4, radius: 0.016, round: true };
  const lane = px + (from - px > 0 ? 0.42 : -0.42);
  const y = 0.022;
  shape.box([from, 0.12, front + 0.06], [0.036, 0.2, 0.036], look);
  const turn = front + 0.14 + index * 0.05;
  shape.box([from, y, (front + 0.06 + turn) / 2], [0.036, 0.036, turn - front - 0.06 + 0.036], look);
  shape.box([(from + lane) / 2, y, turn], [Math.abs(lane - from) + 0.036, 0.036, 0.036], look);
  shape.box([lane, y, (turn + pz) / 2], [0.036, 0.036, Math.abs(pz - turn) + 0.036], look);
  shape.box([(lane + px) / 2, y, pz], [Math.abs(lane - px), 0.036, 0.036], look);
}
