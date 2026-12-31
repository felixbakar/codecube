import { COLOR, shade, SURFACE } from '../scene/materials.js';
import { addBush, addFlower, addTree } from '../scene/models/nature.js';
import { addLogo } from '../scene/models/logo.js';

/**
 * The farm, piece by piece. Every solved level adds the next part in this list,
 * so keep it at least as long as the number of levels (the tests check it).
 *
 * To add a part: { name, at: [x, z], build(shape) }. `name` ends the sentence
 * "New on your farm: …", and `at` is where the cube stands to look at it.
 * Parts may be added at the end at any time, but don't move the old ones around,
 * or players will see their farm change.
 */
const wood = { color: COLOR.wood, material: 0.1 };
const darkWood = { color: COLOR.darkWood, material: 0.1 };
const plaster = { color: COLOR.plaster, material: 0.12 };
const stone = { color: COLOR.stone, material: 0.14 };
const white = { color: COLOR.white, material: 0.3 };
const glass = { color: COLOR.glass, material: 0.95 };
const tiles = { color: COLOR.roofTile, material: 0.18 };
const red = { color: COLOR.barnRed, material: 0.1 };

const HOUSE = { x: 0.9, z: 0.5, w: 1.9, d: 1.35, h: 0.92, roof: 0.72 };
const BARN = { x: 4.6, z: 0.1, w: 1.7, d: 1.3, h: 1.0, roof: 0.62 };
const GLASS = { x: -1.05, z: 0.75, w: 1.0, d: 1.7, h: 0.62, roof: 0.36 };
const MILL = { x: 2.85, z: -0.95 };
const FIELD = { x: 4.7, z: 2.55, w: 2.5, d: 1.7 };
const YARD = { left: -1.85, right: 6.75, back: -1.75, front: 3.95, gate: 0.9 };

/** Windows with a frame and a sill, on a wall that faces +z or, with `side`, ±x. */
function addWindow(shape, [x, y, z], side = 0) {
  const flat = (w, h, t) => (side ? [t, h, w] : [w, h, t]);
  const out = side || 1;
  const push = (d) => (side ? [x + out * d, y, z] : [x, y, z + d]);
  shape.box(push(0), flat(0.36, 0.36, 0.05), white).box(push(0.012), flat(0.29, 0.29, 0.05), glass);
  shape.box(push(0.02), flat(0.025, 0.3, 0.05), white).box(push(0.02), flat(0.3, 0.025, 0.05), white);
  const [sx, sy, sz] = push(0.03);
  shape.box([sx, sy - 0.2, sz], flat(0.42, 0.04, 0.1), white);
}

function addFence(shape, [x1, z1], [x2, z2]) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const count = Math.max(1, Math.round(length / 0.62));
  const alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
  const mid = [(x1 + x2) / 2, (z1 + z2) / 2];
  for (const y of [0.16, 0.3]) shape.box([mid[0], y, mid[1]], alongX ? [length, 0.05, 0.03] : [0.03, 0.05, length], white);
  for (let i = 0; i <= count; i++) shape.box([x1 + ((x2 - x1) * i) / count, 0.2, z1 + ((z2 - z1) * i) / count], [0.06, 0.4, 0.06], { ...white, radius: 0.012 });
}

/** One half of a gable roof with its ridge along x. `s` is 1 for the front. */
function addRoofHalf(shape, { x, z, w, d, h, roof }, s, look) {
  const X = w / 2 + 0.12, Z = d / 2 + 0.16, drop = 0.14, t = 0.07;
  const p = (a, b, c) => [x + a, h + b, z + c * s];
  const face = (a, b, c, e) => (s > 0 ? shape.quad(a, b, c, e, look) : shape.quad(e, c, b, a, look));
  face(p(-X, -drop, Z), p(X, -drop, Z), p(X, roof, 0), p(-X, roof, 0));
  const edge = { ...look, color: shade(look.color, 0.7) };
  shape.box([x, h - drop - t / 2 + 0.03, z + Z * s], [X * 2, t, 0.04], edge);
  // Rows of tiles.
  for (let i = 1; i < 6; i++) {
    const k = i / 6;
    shape.box([x, h + -drop + (roof + drop) * k + 0.012, z + Z * (1 - k) * s], [X * 2, 0.022, 0.05], { ...look, color: shade(look.color, 0.88 + (i % 2) * 0.2) });
  }
}
function addGableEnds(shape, { x, z, w, d, h, roof }, look) {
  for (const s of [-1, 1]) {
    const a = [x + (s * w) / 2, h, z + d / 2], b = [x + (s * w) / 2, h, z - d / 2], c = [x + (s * w) / 2, h + roof, z];
    if (s > 0) shape.triangle(a, b, c, look); else shape.triangle(b, a, c, look);
  }
}

