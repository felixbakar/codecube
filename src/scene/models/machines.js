import { COLOR, PAINT, shade, SURFACE } from '../materials.js';
import { numberBars } from './cube.js';

const GLOW = { material: SURFACE.GLOW };
const LASER = [1, 0.16, 0.10];
const LAMP = { red: [1, 0.20, 0.14], green: [0.25, 1, 0.45], amber: [1, 0.72, 0.18] };

// --- Vault --------------------------------------------------------------------------
export const DOOR_HEIGHT = 0.92;

/** A steel block that sinks into the floor. Looks the same from every side. */
export function door(shape) {
  const steel = { color: [0.56, 0.60, 0.66], material: 0.72, radius: 0.03 };
  shape.box([0, DOOR_HEIGHT / 2, 0], [0.9, DOOR_HEIGHT, 0.9], steel);
  shape.box([0, DOOR_HEIGHT + 0.006, 0], [0.74, 0.012, 0.74], { color: [0.38, 0.42, 0.48], material: 0.6 });
  for (let i = -2; i <= 2; i++) shape.box([i * 0.15, DOOR_HEIGHT + 0.014, 0], [0.07, 0.008, 0.74], { color: COLOR.yellow, material: 0.4 });
  for (const side of [-1, 1]) {
    for (const [axis, other] of [[0, 2], [2, 0]]) {
      const at = [0, 0.52, 0];
      at[axis] = side * 0.455;
      shape.cylinder(at, axis, 0.24, 0.03, { color: [0.40, 0.44, 0.50], material: 0.7, sides: 28 });
      const spoke = [0, 0, 0];
      spoke[axis] = 0.03; spoke[1] = 0.36; spoke[other] = 0.045;
      const knob = [...at];
      knob[axis] += side * 0.02;
      shape.box(knob, spoke, { color: [0.80, 0.68, 0.36], material: 0.8 });
      [spoke[1], spoke[other]] = [spoke[other], spoke[1]];
      shape.box(knob, spoke, { color: [0.80, 0.68, 0.36], material: 0.8 });
    }
  }
}

/** Light strip around the top of a door. Red while it is closed. */
export const doorLight = (name) => (shape) => {
  for (const s of [-1, 1]) {
    shape.box([s * 0.45, 0, 0], [0.03, 0.035, 0.93], { color: LAMP[name], ...GLOW });
    shape.box([0, 0, s * 0.45], [0.93, 0.035, 0.03], { color: LAMP[name], ...GLOW });
  }
};

export const plate = (pressed) => (shape) => {
  shape.box([0, 0.006, 0], [0.86, 0.012, 0.86], { color: COLOR.dark, material: 0.4 });
  shape.box([0, pressed ? 0.012 : 0.03, 0], [0.7, 0.04, 0.7], { color: [0.62, 0.65, 0.68], material: 0.6, radius: 0.012 });
  shape.ring([0, pressed ? 0.036 : 0.054, 0], 0.2, 0.26, { color: LAMP[pressed ? 'green' : 'amber'], ...GLOW });
};

/** A screen on a stand that leans back, with a number from 0 to 99 that is easy to read from the front. */
export const screen = (value) => (shape) => {
  const lean = 0.55;
  const along = (u, v, w) => [u, 0.62 + v * Math.cos(lean) + w * Math.sin(lean), -v * Math.sin(lean) + w * Math.cos(lean)];
  const panel = (u, v, w, h, d, look) => {
    const c = (a, b) => along(u + a * w, v + b * h, d);
    shape.quad(c(-0.5, -0.5), c(0.5, -0.5), c(0.5, 0.5), c(-0.5, 0.5), look);
  };
  shape.box([0, 0.02, 0], [0.5, 0.04, 0.42], { color: COLOR.dark, material: 0.5, radius: 0.01 });
  shape.box([0, 0.3, -0.05], [0.12, 0.56, 0.1], { color: [0.36, 0.40, 0.46], material: 0.6, radius: 0.02 });
  const steel = { color: [0.52, 0.57, 0.64], material: 0.65 };
  const [w, h] = [0.45, 0.33];
  const edge = (a, b) => shape.quad(along(...a, 0), along(...b, 0), along(...b, 0.07), along(...a, 0.07), steel);
  edge([-w, h], [w, h]); edge([w, h], [w, -h]); edge([w, -h], [-w, -h]); edge([-w, -h], [-w, h]);
  shape.quad(along(-w, h, 0), along(w, h, 0), along(w, -h, 0), along(-w, -h, 0), steel);
  panel(0, 0, w * 2, h * 2, 0.07, steel);
  panel(0, 0, 0.8, 0.56, 0.074, { color: COLOR.screen, material: 0.6 });
  for (const bar of numberBars(value)) panel(-bar.z * 2.7, (bar.y - 0.36) * 2.7, bar.width * 2.7, bar.height * 2.7, 0.078, { color: LAMP.amber, ...GLOW });
};

