import { COLOR, shade } from '../materials.js';
import { brickBlock } from '../models/blocks.js';
import { addBush, addFir, addTree } from '../models/nature.js';
import { addLowStack } from '../models/obstacles.js';
import { FLOOR, OUTDOORS } from './floors.js';

function addCone(shape, x, z) {
  shape.box([x, 0.012, z], [0.2, 0.024, 0.2], { color: COLOR.beamOrange, material: 0.4, radius: 0.006 });
  shape.cylinder([x, 0.09, z], 1, 0.065, 0.14, { color: COLOR.beamOrange, material: 0.4, sides: 12 });
  shape.cylinder([x, 0.13, z], 1, 0.055, 0.05, { color: COLOR.white, material: 0.4, sides: 12 });
  shape.cylinder([x, 0.19, z], 1, 0.035, 0.1, { color: COLOR.beamOrange, material: 0.4, sides: 12 });
}

function addPlanks(shape, x, z) {
  for (let layer = 0; layer < 4; layer++) {
    for (let i = 0; i < 4; i++) shape.box([x, 0.07 + layer * 0.075, z - 0.24 + i * 0.16], [1.5, 0.06, 0.14], { color: shade(COLOR.wood, 0.9 + ((i + layer) % 3) * 0.12), material: 0.1 });
  }
}

/** Hut for the workers, tool shed style. */
function addHut(shape, x, z) {
  shape.box([x, 0.55, z], [1.7, 1.1, 0.8], { color: COLOR.steelBlue, material: 0.35, radius: 0.02 });
  shape.box([x, 1.12, z], [1.8, 0.07, 0.9], { color: COLOR.white, material: 0.3, radius: 0.01 });
  shape.box([x - 0.45, 0.46, z + 0.4], [0.4, 0.8, 0.03], { color: COLOR.white, material: 0.3, radius: 0.01 });
  shape.box([x + 0.35, 0.62, z + 0.4], [0.6, 0.36, 0.03], { color: COLOR.glass, material: 0.95 });
}

/** Cement mixer on a stand. */
function addMixer(shape, x, z) {
  shape.box([x, 0.14, z], [0.5, 0.05, 0.36], { color: COLOR.dark, material: 0.4 });
  for (const s of [-1, 1]) shape.box([x + s * 0.2, 0.3, z], [0.05, 0.4, 0.05], { color: COLOR.dark, material: 0.4 });
  shape.blob([x, 0.52, z], [0.5, 0.46, 0.46], { color: COLOR.yellow, material: 0.5 });
  shape.cylinder([x, 0.6, z + 0.2], 2, 0.13, 0.14, { color: shade(COLOR.yellow, 0.8), material: 0.5 });
}

function surroundings(shape) {
  addHut(shape, 0.3, -1.35);
  addPlanks(shape, 2.6, -1.15);
  addMixer(shape, 4.2, -1.1);
  shape.blob([5.5, 0.05, -1.1], [1.1, 0.7, 0.8], { color: COLOR.dirt });
  addTree(shape, -1.3, -1.9, 1.1);
  addFir(shape, 3.7, -2.5, 1.3);
  addTree(shape, 5.4, -2.4, 1.2, { color: COLOR.darkLeaf });
  addFir(shape, 1.9, -2.6, 1.1);
  addBush(shape, -1.1, 0.4, 0.45);
  addBush(shape, 6.2, 1.9, 0.5, COLOR.darkLeaf);
  for (const [x, z] of [[-0.75, -0.72], [5.75, -0.72], [-0.75, 3.72], [5.75, 3.72], [2.5, 3.78]]) addCone(shape, x, z);
  // Rope between the cones at the front and back.
  for (const z of [-0.72, 3.74]) shape.box([2.5, 0.2, z], [6.4, 0.012, 0.012], { color: COLOR.white, material: 0.3 });
}

/** Stack of sand bags in place of a tall rack. */
function sandBags(shape, x, z) {
  for (let layer = 0; layer < 4; layer++) {
    for (let i = 0; i < 2; i++) shape.box([x + (layer % 2 ? 0 : (i - 0.5) * 0.42), 0.1 + layer * 0.17, z + (layer % 2 ? (i - 0.5) * 0.36 : 0)], layer % 2 ? [0.82, 0.18, 0.38] : [0.42, 0.18, 0.74], { color: shade([0.70, 0.62, 0.46], 0.9 + i * 0.12), material: 0.08, radius: 0.07, round: true });
  }
}

export const site = {
  surroundings,
  rack: sandBags,
  low: addLowStack,
  block: brickBlock,
  setting: {
    light: OUTDOORS,
    floor: { kind: FLOOR.DIRT, dark: [0.42, 0.31, 0.20], light: [0.60, 0.46, 0.31], mirror: false },
    sky: [0.62, 0.76, 0.88],
  },
};