function addCropRow(shape, z, make) { for (let i = 0; i < 9; i++) make(FIELD.x - FIELD.w / 2 + 0.17 + i * 0.27, z, i); }

const house = [
  { name: 'the first pegs in the ground', at: [0.9, 1.9], build(shape) {
    const { x, z, w, d } = HOUSE;
    for (const a of [-1, 1]) for (const b of [-1, 1]) shape.box([x + a * (w / 2 + 0.12), 0.13, z + b * (d / 2 + 0.12)], [0.05, 0.26, 0.05], wood);
    for (const b of [-1, 1]) shape.box([x, 0.2, z + b * (d / 2 + 0.12)], [w + 0.24, 0.012, 0.012], { color: COLOR.beamOrange, material: 0.3 });
    for (const a of [-1, 1]) shape.box([x + a * (w / 2 + 0.12), 0.2, z], [0.012, 0.012, d + 0.24], { color: COLOR.beamOrange, material: 0.3 });
    shape.box([x, 0.006, z], [w + 0.1, 0.012, d + 0.1], { color: COLOR.dirt, material: 0.08 });
  } },
  { name: 'the foundation', at: [0.9, 1.9], build: (shape) => shape.box([HOUSE.x, 0.05, HOUSE.z], [HOUSE.w + 0.1, 0.1, HOUSE.d + 0.1], { ...stone, radius: 0.01 }) },
  { name: 'a wooden floor', at: [0.9, 1.9], build(shape) {
    for (let i = 0; i < 9; i++) shape.box([HOUSE.x, 0.11, HOUSE.z - HOUSE.d / 2 + 0.075 + i * 0.15], [HOUSE.w, 0.03, 0.14], { ...wood, color: shade(COLOR.wood, 0.9 + (i % 3) * 0.12) });
  } },
  { name: 'the back wall', at: [0.9, 1.9], build: (shape) => shape.box([HOUSE.x, HOUSE.h / 2 + 0.05, HOUSE.z - HOUSE.d / 2 + 0.03], [HOUSE.w, HOUSE.h - 0.1, 0.06], plaster) },
  { name: 'the left wall', at: [0.5, 1.9], build(shape) {
    shape.box([HOUSE.x - HOUSE.w / 2 + 0.03, HOUSE.h / 2 + 0.05, HOUSE.z], [0.06, HOUSE.h - 0.1, HOUSE.d], plaster);
  } },
  { name: 'the right wall', at: [1.4, 1.9], build(shape) {
    shape.box([HOUSE.x + HOUSE.w / 2 - 0.03, HOUSE.h / 2 + 0.05, HOUSE.z], [0.06, HOUSE.h - 0.1, HOUSE.d], plaster);
  } },
  { name: 'the front wall', at: [0.9, 1.9], build(shape) {
    const z = HOUSE.z + HOUSE.d / 2 - 0.03, y = HOUSE.h / 2 + 0.05, h = HOUSE.h - 0.1;
    for (const s of [-1, 1]) shape.box([HOUSE.x + s * 0.57, y, z], [0.76, h, 0.06], plaster);
    shape.box([HOUSE.x, HOUSE.h - 0.09, z], [0.4, 0.18, 0.06], plaster);
  } },
  { name: 'the roof beams', at: [0.9, 1.9], build(shape) {
    addGableEnds(shape, { ...HOUSE, w: HOUSE.w - 0.02 }, { ...plaster });
    shape.box([HOUSE.x, HOUSE.h + HOUSE.roof - 0.05, HOUSE.z], [HOUSE.w + 0.1, 0.06, 0.06], darkWood);
    for (const b of [-0.5, 0.5]) shape.box([HOUSE.x, HOUSE.h + HOUSE.roof / 2 - 0.04, HOUSE.z + b * HOUSE.d / 2], [HOUSE.w + 0.1, 0.05, 0.05], darkWood);
  } },
  { name: 'the back half of the roof', at: [0.9, 1.9], build: (shape) => addRoofHalf(shape, HOUSE, -1, tiles) },
  { name: 'the front half of the roof', at: [0.9, 1.9], build(shape) {
    addRoofHalf(shape, HOUSE, 1, tiles);
    shape.box([HOUSE.x, HOUSE.h + HOUSE.roof + 0.01, HOUSE.z], [HOUSE.w + 0.26, 0.06, 0.1], { ...tiles, color: shade(COLOR.roofTile, 0.75) });
  } },
  { name: 'a front door', at: [0.9, 1.9], build(shape) {
    const z = HOUSE.z + HOUSE.d / 2;
    shape.box([HOUSE.x, 0.42, z], [0.42, 0.7, 0.05], white).box([HOUSE.x, 0.41, z + 0.015], [0.34, 0.64, 0.05], { color: COLOR.teal, material: 0.5 });
    shape.blob([HOUSE.x + 0.12, 0.4, z + 0.05], 0.035, { color: COLOR.yellow, material: 0.8 });
    shape.box([HOUSE.x, 0.6, z + 0.03], [0.2, 0.12, 0.04], glass);
  } },
  { name: 'windows', at: [0.9, 1.9], build(shape) {
    const z = HOUSE.z + HOUSE.d / 2;
    for (const s of [-1, 1]) {
      addWindow(shape, [HOUSE.x + s * 0.57, 0.52, z]);
      addWindow(shape, [HOUSE.x + (s * HOUSE.w) / 2, 0.52, HOUSE.z], s);
    }
  } },
  { name: 'a chimney', at: [1.4, 1.9], build(shape) {
    shape.box([HOUSE.x + 0.55, HOUSE.h + 0.62, HOUSE.z - 0.24], [0.22, 0.62, 0.22], { color: COLOR.brick, material: SURFACE.BRICK });
    shape.box([HOUSE.x + 0.55, HOUSE.h + 0.94, HOUSE.z - 0.24], [0.27, 0.05, 0.27], stone);
    for (const [i, size] of [0.12, 0.17, 0.23].entries()) shape.blob([HOUSE.x + 0.58 + i * 0.09, HOUSE.h + 1.08 + i * 0.16, HOUSE.z - 0.26 - i * 0.03], size, { color: [0.92, 0.93, 0.95], material: 0.16 });
  } },
];

