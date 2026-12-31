import { COLOR, shade } from '../materials.js';

/** Round tree. `size` 1 is about as tall as a house. */
export function addTree(shape, x, z, size = 1, { color = COLOR.leaf, fruit = null } = {}) {
  shape.cylinder([x, 0.35 * size, z], 1, 0.06 * size, 0.7 * size, { color: COLOR.bark, material: 0.12, sides: 9 });
  const lumps = [[0, 1.0, 0, 0.72], [-0.24, 0.82, 0.12, 0.5], [0.25, 0.86, -0.08, 0.52], [0.05, 0.84, 0.26, 0.46], [0.02, 1.26, -0.04, 0.46]];
  lumps.forEach(([dx, dy, dz, s], i) => shape.blob([x + dx * size, dy * size, z + dz * size], s * size, { color: shade(color, 0.9 + (i % 3) * 0.12) }));
  if (!fruit) return;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    shape.blob([x + Math.cos(a) * 0.38 * size, (0.78 + (i % 4) * 0.14) * size, z + Math.sin(a) * 0.36 * size], 0.09 * size, { color: fruit, material: 0.6 });
  }
}

/** Pointed fir tree. */
export function addFir(shape, x, z, size = 1) {
  shape.cylinder([x, 0.15 * size, z], 1, 0.05 * size, 0.3 * size, { color: COLOR.bark, material: 0.12, sides: 8 });
  for (let i = 0; i < 4; i++) {
    const w = (0.8 - i * 0.18) * size;
    const y = (0.25 + i * 0.27) * size;
    shape.gable([x, y, z], [w, 0.42 * size, w], { color: shade(COLOR.darkLeaf, 1 + i * 0.1), material: 0.16 });
    shape.gable([x, y, z], [w, 0.42 * size, w], { along: 'z', color: shade(COLOR.darkLeaf, 1 + i * 0.1), material: 0.16 });
  }
}

export function addBush(shape, x, z, size = 0.4, color = COLOR.leaf) {
  shape.blob([x, size * 0.35, z], [size, size * 0.75, size], { color });
  shape.blob([x + size * 0.4, size * 0.28, z + size * 0.1], size * 0.6, { color: shade(color, 1.15) });
  shape.blob([x - size * 0.38, size * 0.25, z - size * 0.05], size * 0.55, { color: shade(color, 0.88) });
}

export function addFlower(shape, x, z, color, size = 1) {
  shape.box([x, 0.06 * size, z], [0.012, 0.12 * size, 0.012], { color: COLOR.leaf, material: 0.2 });
  shape.blob([x, 0.13 * size, z], [0.075 * size, 0.045 * size, 0.075 * size], { color, material: 0.3 });
  shape.blob([x, 0.15 * size, z], 0.026 * size, { color: COLOR.yellow, material: 0.3 });
}

/**
 * One big leaf with notches, like a monstera's. It starts at `from`, points in
 * direction `angle` and hangs down by `droop` (0 straight out, 1 straight down).
 */
function addLeaf(shape, from, angle, length, droop, color) {
  const out = [Math.cos(angle), Math.sin(angle)];
  const side = [-out[1], out[0]];
  const point = (along, across) => {
    const bend = droop * along * along;
    const reach = length * along * (1 - droop * 0.35 * along);
    return [
      from[0] + out[0] * reach + side[0] * across * length,
      from[1] + length * (0.5 * along * (1 - droop) - bend * 0.9) - Math.abs(across) * length * 0.25,
      from[2] + out[1] * reach + side[1] * across * length,
    ];
  };
  const widths = [0.05, 0.34, 0.20, 0.42, 0.24, 0.36, 0.16, 0.20, 0];
  for (let i = 0; i < widths.length - 1; i++) {
    const a = i / (widths.length - 1);
    const b = (i + 1) / (widths.length - 1);
    for (const s of [-1, 1]) {
      const look = { color: shade(color, s > 0 ? 1.12 : 0.92), material: 0.42 };
      const corners = [point(a, 0), point(a, widths[i] * s), point(b, widths[i + 1] * s), point(b, 0)];
      if (s > 0) corners.reverse();
      shape.quad(...corners, look);
    }
  }
}

const leaves = [[0.2, 0.42, 0.50], [1.3, 0.36, 0.62], [2.3, 0.44, 0.52], [3.4, 0.38, 0.66], [4.3, 0.44, 0.50], [5.3, 0.36, 0.62], [0.8, 0.30, 0.78], [3.0, 0.32, 0.80]];

export function healthyPlant(shape) {
  for (const [angle, length, height] of leaves) {
    shape.box([Math.cos(angle) * 0.03, height * 0.5, Math.sin(angle) * 0.03], [0.02, height, 0.02], { color: shade(COLOR.leaf, 1.2), material: 0.3 });
    addLeaf(shape, [0, height, 0], angle, length, 0.25, COLOR.leaf);
  }
}

export function dryPlant(shape) {
  for (const [angle, length, height] of leaves) {
    shape.box([Math.cos(angle) * 0.05, height * 0.36, Math.sin(angle) * 0.05], [0.018, height * 0.72, 0.018], { color: COLOR.dryLeaf, material: 0.15 });
    addLeaf(shape, [Math.cos(angle) * 0.04, height * 0.72, Math.sin(angle) * 0.04], angle, length * 0.72, 0.85, COLOR.dryLeaf);
  }
}

/** Wooden stand with a clay pot. The plant itself is a separate mesh, since it changes. */
export const POT_TOP = 0.44;
export function pot(shape) {
  shape.box([0, 0.2, 0], [0.74, 0.05, 0.6], { color: COLOR.wood, material: 0.1, radius: 0.01 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) shape.box([a * 0.32, 0.09, b * 0.25], [0.05, 0.18, 0.05], { color: COLOR.darkWood, material: 0.1 });
  shape.cylinder([0, 0.31, 0], 1, 0.17, 0.18, { color: COLOR.clay, material: 0.18 });
  shape.cylinder([0, 0.41, 0], 1, 0.2, 0.05, { color: shade(COLOR.clay, 1.1), material: 0.2 });
  shape.cylinder([0, 0.425, 0], 1, 0.165, 0.035, { color: COLOR.soil, material: 0.1 });
}
