import { COLOR, SURFACE } from '../materials.js';
import { addLogo } from './logo.js';

/**
 * The parts of the main character. Front is +x, up is +y.
 * The base keeps the driving direction while the body can look around.
 * Joint positions live here too, so models and animations agree.
 */
export const JOINT = {
  bodyX: -0.14,                 // the body's turning point on the base
  shoulder: [0.05, 0.30, 0.235],
  armLength: 0.37,
  screenX: 0.212,
  eyes: { y: 0.385, z: 0.07 },
  mouthY: 0.285,
  beacon: [-0.17, 0.62, 0],
  wheel: { x: 0.115, y: 0.08, z: 0.19 },
  roof: 0.65,                   // center height of the first parcel on top
  rotor: { x: 0.27, y: 0.56, z: 0.29 },
};

export function base(shape) {
  shape.box([-0.14, 0.105, 0], [0.34, 0.07, 0.34], { color: COLOR.dark, material: 0.4, radius: 0.02 });
  shape.cylinder([-0.14, 0.145, 0], 1, 0.12, 0.03, { color: COLOR.rubber, material: 0.4 });
  shape.box([0.045, 0.10, 0], [0.03, 0.05, 0.36], { color: COLOR.rubber, material: 0.2, radius: 0.012 });
  for (const s of [-0.205, 0.205]) {
    shape.box([0.16, 0.05, s], [0.36, 0.035, 0.045], { color: COLOR.dark, material: 0.5, radius: 0.012 });
    shape.box([0.33, 0.05, s], [0.05, 0.05, 0.052], { color: COLOR.yellow, material: 0.5, radius: 0.014 });
  }
}

export function body(shape) {
  const trim = { color: COLOR.dark, material: 0.4, radius: 0.01 };
  shape.box([0, 0.35, 0], [0.40, 0.38, 0.40], { color: COLOR.shell, material: 0.8, radius: 0.055, round: true });
  shape.box([0, 0.35, 0], [0.408, 0.022, 0.36], trim);
  shape.box([0, 0.35, 0], [0.36, 0.022, 0.408], trim);
  // Face: teal frame around a black screen. Eyes and mouth are separate meshes.
  shape.box([0.192, 0.36, 0], [0.03, 0.26, 0.32], { color: COLOR.teal, material: 0.7, radius: 0.014 });
  shape.box([0.196, 0.36, 0], [0.036, 0.23, 0.29], { color: COLOR.screen, material: 0.97, radius: 0.016 });
  // Back: logo plate and tail lights.
  shape.box([-0.199, 0.36, 0], [0.014, 0.24, 0.30], { color: [0.97, 0.98, 0.98], material: 0.6, radius: 0.006 });
  addLogo(shape, [-0.206, 0.36, 0], 0.17, { sideways: true });
  for (const z of [-0.12, 0.12]) shape.box([-0.196, 0.20, z], [0.012, 0.03, 0.07], { color: [1, 0.1, 0.05], material: SURFACE.GLOW, radius: 0.005 });
  // Roof plate, side vents and shoulder joints.
  shape.box([0, 0.542, 0], [0.30, 0.012, 0.34], { color: COLOR.dark, material: 0.35, radius: 0.005 });
  for (const s of [-1, 1]) {
    shape.box([-0.09, 0.36, s * 0.199], [0.12, 0.22, 0.014], { color: COLOR.teal, material: 0.7, radius: 0.006 });
    for (let i = 0; i < 4; i++) shape.box([-0.09, 0.29 + i * 0.045, s * 0.206], [0.08, 0.012, 0.006], { color: COLOR.dark });
    shape.cylinder([0.05, 0.30, s * 0.205], 2, 0.062, 0.03, { color: COLOR.dark, material: 0.5 });
  }
  shape.cylinder([-0.17, 0.57, 0], 1, 0.007, 0.07, { color: COLOR.dark, material: 0.5 });
}

