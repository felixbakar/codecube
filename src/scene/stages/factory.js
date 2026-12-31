import { COLOR, SURFACE } from '../materials.js';
import { brickBlock } from '../models/blocks.js';
import { addLogo } from '../models/logo.js';
import { addLowStack, addPallet } from '../models/obstacles.js';
import { addParcel } from '../models/parcel.js';
import { FLOOR } from './floors.js';

const PIPE = { material: 0.7, sides: 16 };
const MACHINE = { color: [0.16, 0.42, 0.40], material: 0.5, radius: 0.04 };

function addWindowRow(shape, x) {
  shape.box([x, 1.72, -1.5], [1.5, 0.62, 0.06], { color: [0.30, 0.34, 0.37], material: 0.5 });
  for (let i = -2; i <= 2; i++) for (const y of [1.58, 1.86]) shape.box([x + i * 0.29, y, -1.46], [0.26, 0.25, 0.03], { color: [0.66, 0.80, 0.88], material: 0.9 });
}

/** Machine with a gauge, lamps and a chimney pipe. */
function addMachine(shape, x, z, width) {
  shape.box([x, 0.45, z], [width, 0.9, 0.6], MACHINE);
  shape.box([x, 0.94, z], [width * 0.7, 0.12, 0.42], { color: [0.12, 0.32, 0.31], material: 0.5, radius: 0.03 });
  shape.box([x - width * 0.2, 0.58, z + 0.31], [width * 0.4, 0.34, 0.03], { color: [0.82, 0.84, 0.82], material: 0.4, radius: 0.01 });
  shape.cylinder([x - width * 0.2, 0.6, z + 0.335], 2, 0.1, 0.02, { color: COLOR.white, material: 0.5 });
  shape.box([x - width * 0.2 + 0.02, 0.63, z + 0.35], [0.015, 0.08, 0.01], { color: [0.8, 0.1, 0.08], material: 0.4 });
  [[0.25, 1, 0.45], [1, 0.72, 0.18], [1, 0.25, 0.18]].forEach((color, i) => shape.box([x + width * 0.12 + i * 0.12, 0.62, z + 0.32], [0.06, 0.06, 0.03], { color, material: SURFACE.GLOW }));
  shape.cylinder([x + width * 0.3, 1.5, z], 1, 0.09, 1.2, { color: COLOR.steel, ...PIPE });
}

function surroundings(shape) {
  shape.box([2.5, 2.4, -1.6], [16, 5, 0.1], { color: [0.74, 0.58, 0.46], material: SURFACE.BRICK });
  shape.box([2.5, 0.1, -1.52], [16, 0.2, 0.06], { color: [0.30, 0.34, 0.36], material: 0.4 });
  for (const x of [-0.3, 2.5, 5.3]) addWindowRow(shape, x);
  addMachine(shape, 0.0, -1.15, 1.5);
  addMachine(shape, 4.9, -1.15, 1.6);
  // Pipes along the wall.
  for (const [y, color] of [[1.26, [0.80, 0.40, 0.14]], [1.38, COLOR.steel]]) shape.cylinder([2.5, y, -1.45], 0, 0.045, 14, { color, ...PIPE });
  addLogo(shape, [3.62, 0.72, -1.52], 0.4);
  for (const [x, z] of [[-1.1, 1.0], [6.1, 0.4], [6.15, 2.0]]) {
    addPallet(shape, x, z);
    addParcel(shape, [x - 0.17, 0.2, z], [0.32, 0.27, 0.42], { tint: 0.95 });
    addParcel(shape, [x + 0.17, 0.18, z], [0.3, 0.23, 0.42], { tint: 1.05 });
  }
  // Barrels.
  for (const [x, z, color] of [[-1.25, 2.1, COLOR.blueBox], [-0.9, 2.45, COLOR.beamOrange], [6.2, 3.0, COLOR.blueBox]]) {
    shape.cylinder([x, 0.26, z], 1, 0.17, 0.52, { color, material: 0.5, sides: 22 });
    for (const y of [0.1, 0.26, 0.42]) shape.cylinder([x, y, z], 1, 0.178, 0.025, { color: COLOR.dark, material: 0.5, sides: 22 });
  }
}

/** Control cabinet in place of a tall rack. */
function cabinet(shape, x, z) {
  shape.box([x, 0.48, z], [0.86, 0.96, 0.7], MACHINE);
  shape.box([x, 0.66, z + 0.36], [0.6, 0.34, 0.02], { color: COLOR.screen, material: 0.6 });
  for (let i = 0; i < 5; i++) shape.box([x - 0.2 + i * 0.1, 0.58 + ((i * 3) % 5) * 0.03, z + 0.375], [0.05, 0.06 + ((i * 3) % 5) * 0.03, 0.01], { color: [0.25, 1, 0.45], material: SURFACE.GLOW });
  for (const u of [-0.18, 0, 0.18]) shape.cylinder([x + u, 0.32, z + 0.37], 2, 0.05, 0.03, { color: COLOR.yellow, material: 0.4, sides: 14 });
}

export const factory = {
  surroundings,
  rack: cabinet,
  low: addLowStack,
  block: brickBlock,
  setting: {
    light: { sun: [2.5, 2.3, 2.0], sky: [0.42, 0.45, 0.50], ground: [0.24, 0.22, 0.20] },
    floor: { kind: FLOOR.CONCRETE, dark: [0.38, 0.42, 0.41], light: [0.52, 0.56, 0.54], mirror: false },
    sky: [0.45, 0.47, 0.50],
  },
};