const garden = [
  { name: 'a stone path', at: [1.4, 2.4], build(shape) {
    for (let i = 0; i < 7; i++) shape.box([YARD.gate + ((i * 5) % 3 - 1) * 0.05, 0.015, 1.45 + i * 0.36], [0.42 + (i % 2) * 0.08, 0.03, 0.27], { ...stone, color: shade(COLOR.stone, 0.92 + (i % 3) * 0.08), radius: 0.014 });
  } },
  { name: 'steps to the door', at: [1.5, 1.9], build(shape) {
    shape.box([HOUSE.x, 0.03, HOUSE.z + HOUSE.d / 2 + 0.24], [0.66, 0.06, 0.36], { ...stone, radius: 0.01 });
    shape.box([HOUSE.x, 0.08, HOUSE.z + HOUSE.d / 2 + 0.16], [0.56, 0.06, 0.2], { ...stone, radius: 0.01 });
    for (const s of [-1, 1]) shape.box([HOUSE.x + s * 0.34, 0.42, HOUSE.z + HOUSE.d / 2 + 0.32], [0.045, 0.72, 0.045], white);
    shape.box([HOUSE.x, 0.8, HOUSE.z + HOUSE.d / 2 + 0.2], [0.84, 0.04, 0.42], { ...tiles });
  } },
  { name: 'the back fence', at: [2.2, 1.6], build: (shape) => addFence(shape, [YARD.left, YARD.back], [YARD.right, YARD.back]) },
  { name: 'the left fence', at: [-0.6, 2.5], build: (shape) => addFence(shape, [YARD.left, YARD.back], [YARD.left, YARD.front]) },
  { name: 'the right fence', at: [5.6, 2.0], build: (shape) => addFence(shape, [YARD.right, YARD.back], [YARD.right, YARD.front]) },
  { name: 'the front fence and a gate', at: [1.7, 3.2], build(shape) {
    addFence(shape, [YARD.left, YARD.front], [YARD.gate - 0.36, YARD.front]);
    addFence(shape, [YARD.gate + 0.36, YARD.front], [YARD.right, YARD.front]);
    for (const s of [-1, 1]) shape.box([YARD.gate + s * 0.36, 0.3, YARD.front], [0.09, 0.6, 0.09], darkWood);
    shape.box([YARD.gate, 0.24, YARD.front], [0.6, 0.05, 0.03], darkWood).box([YARD.gate, 0.4, YARD.front], [0.6, 0.05, 0.03], darkWood);
  } },
  { name: 'a mailbox', at: [2.1, 3.1], build(shape) {
    shape.box([1.62, 0.2, 3.72], [0.045, 0.4, 0.045], wood);
    shape.box([1.62, 0.46, 3.72], [0.17, 0.15, 0.28], { color: COLOR.steelBlue, material: 0.55, radius: 0.05 });
    shape.box([1.72, 0.54, 3.68], [0.02, 0.12, 0.05], { color: COLOR.beamOrange, material: 0.4 });
  } },
  { name: 'flower beds', at: [1.6, 2.1], build(shape) {
    for (const s of [-1, 1]) {
      const x = HOUSE.x + s * 0.68;
      shape.box([x, 0.05, 1.36], [0.6, 0.1, 0.22], { color: COLOR.soil, material: 0.08, radius: 0.02 });
      for (let i = 0; i < 5; i++) addFlower(shape, x - 0.22 + i * 0.11, 1.32 + (i % 2) * 0.08, [[0.92, 0.28, 0.40], [0.98, 0.82, 0.30], [0.62, 0.42, 0.86]][i % 3], 1.5);
    }
  } },
  { name: 'an apple tree', at: [2.3, 2.3], build: (shape) => addTree(shape, 2.75, 1.75, 0.78, { fruit: [0.84, 0.14, 0.10] }) },
  { name: 'a well', at: [0.2, 2.8], build(shape) {
    shape.cylinder([-0.45, 0.16, 2.65], 1, 0.25, 0.32, { ...stone, sides: 14 }).cylinder([-0.45, 0.325, 2.65], 1, 0.2, 0.02, { color: [0.12, 0.2, 0.28], material: 0.95, sides: 14 });
    for (const s of [-1, 1]) shape.box([-0.45 + s * 0.23, 0.45, 2.65], [0.04, 0.6, 0.04], darkWood);
    shape.gable([-0.45, 0.74, 2.65], [0.7, 0.22, 0.56], tiles);
    shape.cylinder([-0.45, 0.62, 2.65], 0, 0.035, 0.44, { ...wood, sides: 10 });
  } },
  { name: 'a bench', at: [2.1, 2.5], build(shape) {
    shape.box([2.72, 0.17, 2.35], [0.62, 0.035, 0.2], wood).box([2.72, 0.32, 2.26], [0.62, 0.12, 0.03], wood);
    for (const s of [-1, 1]) shape.box([2.72 + s * 0.26, 0.12, 2.33], [0.04, 0.34, 0.16], darkWood);
  } },
  { name: 'a lamp by the gate', at: [0.2, 3.2], build(shape) {
    shape.cylinder([0.28, 0.42, 3.66], 1, 0.022, 0.84, { color: COLOR.dark, material: 0.5, sides: 8 });
    shape.box([0.28, 0.9, 3.66], [0.14, 0.16, 0.14], { color: [1, 0.90, 0.60], material: SURFACE.GLOW, radius: 0.02 });
    shape.box([0.28, 1.0, 3.66], [0.18, 0.04, 0.18], { color: COLOR.dark, material: 0.5, radius: 0.01 });
  } },
];

