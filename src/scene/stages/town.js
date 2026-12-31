import { COLOR, shade } from '../materials.js';
import { houseFloor } from '../models/blocks.js';
import { addBush, addTree } from '../models/nature.js';
import { addLowStack } from '../models/obstacles.js';
import { FLOOR, OUTDOORS } from './floors.js';

/** Row house with a pitched roof, seen from the street. */
function addTownHouse(shape, x, z, width, height, wall, tiles) {
  shape.box([x, height / 2, z], [width, height, 0.9], { color: wall, material: 0.14 });
  shape.gable([x, height, z], [width + 0.14, 0.5, 1.1], { color: tiles, material: 0.2, ends: { color: wall, material: 0.14 } });
  const columns = Math.floor(width / 0.42);
  for (let row = 0; row < Math.floor(height / 0.55); row++) {
    for (let i = 0; i < columns; i++) {
      const u = x + (i - (columns - 1) / 2) * 0.42;
      const isDoor = row === 0 && i === Math.floor(columns / 2);
      shape.box([u, isDoor ? 0.24 : 0.36 + row * 0.55, z + 0.455], isDoor ? [0.24, 0.48, 0.03] : [0.24, 0.3, 0.03], { color: COLOR.white, material: 0.3 });
      shape.box([u, isDoor ? 0.23 : 0.36 + row * 0.55, z + 0.465], isDoor ? [0.19, 0.44, 0.03] : [0.19, 0.25, 0.03], { color: isDoor ? shade(tiles, 0.8) : COLOR.glass, material: isDoor ? 0.35 : 0.95 });
    }
  }
}

function addLamp(shape, x, z) {
  shape.cylinder([x, 0.4, z], 1, 0.02, 0.8, { color: COLOR.dark, material: 0.5, sides: 8 });
  shape.blob([x, 0.84, z], 0.13, { color: [1, 0.93, 0.7], material: 0.6 });
}

function surroundings(shape) {
  addTownHouse(shape, -0.6, -1.5, 1.5, 1.2, [0.86, 0.72, 0.46], COLOR.roofTile);
  addTownHouse(shape, 0.95, -1.5, 1.4, 1.5, [0.72, 0.80, 0.82], shade(COLOR.roofTile, 0.7));
  addTownHouse(shape, 2.5, -1.5, 1.5, 1.15, [0.82, 0.50, 0.40], [0.26, 0.28, 0.32]);
  addTownHouse(shape, 4.05, -1.5, 1.4, 1.6, [0.90, 0.87, 0.78], COLOR.roofTile);
  addTownHouse(shape, 5.6, -1.5, 1.5, 1.25, [0.58, 0.70, 0.56], [0.26, 0.28, 0.32]);
  addTree(shape, -1.15, 0.6, 0.62);
  addTree(shape, 6.15, 0.3, 0.66, { color: COLOR.darkLeaf });
  addTree(shape, 6.25, 2.6, 0.58);
  addBush(shape, -1.05, 2.6, 0.4);
  for (const x of [0.2, 4.8]) addLamp(shape, x, -0.72);
}

/** Water tower in place of a tall rack: too high to fly over. */
function waterTower(shape, x, z) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) shape.box([x + a * 0.24, 0.6, z + b * 0.24], [0.05, 1.2, 0.05], { color: COLOR.steel, material: 0.5 });
  shape.cylinder([x, 1.5, z], 1, 0.4, 0.7, { color: COLOR.wood, material: 0.14 });
  shape.cylinder([x, 1.9, z], 1, 0.43, 0.08, { color: COLOR.roofTile, material: 0.3 });
}

export const town = {
  surroundings,
  rack: waterTower,
  low: addLowStack,
  block: houseFloor,
  hasRoofs: true,
  setting: {
    light: OUTDOORS,
    floor: { kind: FLOOR.ASPHALT, dark: [0.30, 0.31, 0.33], light: [0.42, 0.43, 0.45], mirror: false },
    sky: [0.62, 0.76, 0.88],
  },
};
