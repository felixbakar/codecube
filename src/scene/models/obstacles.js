import { createRandom } from '../../game/random.js';
import { COLOR, SURFACE } from '../materials.js';
import { addParcel } from './parcel.js';

/** Pallet rack that fills one cell: blue uprights, orange beams, two shelves of parcels. */
export function addRack(shape, x, z, random) {
  const steel = { color: COLOR.steelBlue, material: 0.5 };
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      shape.box([x + a * 0.46, 0.5, z + b * 0.38], [0.05, 1, 0.05], { ...steel, radius: 0.006 });
      shape.box([x + a * 0.46, 0.01, z + b * 0.38], [0.1, 0.02, 0.1], { color: COLOR.dark });
    }
    for (let i = 0; i < 4; i++) shape.box([x + a * 0.46, 0.2 + i * 0.22, z], [0.02, 0.02, 0.72], steel);
  }
  for (const y of [0.14, 0.6]) {
    for (const b of [-1, 1]) shape.box([x, y, z + b * 0.38], [0.9, 0.07, 0.035], { color: COLOR.beamOrange, material: 0.5, radius: 0.006 });
    shape.box([x, y + 0.03, z], [0.88, 0.02, 0.74], { color: COLOR.board, material: 0.1 });
    let left = -0.42;
    while (left < 0.2) {
      const width = Math.min(0.24 + random.next() * 0.16, 0.44 - left);
      const height = 0.18 + random.next() * 0.14;
      addParcel(shape, [x + left + width / 2, y + 0.04 + height / 2, z + (random.next() - 0.5) * 0.08], [width - 0.02, height, 0.5 + random.next() * 0.14], { tint: 0.88 + random.next() * 0.22 });
      left += width;
    }
  }
}

export function addPallet(shape, x, z, width = 0.72) {
  for (const j of [-1, 0, 1]) {
    shape.box([x, 0.05, z + j * 0.2], [width, 0.03, 0.14], { color: COLOR.pallet, material: 0.1 });
    shape.box([x + j * width * 0.42, 0.02, z], [0.08, 0.04, 0.5], { color: COLOR.pallet, material: 0.1 });
  }
}

/** Low pallet with parcels, used where a rack would hide the cells behind it. */
export function addLowStack(shape, x, z, random) {
  addPallet(shape, x, z, 0.8);
  let left = -0.38;
  for (let i = 0; i < 2; i++) {
    const height = 0.16 + random.next() * 0.1;
    addParcel(shape, [x + left + 0.19, 0.065 + height / 2, z], [0.36, height, 0.5], { tint: 0.88 + random.next() * 0.2 });
    left += 0.38;
  }
}

/** Charging pad: a flat plate with a glowing ring and a bolt. */
export function addPad(shape, x, z) {
  shape.box([x, 0.008, z], [0.86, 0.016, 0.86], { color: [0.2, 0.22, 0.25], material: 0.55, radius: 0.006 });
  shape.ring([x, 0.02, z], 0.32, 0.37, { color: [0.2, 1, 0.55], material: SURFACE.GLOW });
  const bolt = [[0.05, -0.24], [-0.13, 0.04], [-0.01, 0.04], [-0.05, 0.24], [0.13, -0.05], [0.01, -0.05]];
  const p = (i) => [x + bolt[i][0], 0.021, z + bolt[i][1], 0, 1, 0, 0.2, 1, 0.55, SURFACE.GLOW];
  for (const [a, b, c] of [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]]) shape.vertices.push(p(a), p(b), p(c));
}

/** Everything that stands still in a level. */
export const levelProps = (world) => (shape) => {
  const random = createRandom(7);
  for (const wall of world.walls) (wall.low ? addLowStack : addRack)(shape, wall.x, wall.y, random);
  if (world.pad) addPad(shape, world.pad.x, world.pad.y);
};