const barnyard = [
  { name: 'a foundation for the barn', at: [4.2, 1.35], build: (shape) => shape.box([BARN.x, 0.04, BARN.z], [BARN.w + 0.1, 0.08, BARN.d + 0.1], { ...stone, radius: 0.01 }) },
  { name: 'the frame of the barn', at: [4.2, 1.35], build(shape) {
    for (const a of [-1, 0, 1]) for (const b of [-1, 1]) shape.box([BARN.x + (a * (BARN.w - 0.08)) / 2, BARN.h / 2, BARN.z + (b * (BARN.d - 0.08)) / 2], [0.08, BARN.h, 0.08], darkWood);
    for (const b of [-1, 1]) shape.box([BARN.x, BARN.h - 0.04, BARN.z + (b * (BARN.d - 0.08)) / 2], [BARN.w, 0.08, 0.08], darkWood);
    shape.box([BARN.x, BARN.h + BARN.roof - 0.06, BARN.z], [BARN.w, 0.07, 0.07], darkWood);
  } },
  { name: 'red barn walls', at: [4.2, 1.35], build(shape) {
    shape.box([BARN.x, BARN.h / 2 + 0.03, BARN.z], [BARN.w - 0.02, BARN.h - 0.06, BARN.d - 0.02], red);
    for (let i = 0; i <= 10; i++) shape.box([BARN.x - BARN.w / 2 + (i * BARN.w) / 10, BARN.h / 2 + 0.03, BARN.z + BARN.d / 2 - 0.005], [0.014, BARN.h - 0.06, 0.02], { ...red, color: shade(COLOR.barnRed, 0.75) });
    addGableEnds(shape, BARN, red);
  } },
  { name: 'the barn roof', at: [4.2, 1.35], build(shape) {
    const look = { color: [0.28, 0.30, 0.34], material: 0.3 };
    addRoofHalf(shape, BARN, 1, look);
    addRoofHalf(shape, BARN, -1, look);
  } },
  { name: 'barn doors', at: [4.2, 1.35], build(shape) {
    const z = BARN.z + BARN.d / 2 + 0.01;
    for (const s of [-1, 1]) {
      const x = BARN.x + s * 0.235;
      shape.box([x, 0.42, z], [0.45, 0.72, 0.04], { ...red, color: shade(COLOR.barnRed, 1.2) });
      for (const [dx, dy, w, h] of [[-0.2, 0, 0.045, 0.72], [0.2, 0, 0.045, 0.72], [0, 0.34, 0.45, 0.045], [0, -0.34, 0.45, 0.045], [0, 0, 0.45, 0.045]]) shape.box([x + dx, 0.42 + dy, z + 0.02], [w, h, 0.03], white);
    }
  } },
  { name: 'the first ring of the silo', at: [5.3, 1.4], build: (shape) => shape.cylinder([6.0, 0.4, 0.15], 1, 0.34, 0.8, { color: COLOR.steel, material: 0.62, sides: 24 }) },
  { name: 'the second ring of the silo', at: [5.3, 1.4], build(shape) {
    shape.cylinder([6.0, 1.2, 0.15], 1, 0.34, 0.8, { color: shade(COLOR.steel, 1.08), material: 0.62, sides: 24 });
    for (const y of [0.4, 0.8, 1.2]) shape.cylinder([6.0, y, 0.15], 1, 0.352, 0.03, { color: shade(COLOR.steel, 0.8), material: 0.5, sides: 24 });
  } },
  { name: 'a dome on the silo', at: [5.3, 1.4], build(shape) {
    shape.blob([6.0, 1.6, 0.15], [0.7, 0.62, 0.7], { color: COLOR.steelBlue, material: 0.6 });
    addLogo(shape, [6.0, 1.1, 0.5], 0.32);
  } },
  { name: 'a plowed field', at: [3.1, 2.8], build(shape) {
    shape.box([FIELD.x, 0.02, FIELD.z], [FIELD.w + 0.1, 0.04, FIELD.d + 0.1], { color: COLOR.soil, material: 0.08, radius: 0.015 });
    for (let i = 0; i < 6; i++) shape.box([FIELD.x, 0.05, FIELD.z - FIELD.d / 2 + 0.15 + i * 0.28], [FIELD.w, 0.07, 0.15], { color: shade(COLOR.soil, 1.35), material: 0.08, radius: 0.035 });
  } },
  { name: 'corn in the field', at: [3.1, 2.8], build(shape) {
    for (const row of [0, 1, 2]) addCropRow(shape, FIELD.z - FIELD.d / 2 + 0.15 + row * 0.28, (x, z, i) => {
      const h = 0.42 + ((i * 3 + row) % 4) * 0.04;
      shape.box([x, h / 2 + 0.06, z], [0.03, h, 0.03], { color: shade(COLOR.leaf, 1.2), material: 0.16 });
      for (const s of [-1, 1]) shape.triangle([x, 0.18, z], [x + s * 0.15, 0.34, z + 0.03], [x, 0.3, z], { color: COLOR.leaf, material: 0.2 }).triangle([x, 0.3, z], [x + s * 0.15, 0.34, z + 0.03], [x, 0.18, z], { color: COLOR.leaf, material: 0.2 });
      shape.blob([x + 0.03, h * 0.72 + 0.06, z + 0.03], [0.06, 0.15, 0.06], { color: COLOR.yellow, material: 0.3 });
    });
  } },
];

