import { COLOR, shade, SURFACE } from '../materials.js';
import { brickBlock } from '../models/blocks.js';
import { addLogo } from '../models/logo.js';
import { addLowStack, addRack } from '../models/obstacles.js';
import { FLOOR } from './floors.js';

const STEEL = { color: [0.72, 0.75, 0.78], material: 0.75 };

function addScrewdriver(shape, x, z, color) {
  shape.cylinder([x, 0.13, z], 2, 0.13, 0.9, { color, material: 0.5, sides: 10 });
  shape.cylinder([x, 0.13, z - 0.5], 2, 0.09, 0.12, { color: COLOR.dark, material: 0.4, sides: 12 });
  shape.cylinder([x, 0.13, z - 1.05], 2, 0.035, 1.0, { ...STEEL, sides: 12 });
}

/** Resistor with colored rings, as big as a barrel to the cube. */
function addResistor(shape, x, z, rings) {
  shape.cylinder([x, 0.13, z], 0, 0.12, 0.5, { color: [0.86, 0.74, 0.54], material: 0.4, sides: 20 });
  for (const s of [-1, 1]) {
    shape.cylinder([x + s * 0.24, 0.13, z], 0, 0.14, 0.12, { color: [0.86, 0.74, 0.54], material: 0.4, sides: 20 });
    shape.cylinder([x + s * 0.48, 0.13, z], 0, 0.02, 0.4, { ...STEEL, sides: 8 });
  }
  rings.forEach((color, i) => shape.cylinder([x - 0.14 + i * 0.1, 0.13, z], 0, 0.125, 0.04, { color, material: 0.4, sides: 20 }));
}

function surroundings(shape) {
  // Pegboard with tools on hooks.
  shape.box([2.5, 1.7, -1.7], [16, 3.6, 0.1], { color: [0.66, 0.52, 0.36], material: 0.12 });
  for (let i = 0; i < 27; i++) for (let k = 0; k < 7; k++) shape.box([-2.7 + i * 0.4, 0.5 + k * 0.34, -1.645], [0.05, 0.05, 0.01], { color: [0.34, 0.25, 0.16], material: 0.1 });
  addLogo(shape, [2.5, 0.66, -1.64], 0.5);
  // Pliers and a hammer.
  for (const s of [-1, 1]) shape.box([0.3 + s * 0.09, 0.42, -1.58], [0.09, 0.62, 0.07], { color: [0.86, 0.22, 0.14], material: 0.4, radius: 0.03 });
  shape.box([0.3, 0.86, -1.58], [0.2, 0.34, 0.07], { ...STEEL, radius: 0.03 });
  shape.box([4.75, 0.42, -1.58], [0.1, 0.7, 0.08], { color: COLOR.wood, material: 0.15, radius: 0.02 });
  shape.box([4.75, 0.84, -1.56], [0.52, 0.18, 0.14], { ...STEEL, radius: 0.03 });
  // Things lying on the table around the mat.
  addScrewdriver(shape, -1.25, 1.9, COLOR.yellow);
  addScrewdriver(shape, 6.35, 2.6, [0.86, 0.26, 0.16]);
  addResistor(shape, 6.3, 0.35, [[0.5, 0.2, 0.1], [0.05, 0.05, 0.05], [0.9, 0.4, 0.1], COLOR.yellow]);
  addResistor(shape, -1.3, 0.15, [[0.9, 0.2, 0.1], [0.9, 0.2, 0.1], [0.5, 0.25, 0.1], COLOR.yellow]);
  // Spool of solder.
  shape.cylinder([-1.25, 0.2, 3.0], 1, 0.3, 0.06, { color: [0.18, 0.34, 0.62], material: 0.4, sides: 26 });
  shape.cylinder([-1.25, 0.34, 3.0], 1, 0.22, 0.26, { ...STEEL, sides: 26 });
  shape.cylinder([-1.25, 0.49, 3.0], 1, 0.3, 0.06, { color: [0.18, 0.34, 0.62], material: 0.4, sides: 26 });
  // Coffee mug.
  shape.cylinder([6.35, 0.4, -0.75], 1, 0.36, 0.8, { color: COLOR.teal, material: 0.6, sides: 30 });
  shape.cylinder([6.35, 0.802, -0.75], 1, 0.31, 0.01, { color: [0.20, 0.11, 0.06], material: 0.7, sides: 30 });
  for (const y of [0.24, 0.56]) shape.box([6.0, y, -0.55], [0.24, 0.08, 0.08], { color: COLOR.teal, material: 0.6, radius: 0.03 });
  shape.box([5.9, 0.4, -0.5], [0.08, 0.38, 0.08], { color: COLOR.teal, material: 0.6, radius: 0.03 });
  // Desk lamp glow on the wall.
  shape.box([-1.0, 2.0, -1.55], [0.5, 0.1, 0.16], { color: shade([1, 0.92, 0.7], 1), material: SURFACE.GLOW, radius: 0.03 });
}

export const bench = {
  surroundings,
  rack: addRack,
  low: addLowStack,
  block: brickBlock,
  setting: {
    light: { sun: [2.5, 2.3, 2.0], sky: [0.42, 0.45, 0.50], ground: [0.25, 0.22, 0.18] },
    floor: { kind: FLOOR.MAT, dark: [0.08, 0.27, 0.24], light: [0.11, 0.33, 0.29], mirror: false },
    sky: [0.45, 0.42, 0.38],
  },
};
