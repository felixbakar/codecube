import { COLOR, PAINT, shade, SURFACE } from '../materials.js';

/** Height of one block. One step up() is just as much. */
export const BLOCK = 0.42;

/** Brick block with a concrete rim, for the building site. Its bottom is at y = 0. */
export function brickBlock(shape) {
  shape.box([0, BLOCK / 2 - 0.02, 0], [0.9, BLOCK - 0.04, 0.9], { color: COLOR.brick, material: SURFACE.BRICK });
  shape.box([0, BLOCK - 0.02, 0], [0.92, 0.04, 0.92], { color: COLOR.stone, material: 0.2, radius: 0.008 });
}

/** One floor of a town house, with windows on every side. */
export function houseFloor(shape) {
  shape.box([0, BLOCK / 2, 0], [0.88, BLOCK, 0.88], { color: COLOR.plaster, material: 0.16, radius: 0.01 });
  shape.box([0, 0.02, 0], [0.91, 0.04, 0.91], { color: shade(COLOR.plaster, 0.82), material: 0.16 });
  for (const s of [-1, 1]) {
    for (const u of [-0.24, 0.24]) {
      shape.box([u, 0.23, s * 0.44], [0.22, 0.24, 0.02], { color: COLOR.white, material: 0.3 });
      shape.box([u, 0.23, s * 0.446], [0.17, 0.19, 0.02], { color: COLOR.glass, material: 0.95 });
      shape.box([s * 0.44, 0.23, u], [0.02, 0.24, 0.22], { color: COLOR.white, material: 0.3 });
      shape.box([s * 0.446, 0.23, u], [0.02, 0.19, 0.17], { color: COLOR.glass, material: 0.95 });
    }
  }
}

/** Flat roof. A painted one has a round hatch for parcels. */
export const roof = (color) => (shape) => {
  const paint = color === null ? shade(COLOR.stone, 0.72) : PAINT[color];
  shape.box([0, 0.02, 0], [0.96, 0.05, 0.96], { color: paint, material: 0.35, radius: 0.012 });
  if (color === null) return;
  shape.cylinder([0, 0.055, 0], 1, 0.3, 0.03, { color: shade(paint, 1.35), material: 0.5 });
  shape.cylinder([0, 0.06, 0], 1, 0.24, 0.03, { color: COLOR.dark, material: 0.3 });
};

/** Inside of a dug cell, one layer deep. The floor shader leaves the opening. */
export function pit(shape) {
  const look = { color: COLOR.dirt, material: 0.08 };
  const deep = shade(COLOR.dirt, 0.7);
  shape.box([0, -BLOCK - 0.03, 0], [0.96, 0.06, 0.96], { ...look, color: deep });
  for (const s of [-1, 1]) {
    shape.box([s * 0.48, -BLOCK / 2, 0], [0.06, BLOCK, 0.96], look);
    shape.box([0, -BLOCK / 2, s * 0.48], [0.96, BLOCK, 0.06], look);
  }
}

/** Loose lump of earth, for digging. */
export function clod(shape) {
  shape.blob([0, 0, 0], 0.2, { color: COLOR.dirt });
  shape.blob([0.08, 0.05, 0.03], 0.13, { color: shade(COLOR.dirt, 0.8) });
}

export function drop(shape) { shape.blob([0, 0, 0], 0.06, { color: [0.35, 0.65, 0.95], material: 0.95 }); }

// --- Blueprint: a glowing frame that shows how high a cell should be --------------------
const paintOf = (done) => ({ color: done ? COLOR.done : COLOR.blueprint, material: SURFACE.GLOW });

/** Square outline, one cell wide. */
export const frame = (done) => (shape) => {
  for (const s of [-1, 1]) {
    shape.box([0, 0, s * 0.46], [0.95, 0.022, 0.03], paintOf(done));
    shape.box([s * 0.46, 0, 0], [0.03, 0.022, 0.95], paintOf(done));
  }
};
/** Four corner posts, one unit tall. */
export const posts = (done) => (shape) => {
  for (const a of [-1, 1]) for (const b of [-1, 1]) shape.box([a * 0.46, 0.5, b * 0.46], [0.022, 1, 0.022], paintOf(done));
};
/** Cross on the ground: dig here. */
export const cross = (done) => (shape) => {
  const w = 0.02;
  for (const s of [-1, 1]) shape.quad([-0.4, 0, -0.4 * s - w], [-0.4, 0, -0.4 * s + w], [0.4, 0, 0.4 * s + w], [0.4, 0, 0.4 * s - w], paintOf(done));
};