const airfield = [
  { name: 'a landing pad for the cube', at: [3.0, 0.75], build(shape) {
    shape.cylinder([2.75, 0.02, 0.72], 1, 0.46, 0.04, { color: [0.32, 0.34, 0.37], material: 0.3, sides: 30 });
    shape.ring([2.75, 0.045, 0.72], 0.34, 0.39, { color: COLOR.yellow, material: 0.4 });
  } },
  { name: 'a base for the windmill', at: [2.4, 0.3], build: (shape) => shape.cylinder([MILL.x, 0.12, MILL.z], 1, 0.48, 0.24, { ...stone, sides: 8 }) },
  { name: 'the windmill tower', at: [2.4, 0.3], build(shape) {
    for (let i = 0; i < 6; i++) shape.cylinder([MILL.x, 0.36 + i * 0.25, MILL.z], 1, 0.4 - i * 0.03, 0.26, { color: shade(COLOR.white, 1 - (i % 2) * 0.05), material: 0.14, sides: 8 });
    shape.box([MILL.x, 0.42, MILL.z + 0.38], [0.2, 0.36, 0.05], { ...darkWood });
    addWindow(shape, [MILL.x, 1.15, MILL.z + 0.32]);
  } },
  { name: 'a cap on the windmill', at: [2.4, 0.3], build(shape) {
    shape.blob([MILL.x, 1.86, MILL.z], [0.62, 0.5, 0.66], { color: COLOR.roofTile });
    shape.cylinder([MILL.x, 1.84, MILL.z + 0.36], 2, 0.05, 0.2, { ...darkWood, sides: 10 });
  } },
  { name: 'sails on the windmill', at: [2.4, 0.3], spins: { center: [MILL.x, 1.84, MILL.z + 0.45] }, build(shape) {
    shape.cylinder([0, 0, 0], 2, 0.08, 0.08, { color: COLOR.yellow, material: 0.4, sides: 12 });
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const long = (from, to, wide) => [dx ? Math.abs(to - from) : wide, dy ? Math.abs(to - from) : wide];
      const [w, h] = long(0.05, 0.98, 0.035);
      shape.box([dx * 0.5, dy * 0.5, 0], [w, h, 0.03], darkWood);
      const [cw, ch] = long(0.28, 0.96, 0.2);
      shape.box([dx * 0.62 - dy * 0.1, dy * 0.62 + dx * 0.1, 0.005], [cw, ch, 0.015], { color: COLOR.paper, material: 0.16 });
    }
  } },
  { name: 'solar panels on the barn', at: [4.2, 1.35], build(shape) {
    const slope = (BARN.roof + 0.14) / (BARN.d / 2 + 0.16);
    for (const i of [-1, 0, 1]) {
      const x = BARN.x + i * 0.52;
      const p = (dx, k) => { const z = 0.18 + k * 0.42; return [x + dx, BARN.h + BARN.roof - z * slope + 0.05, BARN.z + z]; };
      shape.quad(p(-0.23, 1), p(0.23, 1), p(0.23, 0), p(-0.23, 0), { color: [0.08, 0.14, 0.32], material: 0.95 });
      for (const k of [0, 0.5, 1]) shape.box(p(0, k), [0.47, 0.012, 0.014], { color: COLOR.steel, material: 0.6 });
      for (const dx of [-0.23, 0, 0.23]) shape.quad(p(dx - 0.008, 1).map((v, n) => v + (n === 1 ? 0.004 : 0)), p(dx + 0.008, 1).map((v, n) => v + (n === 1 ? 0.004 : 0)), p(dx + 0.008, 0).map((v, n) => v + (n === 1 ? 0.004 : 0)), p(dx - 0.008, 0).map((v, n) => v + (n === 1 ? 0.004 : 0)), { color: COLOR.steel, material: 0.6 });
    }
  } },
  { name: 'a weather vane', at: [4.2, 1.35], build(shape) {
    const x = BARN.x - 0.72, y = BARN.h + BARN.roof;
    shape.box([x, y + 0.18, BARN.z], [0.02, 0.36, 0.02], { color: COLOR.dark, material: 0.5 });
    shape.box([x, y + 0.36, BARN.z], [0.42, 0.02, 0.02], { color: COLOR.yellow, material: 0.7 });
    shape.triangle([x + 0.17, y + 0.43, BARN.z], [x + 0.17, y + 0.29, BARN.z], [x + 0.3, y + 0.36, BARN.z], { color: COLOR.yellow, material: 0.7 }).triangle([x + 0.3, y + 0.36, BARN.z], [x + 0.17, y + 0.29, BARN.z], [x + 0.17, y + 0.43, BARN.z], { color: COLOR.yellow, material: 0.7 });
  } },
  { name: 'a parcel locker', at: [2.2, 2.9], build(shape) {
    shape.box([2.3, 0.3, 3.62], [0.66, 0.6, 0.26], { color: COLOR.yellow, material: 0.45, radius: 0.015 });
    for (let i = 0; i < 6; i++) shape.box([2.3 + ((i % 3) - 1) * 0.2, 0.18 + Math.floor(i / 3) * 0.25, 3.755], [0.17, 0.21, 0.015], { color: shade(COLOR.yellow, 0.82), material: 0.5 });
  } },
  { name: 'a bird house', at: [3.4, 2.1], build(shape) {
    shape.box([3.25, 0.45, 2.75], [0.04, 0.9, 0.04], darkWood).box([3.25, 0.98, 2.75], [0.2, 0.22, 0.2], { color: COLOR.teal, material: 0.3 });
    shape.gable([3.25, 1.09, 2.75], [0.28, 0.14, 0.3], { ...tiles, along: 'z', ends: { color: COLOR.teal, material: 0.3 } });
    shape.cylinder([3.25, 0.99, 2.855], 2, 0.035, 0.015, { color: COLOR.dark, material: 0.2, sides: 12 });
  } },
  { name: 'a beacon on the silo', at: [5.3, 1.4], build(shape) {
    shape.cylinder([6.0, 2.0, 0.15], 1, 0.025, 0.3, { color: COLOR.dark, material: 0.5, sides: 8 });
    shape.blob([6.0, 2.2, 0.15], 0.15, { color: [1, 0.55, 0.12], material: SURFACE.GLOW });
  } },
];