/** Hangs straight down from the shoulder. Stretches like a telescope when it reaches up. */
export function arm(shape) {
  shape.box([0, 0, 0], [0.08, 0.08, 0.06], { color: COLOR.teal, material: 0.7, radius: 0.03, round: true });
  shape.box([0, -0.12, 0], [0.05, 0.2, 0.042], { color: COLOR.shell, material: 0.75, radius: 0.02, round: true });
  shape.box([0, -0.26, 0], [0.036, 0.2, 0.03], { color: [0.6, 0.62, 0.66], material: 0.8, radius: 0.014, round: true });
  shape.box([0, -0.36, -0.03], [0.05, 0.05, 0.09], { color: COLOR.dark, material: 0.5, radius: 0.012 });
  shape.box([0, -0.37, -0.075], [0.13, 0.11, 0.018], { color: COLOR.rubber, material: 0.2, radius: 0.008 });
}

export function wheel(shape) {
  shape.cylinder([0, 0, 0], 2, 0.08, 0.05, { color: COLOR.rubber, material: 0.25 });
  for (const s of [-1, 1]) {
    shape.cylinder([0, 0, s * 0.024], 2, 0.048, 0.008, { color: [0.75, 0.77, 0.8], material: 0.7 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      shape.box([Math.cos(a) * 0.03, Math.sin(a) * 0.03, s * 0.028], [0.014, 0.014, 0.004], { color: COLOR.dark, material: 0.4 });
    }
  }
}

/** Folding arm with a motor, for flying. The propeller is its own mesh. */
export function rotorArm(shape) {
  shape.box([-0.07, -0.02, -0.07], [0.2, 0.025, 0.035], { color: COLOR.dark, material: 0.5, radius: 0.008 });
  shape.cylinder([0, 0, 0], 1, 0.032, 0.06, { color: COLOR.teal, material: 0.6, sides: 12 });
}
export function propeller(shape) {
  shape.box([0, 0.036, 0], [0.34, 0.008, 0.035], { color: COLOR.dark, material: 0.5 });
  shape.box([0, 0.036, 0], [0.035, 0.008, 0.34], { color: COLOR.dark, material: 0.5 });
  shape.cylinder([0, 0.042, 0], 1, 0.02, 0.02, { color: COLOR.yellow, material: 0.5, sides: 10 });
}

/** One lit bar on the screen. Eyes, mouth and digits are all scaled copies of it. */
export function pixel(shape) {
  shape.box([0, 0, 0], [0.012, 0.1, 0.1], { color: COLOR.shell, material: SURFACE.SCREEN_LIGHT, radius: 0.005 });
}

export function beacon(shape) {
  shape.box([0, 0, 0], [0.05, 0.045, 0.05], { color: COLOR.shell, material: SURFACE.BEACON, radius: 0.022, round: true });
}

/** Seven-segment digits: [y, z, height, width] of each bar, for a digit 0.17 tall. */
const SEGMENTS = {
  a: [0.075, 0, 0.018, 0.07], g: [0, 0, 0.018, 0.07], d: [-0.075, 0, 0.018, 0.07],
  f: [0.038, 0.04, 0.06, 0.018], b: [0.038, -0.04, 0.06, 0.018],
  e: [-0.038, 0.04, 0.06, 0.018], c: [-0.038, -0.04, 0.06, 0.018],
};
const DIGITS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };

/** Where to draw the bars for a number on the screen. */
export function numberBars(value) {
  const text = String(clampNumber(value));
  const bars = [];
  [...text].forEach((character, index) => {
    // +z is the cube's right, which is to the left for someone looking at its face.
    const center = ((text.length - 1) / 2 - index) * 0.115;
    for (const name of DIGITS[character]) {
      const [y, z, height, width] = SEGMENTS[name];
      bars.push({ y: 0.36 + y, z: center + z, height, width });
    }
  });
  return bars;
}
const clampNumber = (value) => Math.max(-9, Math.min(99, value));
