import { COLOR, shade } from '../materials.js';
import { brickBlock } from '../models/blocks.js';
import { addBush, addTree } from '../models/nature.js';
import { addLowStack } from '../models/obstacles.js';
import { FLOOR } from './floors.js';

const FRAME = { color: COLOR.white, material: 0.4, radius: 0.012 };

function addBed(shape, x, z, width, crop) {
  shape.box([x, 0.14, z], [width, 0.28, 0.5], { color: COLOR.wood, material: 0.1, radius: 0.01 });
  shape.box([x, 0.27, z], [width - 0.08, 0.04, 0.42], { color: COLOR.soil, material: 0.08 });
  const count = Math.round(width / 0.26);
  for (let i = 0; i < count; i++) crop(shape, x + (i - (count - 1) / 2) * 0.26, z, i);
}
const lettuce = (shape, x, z, i) => {
  shape.blob([x, 0.34, z], [0.2, 0.15, 0.2], { color: shade([0.42, 0.66, 0.24], 0.9 + (i % 3) * 0.1) });
  shape.blob([x, 0.39, z], [0.12, 0.12, 0.12], { color: [0.58, 0.78, 0.34] });
};
const tomato = (shape, x, z, i) => {
  shape.box([x, 0.6, z], [0.02, 0.7, 0.02], { color: COLOR.darkWood, material: 0.1 });
  for (let k = 0; k < 4; k++) shape.blob([x + (k % 2 ? 0.05 : -0.05), 0.42 + k * 0.16, z], [0.2, 0.15, 0.18], { color: shade(COLOR.leaf, 0.9 + ((i + k) % 3) * 0.12) });
  for (let k = 0; k < 3; k++) shape.blob([x + (k - 1) * 0.07, 0.48 + k * 0.15, z + 0.1], 0.075, { color: [0.84, 0.16, 0.10], material: 0.7 });
};

function surroundings(shape) {
  // Garden outside, seen through the glass wall.
  shape.box([2.5, 0.8, -3.2], [18, 2.6, 0.2], { color: [0.50, 0.68, 0.42], material: 0.16 });
  for (const [x, size] of [[-0.8, 1.2], [1.4, 1.0], [3.3, 1.25], [5.6, 1.1]]) addTree(shape, x, -2.5, size, { color: shade(COLOR.leaf, 1.15) });
  // White frame of the glass wall.
  shape.box([2.5, 0.12, -1.5], [14, 0.24, 0.12], { color: COLOR.brick, material: 0.12 });
  for (let x = -1.7; x <= 6.8; x += 1.05) shape.box([x, 1.2, -1.5], [0.05, 2.2, 0.06], FRAME);
  for (const y of [0.28, 1.15, 2.1]) shape.box([2.5, y, -1.5], [14, 0.05, 0.06], FRAME);
  addBed(shape, 0.6, -1.0, 2.4, tomato);
  addBed(shape, 4.0, -1.0, 3.2, lettuce);
  // Watering can and sacks of soil.
  shape.cylinder([2.25, 0.12, -0.85], 1, 0.1, 0.2, { color: COLOR.teal, material: 0.6 });
  shape.box([2.42, 0.17, -0.85], [0.2, 0.025, 0.025], { color: COLOR.teal, material: 0.6 });
  for (const [x, z] of [[-1.05, 0.3], [-1.1, 0.75], [6.1, 0.4]]) shape.box([x, 0.12, z], [0.5, 0.22, 0.36], { color: [0.44, 0.34, 0.26], material: 0.1, radius: 0.08, round: true });
  addBush(shape, 6.15, 1.9, 0.42);
  addBush(shape, -1.1, 2.3, 0.4, COLOR.darkLeaf);
}

/** Shelf full of pots in place of a tall rack. */
function potShelf(shape, x, z, random) {
  for (const a of [-1, 1]) shape.box([x + a * 0.42, 0.5, z], [0.05, 1, 0.5], { color: COLOR.wood, material: 0.1 });
  for (const y of [0.14, 0.54, 0.94]) {
    shape.box([x, y, z], [0.86, 0.04, 0.5], { color: COLOR.wood, material: 0.1 });
    for (const u of [-0.26, 0, 0.26]) {
      shape.cylinder([x + u, y + 0.08, z], 1, 0.08, 0.12, { color: COLOR.clay, material: 0.18, sides: 12 });
      shape.blob([x + u, y + 0.2, z], 0.17 + random.next() * 0.05, { color: shade(COLOR.leaf, 0.85 + random.next() * 0.4) });
    }
  }
}

export const greenhouse = {
  surroundings,
  rack: potShelf,
  low: addLowStack,
  block: brickBlock,
  setting: {
    light: { sun: [2.75, 2.55, 2.0], sky: [0.50, 0.56, 0.52], ground: [0.26, 0.24, 0.18] },
    floor: { kind: FLOOR.PAVING, dark: [0.58, 0.50, 0.40], light: [0.74, 0.66, 0.54], mirror: false },
    sky: [0.70, 0.82, 0.80],
  },
};