const greenhouse = [
  { name: 'a brick base for the greenhouse', at: [0.1, 2.0], build(shape) {
    const { x, z, w, d } = GLASS;
    for (const s of [-1, 1]) {
      shape.box([x + (s * w) / 2, 0.1, z], [0.08, 0.2, d + 0.08], { color: COLOR.brick, material: SURFACE.BRICK });
      shape.box([x, 0.1, z + (s * d) / 2], [w, 0.2, 0.08], { color: COLOR.brick, material: SURFACE.BRICK });
    }
  } },
  { name: 'the frame of the greenhouse', at: [0.1, 2.0], build(shape) {
    const { x, z, w, d, h, roof } = GLASS;
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 4; i++) shape.box([x + (s * w) / 2, 0.2 + (h - 0.2) / 2, z - d / 2 + (i * d) / 4], [0.035, h - 0.2, 0.035], white);
      shape.box([x + (s * w) / 2, h, z], [0.04, 0.04, d + 0.04], white);
    }
    shape.box([x, h + roof, z], [0.04, 0.04, d + 0.04], white);
    for (let i = 0; i <= 4; i++) {
      for (const s of [-1, 1]) {
        const at = z - d / 2 + (i * d) / 4;
        const a = [x + (s * w) / 2, h, at], b = [x, h + roof, at];
        const t = 0.018;
        const corners = [[a[0], a[1] + 0.02, a[2] - t], [a[0], a[1] + 0.02, a[2] + t], [b[0], b[1] + 0.02, b[2] + t], [b[0], b[1] + 0.02, b[2] - t]];
        shape.quad(...corners, white).quad(...corners.reverse(), white);
      }
    }
  } },
  { name: 'glass in the greenhouse', at: [0.1, 2.0], build(shape) {
    // No see-through surfaces in this renderer, so the panes are narrow strips with gaps.
    const { x, z, w, d, h, roof } = GLASS;
    for (let i = 0; i < 4; i++) {
      const mid = z - d / 2 + ((i + 0.5) * d) / 4;
      for (const s of [-1, 1]) {
        shape.box([x + (s * w) / 2, 0.3, mid], [0.012, 0.18, d / 4 - 0.05], glass);
        const p = (k, dz) => [x + (s * w * (1 - k)) / 2, h + roof * k + 0.012, mid + dz];
        const corners = [p(0.55, d / 8 - 0.03), p(0.55, -d / 8 + 0.03), p(0.96, -d / 8 + 0.03), p(0.96, d / 8 - 0.03)];
        shape.quad(...(s > 0 ? corners : corners.reverse()), glass);
      }
    }
  } },
  { name: 'plants in the greenhouse', at: [0.1, 2.0], build(shape) {
    for (const s of [-1, 1]) {
      shape.box([GLASS.x + s * 0.27, 0.14, GLASS.z], [0.32, 0.16, GLASS.d - 0.2], { color: COLOR.soil, material: 0.08 });
      for (let i = 0; i < 6; i++) {
        const z = GLASS.z - GLASS.d / 2 + 0.24 + i * 0.245;
        shape.blob([GLASS.x + s * 0.27, 0.34, z], [0.24, 0.28, 0.22], { color: shade(COLOR.leaf, 0.9 + (i % 3) * 0.16) });
        if (i % 2) shape.blob([GLASS.x + s * 0.2, 0.4, z + 0.07], 0.07, { color: [0.86, 0.18, 0.12], material: 0.6 });
      }
    }
  } },
  { name: 'a pond', at: [-0.4, 3.3], build(shape) {
    const discs = [[-1.25, 3.1, 0.42], [-0.95, 2.95, 0.4], [-1.08, 3.24, 0.36]];
    for (const [x, z, r] of discs) shape.cylinder([x, 0.012, z], 1, r + 0.07, 0.024, { color: COLOR.stone, material: 0.14, sides: 26 });
    for (const [x, z, r] of discs) shape.cylinder([x, 0.02, z], 1, r, 0.028, { color: [0.20, 0.44, 0.60], material: 0.95, sides: 26 });
    for (const [x, z] of [[-1.62, 2.86], [-1.42, 3.5], [-0.62, 2.72]]) for (let i = 0; i < 4; i++) shape.box([x + i * 0.035, 0.16 + (i % 2) * 0.05, z + (i % 3) * 0.03], [0.012, 0.34, 0.012], { color: COLOR.leaf, material: 0.2 });
  } },
  { name: 'two ducks', at: [-0.4, 3.3], build(shape) {
    for (const [x, z, s] of [[-1.25, 3.1, 1], [-0.95, 2.92, -1]]) {
      shape.blob([x, 0.1, z], [0.2, 0.12, 0.13], white).blob([x + s * 0.08, 0.19, z], 0.09, white);
      shape.box([x + s * 0.135, 0.185, z], [0.05, 0.018, 0.035], { color: COLOR.beamOrange, material: 0.4 });
    }
  } },
  { name: 'an orchard', at: [3.0, 3.2], build(shape) {
    addTree(shape, 3.75, -1.1, 0.7, { fruit: [0.95, 0.72, 0.18] });
    addTree(shape, 6.25, 1.35, 0.6, { fruit: [0.84, 0.14, 0.10] });
    addTree(shape, -0.35, -1.15, 0.72, { fruit: [0.95, 0.72, 0.18] });
  } },
  { name: 'beehives', at: [1.9, 0.9], build(shape) {
    for (const [i, x] of [1.7, 2.0].entries()) {
      const color = i ? [0.96, 0.82, 0.45] : [0.72, 0.84, 0.88];
      shape.box([x, 0.08, -1.25], [0.24, 0.04, 0.24], darkWood);
      for (const y of [0.17, 0.3]) shape.box([x, y, -1.25], [0.22, 0.12, 0.22], { color, material: 0.2, radius: 0.008 });
      shape.box([x, 0.38, -1.25], [0.26, 0.03, 0.26], white);
    }
  } },
  { name: 'a farm cat and a flag', at: [1.9, 3.0], build(shape) {
    const fur = { color: [0.93, 0.92, 0.89], material: 0.16 };
    shape.blob([2.6, 0.27, 2.34], [0.24, 0.15, 0.14], fur).blob([2.47, 0.35, 2.37], 0.12, fur);
    for (const s of [-1, 1]) shape.triangle([2.47 + s * 0.05, 0.39, 2.39], [2.47 + s * 0.015, 0.4, 2.39], [2.47 + s * 0.045, 0.45, 2.385], fur).triangle([2.47 + s * 0.015, 0.4, 2.39], [2.47 + s * 0.05, 0.39, 2.39], [2.47 + s * 0.045, 0.45, 2.385], fur);
    shape.box([2.75, 0.24, 2.4], [0.16, 0.035, 0.035], { ...fur, radius: 0.015 });
    shape.cylinder([1.95, 0.95, 1.55], 1, 0.02, 1.9, { color: COLOR.white, material: 0.5, sides: 8 });
    shape.box([2.19, 1.72, 1.55], [0.46, 0.3, 0.015], { color: COLOR.teal, material: 0.2 });
    addLogo(shape, [2.19, 1.72, 1.558], 0.2, { color: COLOR.white });
  } },
];

