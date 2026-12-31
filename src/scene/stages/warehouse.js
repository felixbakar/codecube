import { COLOR, SURFACE } from '../materials.js';
import { brickBlock } from '../models/blocks.js';
import { addLogo } from '../models/logo.js';
import { addLowStack, addPallet, addRack } from '../models/obstacles.js';
import { addParcel } from '../models/parcel.js';
import { FLOOR } from './floors.js';

/** Back wall, doors, guard rails and stacked pallets. */
function surroundings(shape) {
  shape.box([2.5, 2.4, -1.5], [16, 5, 0.1], { color: [0.80, 0.83, 0.86], material: SURFACE.WALL_PANEL });
  shape.box([2.5, 0.12, -1.44], [16, 0.24, 0.04], { color: [0.30, 0.34, 0.40] });

  for (const x of [0.1, 2.5, 4.9]) {
    shape.box([x, 0.78, -1.42], [1.36, 1.6, 0.06], { color: COLOR.dark, material: 0.4, radius: 0.01 });
    shape.box([x, 0.74, -1.39], [1.2, 1.48, 0.06], { color: [0.90, 0.92, 0.93], material: SURFACE.ROLLER_DOOR });
    for (const side of [-0.68, 0.68]) {
      shape.box([x + side, 0.2, -1.3], [0.12, 0.4, 0.16], { color: COLOR.rubber, material: 0.2, radius: 0.02 });
      shape.box([x + side, 0.62, -1.36], [0.1, 0.4, 0.05], { color: COLOR.yellow, material: 0.4, radius: 0.01 });
    }
  }
  addLogo(shape, [1.3, 1.02, -1.43], 0.42);
  addLogo(shape, [3.7, 1.02, -1.43], 0.42);

  for (const [x, z] of [[1.3, -1.08], [3.7, -1.08], [-0.95, 0.2], [5.95, 1.0]]) {
    addPallet(shape, x, z);
    addParcel(shape, [x - 0.17, 0.2, z], [0.32, 0.27, 0.42], { tint: 0.95 });
    addParcel(shape, [x + 0.17, 0.18, z], [0.3, 0.23, 0.42], { tint: 1.05 });
    addParcel(shape, [x - 0.08, 0.44, z], [0.36, 0.2, 0.36]);
  }

  const yellow = { color: COLOR.yellow, material: 0.6, radius: 0.015 };
  shape.box([2.5, 0.15, 3.58], [6.16, 0.045, 0.035], yellow);
  shape.box([2.5, 0.15, -0.58], [6.16, 0.045, 0.035], yellow);
  shape.box([-0.58, 0.15, 1.5], [0.035, 0.045, 4.16], yellow);
  shape.box([5.58, 0.15, 1.5], [0.035, 0.045, 4.16], yellow);
  const posts = [[-0.58, 1.5], [5.58, 1.5]];
  for (const z of [3.58, -0.58]) for (const x of [-0.58, 1, 2.5, 4, 5.58]) posts.push([x, z]);
  for (const [x, z] of posts) {
    shape.box([x, 0.08, z], [0.07, 0.17, 0.07], yellow);
    shape.box([x, 0.008, z], [0.13, 0.016, 0.13], { color: COLOR.dark, material: 0.4, radius: 0.004 });
  }
}

export const warehouse = {
  surroundings,
  rack: addRack,
  low: addLowStack,
  block: brickBlock,
  setting: {
    light: { sun: [2.5, 2.36, 2.15], sky: [0.42, 0.46, 0.53], ground: [0.22, 0.21, 0.20] },
    floor: { kind: FLOOR.CONCRETE, dark: [0.43, 0.44, 0.455], light: [0.60, 0.60, 0.595], mirror: true },
    sky: [0.45, 0.47, 0.50],
  },
};
