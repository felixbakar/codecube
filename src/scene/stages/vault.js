import { COLOR, shade, SURFACE } from '../materials.js';
import { brickBlock } from '../models/blocks.js';
import { addLogo } from '../models/logo.js';
import { goldStack } from '../models/machines.js';
import { FLOOR } from './floors.js';

const STEEL = [0.46, 0.51, 0.58];
const BRASS = { color: [0.80, 0.62, 0.28], material: 0.8 };

/** Wall of small safe-deposit boxes. */
function addDeposits(shape, x, y, z, columns, rows, size = 0.24) {
  shape.box([x, y, z], [columns * size + 0.08, rows * size + 0.08, 0.12], { color: shade(STEEL, 0.55), material: 0.5, radius: 0.01 });
  for (let i = 0; i < columns; i++) {
    for (let k = 0; k < rows; k++) {
      const u = x + (i - (columns - 1) / 2) * size;
      const v = y + (k - (rows - 1) / 2) * size;
      shape.box([u, v, z + 0.065], [size - 0.025, size - 0.025, 0.02], { color: shade(STEEL, 1.05 + ((i * 7 + k * 3) % 4) * 0.05), material: 0.65, radius: 0.008 });
      shape.box([u + size * 0.24, v, z + 0.082], [0.02, 0.05, 0.02], BRASS);
    }
  }
}

function addRoundDoor(shape, x, y, z) {
  shape.cylinder([x, y, z], 2, 1.08, 0.14, { color: shade(STEEL, 0.6), material: 0.6, sides: 40 });
  shape.cylinder([x, y, z + 0.1], 2, 0.94, 0.14, { color: shade(STEEL, 1.25), material: 0.78, sides: 40 });
  shape.cylinder([x, y, z + 0.18], 2, 0.6, 0.06, { color: shade(STEEL, 0.95), material: 0.75, sides: 36 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    shape.cylinder([x + Math.cos(a) * 0.78, y + Math.sin(a) * 0.78, z + 0.18], 2, 0.055, 0.05, { ...BRASS, sides: 12 });
  }
  // The wheel: three bars with knobs, and a hub.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI + 0.3;
    const at = (length, side) => [x + Math.cos(a) * length - Math.sin(a) * side, y + Math.sin(a) * length + Math.cos(a) * side, z + 0.27];
    shape.quad(at(-0.46, -0.035), at(0.46, -0.035), at(0.46, 0.035), at(-0.46, 0.035), BRASS);
    for (const end of [-0.46, 0.46]) shape.blob(at(end, 0), 0.13, BRASS);
  }
  shape.cylinder([x, y, z + 0.28], 2, 0.13, 0.12, { color: COLOR.dark, material: 0.7, sides: 20 });
}

function addGoldPile(shape, x, z) {
  shape.box([x, 0.05, z], [0.8, 0.1, 0.62], { color: COLOR.darkWood, material: 0.15 });
  for (let level = 0; level < 3; level++) {
    for (let i = 0; i < 5 - level; i++) {
      for (const d of [-0.15, 0.15]) shape.box([x + (i - (4 - level) / 2) * 0.145, 0.14 + level * 0.085, z + d], [0.13, 0.08, 0.27], { color: [0.95, 0.70, 0.16], material: 0.92, radius: 0.018 });
    }
  }
}

function surroundings(shape) {
  shape.box([2.5, 2.4, -1.6], [16, 5, 0.1], { color: [0.40, 0.45, 0.52], material: SURFACE.WALL_PANEL });
  shape.box([2.5, 0.08, -1.52], [16, 0.16, 0.06], { color: COLOR.dark, material: 0.4 });
  addRoundDoor(shape, 2.5, 0.98, -1.52);
  addDeposits(shape, 0.1, 0.78, -1.5, 7, 5);
  addDeposits(shape, 4.9, 0.78, -1.5, 7, 5);
  addLogo(shape, [-1.35, 0.95, -1.52], 0.4);
  addLogo(shape, [6.35, 0.95, -1.52], 0.4);
  addGoldPile(shape, -1.15, 0.5);
  addGoldPile(shape, 6.15, 0.2);
  addGoldPile(shape, 6.2, 1.6);
  for (const x of [-0.75, 5.75]) {
    for (const z of [-0.75, 3.75]) {
      shape.box([x, 0.3, z], [0.14, 0.6, 0.14], { ...BRASS, radius: 0.02 });
      shape.blob([x, 0.64, z], 0.16, BRASS);
    }
  }
  // Red rope between the brass posts.
  for (const x of [-0.75, 5.75]) for (let i = 0; i < 15; i++) {
    const t = (i + 0.5) / 15;
    shape.box([x, 0.5 - Math.sin(t * Math.PI) * 0.2, -0.75 + t * 4.5], [0.04, 0.04, 0.31], { color: [0.62, 0.08, 0.10], material: 0.3, radius: 0.015 });
  }
}

/** Cabinet of deposit boxes in place of a tall rack. */
function cabinet(shape, x, z) {
  shape.box([x, 0.46, z], [0.94, 0.92, 0.9], { color: shade(STEEL, 0.8), material: 0.6, radius: 0.02 });
  shape.box([x, 0.93, z], [0.98, 0.04, 0.94], { color: shade(STEEL, 0.95), material: 0.65, radius: 0.01 });
  addDeposits(shape, x, 0.45, z + 0.42, 3, 3, 0.27);
}

/** Small safe in place of a low obstacle. */
function safe(shape, x, z) {
  shape.box([x, 0.2, z], [0.86, 0.4, 0.7], { color: shade(STEEL, 0.62), material: 0.6, radius: 0.03 });
  shape.box([x, 0.2, z + 0.35], [0.7, 0.3, 0.03], { color: shade(STEEL, 0.9), material: 0.65, radius: 0.01 });
  shape.cylinder([x - 0.12, 0.2, z + 0.375], 2, 0.07, 0.03, { ...BRASS, sides: 18 });
  shape.box([x + 0.14, 0.2, z + 0.375], [0.16, 0.03, 0.03], BRASS);
}

export const vault = {
  surroundings,
  rack: cabinet,
  low: safe,
  block: brickBlock,
  parcel: goldStack,
  setting: {
    light: { sun: [2.2, 2.05, 1.85], sky: [0.40, 0.45, 0.55], ground: [0.20, 0.19, 0.20] },
    floor: { kind: FLOOR.TILES, dark: [0.30, 0.33, 0.38], light: [0.40, 0.43, 0.48], mirror: true },
    sky: [0.32, 0.36, 0.42],
  },
};