/** Four posts around a cell. The beams are their own mesh, so they can go on and off. */
export function laserPosts(shape) {
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      shape.box([x * 0.43, 0.38, z * 0.43], [0.09, 0.76, 0.09], { color: [0.22, 0.24, 0.28], material: 0.6, radius: 0.015 });
      shape.box([x * 0.43, 0.78, z * 0.43], [0.06, 0.04, 0.06], { color: LASER, ...GLOW });
    }
  }
}
export function laserBeams(shape) {
  for (const y of [0.16, 0.36, 0.56]) {
    for (const s of [-1, 1]) {
      shape.box([s * 0.43, y, 0], [0.022, 0.022, 0.8], { color: LASER, ...GLOW });
      shape.box([0, y, s * 0.43], [0.8, 0.022, 0.022], { color: LASER, ...GLOW });
    }
  }
  shape.box([0, 0.012, 0], [0.8, 0.004, 0.8], { color: shade(LASER, 0.4), ...GLOW });
}

/** Three gold bars on a small pallet. What a parcel looks like in the vault. */
export function goldStack(shape) {
  const bar = (x, y, z) => {
    shape.box([x, y, z], [0.115, 0.07, 0.29], { color: [0.95, 0.70, 0.16], material: 0.92, radius: 0.016 });
    shape.box([x, y + 0.036, z], [0.05, 0.004, 0.16], { color: [0.80, 0.56, 0.10], material: 0.8 });
  };
  shape.box([0, -0.098, 0], [0.28, 0.024, 0.31], { color: COLOR.darkWood, material: 0.2 });
  bar(-0.068, -0.05, 0); bar(0.068, -0.05, 0); bar(0, 0.022, 0);
}

// --- Factory ------------------------------------------------------------------------
export const SLAT_STEP = 0.2;

/** The frame of a conveyor belt that moves in the direction of +x. */
export function beltBase(shape) {
  shape.box([0, 0.03, 0], [1, 0.05, 0.72], { color: [0.10, 0.11, 0.12], material: 0.35 });
  for (const s of [-1, 1]) shape.box([0, 0.05, s * 0.4], [1, 0.1, 0.07], { color: COLOR.yellow, material: 0.45, radius: 0.012 });
  for (const s of [-1, 1]) for (const x of [-0.3, 0.3]) shape.cylinder([x, 0.05, s * 0.438], 2, 0.025, 0.01, { color: COLOR.dark, material: 0.5, sides: 10 });
}
/** The moving part of one belt cell. Every other slat has an arrow, so the direction shows when it stands still. */
export function slats(shape) {
  for (let i = 0; i < 5; i++) {
    const x = -0.5 + i * SLAT_STEP;
    shape.box([x + 0.015, 0.058, 0], [0.03, 0.01, 0.7], { color: [0.34, 0.36, 0.39], material: 0.4 });
    shape.triangle([x + 0.15, 0.062, 0], [x + 0.06, 0.062, -0.09], [x + 0.06, 0.062, 0.09], { color: [0.93, 0.72, 0.20], material: 0.3 });
  }
}

/** Open bin. The rim has the colors it takes, or steel when it takes everything. */
export const bin = (colors) => (shape) => {
  const paint = colors ? colors.map((color) => PAINT[color]) : [COLOR.steel];
  const wall = (color, at, size) => shape.box(at, size, { color, material: 0.45, radius: 0.015 });
  shape.box([0, 0.03, 0], [0.8, 0.06, 0.8], { color: COLOR.dark, material: 0.3 });
  paint.forEach((color, i) => {
    const width = 0.88 / paint.length;
    const x = -0.44 + width * (i + 0.5);
    for (const z of [-0.41, 0.41]) wall(color, [x, 0.27, z], [width, 0.54, 0.06]);
  });
  wall(paint[0], [-0.41, 0.27, 0], [0.06, 0.54, 0.82]);
  wall(paint.at(-1), [0.41, 0.27, 0], [0.06, 0.54, 0.82]);
  shape.box([0, 0.3, 0.445], [0.34, 0.22, 0.012], { color: COLOR.paper, material: 0.2 });
};

/** Where parcels come out of the wall, at the back end of the arrival belt. */
export function feedHatch(shape, x) {
  const z = -1.32;
  shape.box([x, 0.42, z], [1.02, 0.84, 0.3], { color: COLOR.teal, material: 0.5, radius: 0.04 });
  shape.box([x, 0.3, z + 0.14], [0.7, 0.48, 0.04], { color: [0.03, 0.03, 0.04], material: 0.2 });
  for (let i = -2; i <= 2; i++) shape.box([x + i * 0.135, 0.36, z + 0.17], [0.12, 0.34, 0.012], { color: [0.16, 0.17, 0.19], material: 0.3 });
  shape.box([x, 0.92, z], [0.14, 0.14, 0.14], { color: LAMP.amber, ...GLOW });
}