export const parts = [...house, ...garden, ...barnyard, ...airfield, ...greenhouse];

/** What is there from the start: a meadow with some trees, waiting for someone to begin. */
export function meadow(shape) {
  for (const [x, z, size] of [[-2.9, -2.6, 1.3], [-1.2, -3.4, 1.1], [0.9, -3.1, 1.25], [4.2, -3.3, 1.3], [6.2, -2.8, 1.1], [8.2, -1.8, 1.4], [-3.6, 0.2, 1.2], [8.4, 1.4, 1.2], [-3.4, 3.0, 1.0]]) {
    addTree(shape, x, z, size, { color: shade(size > 1.2 ? COLOR.darkLeaf : COLOR.leaf, 1.05) });
  }
  addBush(shape, 2.6, -2.7, 0.6, COLOR.darkLeaf);
  addBush(shape, 7.6, 3.3, 0.55);
  for (const [x, z, s] of [[-2.6, 4.4, 0.34], [7.3, 4.5, 0.4], [3.4, 4.75, 0.24]]) shape.blob([x, s * 0.25, z], [s, s * 0.7, s * 0.8], { ...stone });
}

/** One flower in the meadow for every star beyond the first on each level. */
const PETALS = [[0.95, 0.94, 0.90], [0.92, 0.28, 0.40], [0.98, 0.82, 0.30], [0.62, 0.42, 0.86], [0.40, 0.58, 0.92]];
export const flowers = (count) => (shape) => {
  for (let i = 0; i < count; i++) {
    // Spread along the golden angle, and keep them outside the fence.
    const angle = i * 2.39996;
    const x = 2.45 + Math.cos(angle) * (4.75 + (i % 7) * 0.24);
    const z = 1.35 + Math.sin(angle) * (3.35 + (i % 5) * 0.28);
    addFlower(shape, x, z, PETALS[i % PETALS.length], 1.7);
  }
};
