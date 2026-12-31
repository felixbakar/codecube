import { COLOR, shade, SURFACE } from '../scene/materials.js';
import { addBush, addFlower, addTree } from '../scene/models/nature.js';
import { addLogo } from '../scene/models/logo.js';

/**
 * Every piece of the farm, by name. Coordinates are the farm's own, and the
 * same as on the start page. The levels in src/levels/farm.js decide which cell
 * the cube builds a piece from, and in which order.
 *
 * To add a piece: { name, build(shape) } in one of the lists. `name` ends the
 * sentence "You built …". With `spins`, the piece turns around that point.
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
const FIELD = { x: 5.0, z: 2.55, w: 2.5, d: 1.7 };
const WELL = { x: -0.45, z: 2.65 };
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

const CROP_ROWS = 6;
const PLANTED = [5, 6, 4]; // rows with corn in each part of the field
const cropRow = (row) => FIELD.z - FIELD.d / 2 + 0.15 + row * 0.28;
function addCorn(shape, x, z, i) {
  const h = 0.42 + ((i * 3) % 4) * 0.04;
  shape.box([x, h / 2 + 0.06, z], [0.03, h, 0.03], { color: shade(COLOR.leaf, 1.2), material: 0.16 });
  for (const s of [-1, 1]) shape.triangle([x, 0.18, z], [x + s * 0.15, 0.34, z + 0.03], [x, 0.3, z], { color: COLOR.leaf, material: 0.2 }).triangle([x, 0.3, z], [x + s * 0.15, 0.34, z + 0.03], [x, 0.18, z], { color: COLOR.leaf, material: 0.2 });
  shape.blob([x + 0.03, h * 0.72 + 0.06, z + 0.03], [0.06, 0.15, 0.06], { color: COLOR.yellow, material: 0.3 });
}

const house = [
  { name: 'the first pegs in the ground', build(shape) {
    const { x, z, w, d } = HOUSE;
    for (const a of [-1, 1]) for (const b of [-1, 1]) shape.box([x + a * (w / 2 + 0.12), 0.13, z + b * (d / 2 + 0.12)], [0.05, 0.26, 0.05], wood);
    for (const b of [-1, 1]) shape.box([x, 0.2, z + b * (d / 2 + 0.12)], [w + 0.24, 0.012, 0.012], { color: COLOR.beamOrange, material: 0.3 });
    for (const a of [-1, 1]) shape.box([x + a * (w / 2 + 0.12), 0.2, z], [0.012, 0.012, d + 0.24], { color: COLOR.beamOrange, material: 0.3 });
    shape.box([x, 0.006, z], [w + 0.1, 0.012, d + 0.1], { color: COLOR.dirt, material: 0.08 });
  } },
  { name: 'the foundation', build: (shape) => shape.box([HOUSE.x, 0.05, HOUSE.z], [HOUSE.w + 0.1, 0.1, HOUSE.d + 0.1], { ...stone, radius: 0.01 }) },
  { name: 'a wooden floor', build(shape) {
    for (let i = 0; i < 9; i++) shape.box([HOUSE.x, 0.11, HOUSE.z - HOUSE.d / 2 + 0.075 + i * 0.15], [HOUSE.w, 0.03, 0.14], { ...wood, color: shade(COLOR.wood, 0.9 + (i % 3) * 0.12) });
  } },
  { name: 'the back wall', build: (shape) => shape.box([HOUSE.x, HOUSE.h / 2 + 0.05, HOUSE.z - HOUSE.d / 2 + 0.03], [HOUSE.w, HOUSE.h - 0.1, 0.06], plaster) },
  { name: 'the left wall', build(shape) {
    shape.box([HOUSE.x - HOUSE.w / 2 + 0.03, HOUSE.h / 2 + 0.05, HOUSE.z], [0.06, HOUSE.h - 0.1, HOUSE.d], plaster);
  } },
  { name: 'the right wall', build(shape) {
    shape.box([HOUSE.x + HOUSE.w / 2 - 0.03, HOUSE.h / 2 + 0.05, HOUSE.z], [0.06, HOUSE.h - 0.1, HOUSE.d], plaster);
  } },
  { name: 'the front wall', build(shape) {
    const z = HOUSE.z + HOUSE.d / 2 - 0.03, y = HOUSE.h / 2 + 0.05, h = HOUSE.h - 0.1;
    for (const s of [-1, 1]) shape.box([HOUSE.x + s * 0.57, y, z], [0.76, h, 0.06], plaster);
    shape.box([HOUSE.x, HOUSE.h - 0.09, z], [0.4, 0.18, 0.06], plaster);
  } },
  { name: 'the roof beams', build(shape) {
    addGableEnds(shape, { ...HOUSE, w: HOUSE.w - 0.02 }, { ...plaster });
    shape.box([HOUSE.x, HOUSE.h + HOUSE.roof - 0.05, HOUSE.z], [HOUSE.w + 0.1, 0.06, 0.06], darkWood);
    for (const b of [-0.5, 0.5]) shape.box([HOUSE.x, HOUSE.h + HOUSE.roof / 2 - 0.04, HOUSE.z + b * HOUSE.d / 2], [HOUSE.w + 0.1, 0.05, 0.05], darkWood);
  } },
  { name: 'the back half of the roof', build: (shape) => addRoofHalf(shape, HOUSE, -1, tiles) },
  { name: 'the front half of the roof', build(shape) {
    addRoofHalf(shape, HOUSE, 1, tiles);
    shape.box([HOUSE.x, HOUSE.h + HOUSE.roof + 0.01, HOUSE.z], [HOUSE.w + 0.26, 0.06, 0.1], { ...tiles, color: shade(COLOR.roofTile, 0.75) });
  } },
  { name: 'a front door', build(shape) {
    const z = HOUSE.z + HOUSE.d / 2;
    shape.box([HOUSE.x, 0.42, z], [0.42, 0.7, 0.05], white).box([HOUSE.x, 0.41, z + 0.015], [0.34, 0.64, 0.05], { color: COLOR.teal, material: 0.5 });
    shape.blob([HOUSE.x + 0.12, 0.4, z + 0.05], 0.035, { color: COLOR.yellow, material: 0.8 });
    shape.box([HOUSE.x, 0.6, z + 0.03], [0.2, 0.12, 0.04], glass);
  } },
  { name: 'windows', build(shape) {
    const z = HOUSE.z + HOUSE.d / 2;
    for (const s of [-1, 1]) {
      addWindow(shape, [HOUSE.x + s * 0.57, 0.52, z]);
      addWindow(shape, [HOUSE.x + (s * HOUSE.w) / 2, 0.52, HOUSE.z], s);
    }
  } },
  { name: 'a chimney', build(shape) {
    shape.box([HOUSE.x + 0.55, HOUSE.h + 0.62, HOUSE.z - 0.24], [0.22, 0.62, 0.22], { color: COLOR.brick, material: SURFACE.BRICK });
    shape.box([HOUSE.x + 0.55, HOUSE.h + 0.94, HOUSE.z - 0.24], [0.27, 0.05, 0.27], stone);
    for (const [i, size] of [0.12, 0.17, 0.23].entries()) shape.blob([HOUSE.x + 0.58 + i * 0.09, HOUSE.h + 1.08 + i * 0.16, HOUSE.z - 0.26 - i * 0.03], size, { color: [0.92, 0.93, 0.95], material: 0.16 });
  } },
];

const garden = [
  ...Array.from({ length: 7 }, (_, i) => ({
    name: `path stone ${i + 1}`,
    build: (shape) => shape.box([YARD.gate + ((i * 5) % 3 - 1) * 0.05, 0.015, 1.45 + i * 0.36], [0.42 + (i % 2) * 0.08, 0.03, 0.27], { ...stone, color: shade(COLOR.stone, 0.92 + (i % 3) * 0.08), radius: 0.014 }),
  })),
  { name: 'steps to the door', build(shape) {
    shape.box([HOUSE.x, 0.03, HOUSE.z + HOUSE.d / 2 + 0.24], [0.66, 0.06, 0.36], { ...stone, radius: 0.01 });
    shape.box([HOUSE.x, 0.08, HOUSE.z + HOUSE.d / 2 + 0.16], [0.56, 0.06, 0.2], { ...stone, radius: 0.01 });
    for (const s of [-1, 1]) shape.box([HOUSE.x + s * 0.34, 0.42, HOUSE.z + HOUSE.d / 2 + 0.32], [0.045, 0.72, 0.045], white);
    shape.box([HOUSE.x, 0.8, HOUSE.z + HOUSE.d / 2 + 0.2], [0.84, 0.04, 0.42], { ...tiles });
  } },
  { name: 'the back fence', build: (shape) => addFence(shape, [YARD.left, YARD.back], [YARD.right, YARD.back]) },
  { name: 'the left fence', build: (shape) => addFence(shape, [YARD.left, YARD.back], [YARD.left, YARD.front]) },
  { name: 'the right fence', build: (shape) => addFence(shape, [YARD.right, YARD.back], [YARD.right, YARD.front]) },
  // One piece for each cell the cube stands in, see AREAS.front.
  { name: 'front fence 1', build: (shape) => addFence(shape, [YARD.left, YARD.front], [-0.85, YARD.front]) },
  { name: 'front fence 2', build: (shape) => addFence(shape, [-0.85, YARD.front], [0.15, YARD.front]) },
  { name: 'front fence 3', build(shape) {
    addFence(shape, [0.15, YARD.front], [YARD.gate - 0.36, YARD.front]);
    for (const s of [-1, 1]) shape.box([YARD.gate + s * 0.36, 0.3, YARD.front], [0.09, 0.6, 0.09], darkWood);
    shape.box([YARD.gate, 0.24, YARD.front], [0.6, 0.05, 0.03], darkWood).box([YARD.gate, 0.4, YARD.front], [0.6, 0.05, 0.03], darkWood);
  } },
  { name: 'front fence 4', build: (shape) => addFence(shape, [YARD.gate + 0.36, YARD.front], [2.15, YARD.front]) },
  { name: 'front fence 5', build: (shape) => addFence(shape, [2.15, YARD.front], [3.15, YARD.front]) },
  { name: 'front fence 6', build: (shape) => addFence(shape, [3.15, YARD.front], [YARD.right, YARD.front]) },
  { name: 'a mailbox', build(shape) {
    shape.box([1.62, 0.2, 3.72], [0.045, 0.4, 0.045], wood);
    shape.box([1.62, 0.46, 3.72], [0.17, 0.15, 0.28], { color: COLOR.steelBlue, material: 0.55, radius: 0.05 });
    shape.box([1.72, 0.54, 3.68], [0.02, 0.12, 0.05], { color: COLOR.beamOrange, material: 0.4 });
  } },
  { name: 'flower beds', build(shape) {
    for (const s of [-1, 1]) {
      const x = HOUSE.x + s * 0.68;
      shape.box([x, 0.05, 1.36], [0.6, 0.1, 0.22], { color: COLOR.soil, material: 0.08, radius: 0.02 });
      for (let i = 0; i < 5; i++) addFlower(shape, x - 0.22 + i * 0.11, 1.32 + (i % 2) * 0.08, [[0.92, 0.28, 0.40], [0.98, 0.82, 0.30], [0.62, 0.42, 0.86]][i % 3], 1.5);
    }
  } },
  { name: 'an apple tree', build: (shape) => addTree(shape, 2.42, 1.2, 0.74, { fruit: [0.84, 0.14, 0.10] }) },
  ...Array.from({ length: 4 }, (_, i) => ({
    name: `well stones ${i + 1}`,
    build: (shape) => shape.cylinder([WELL.x, 0.045 + i * 0.085, WELL.z], 1, 0.25 - (i % 2) * 0.012, 0.08, { ...stone, color: shade(COLOR.stone, 0.9 + (i % 2) * 0.14), sides: 14 }).cylinder([WELL.x, 0.09 + i * 0.085, WELL.z], 1, 0.19, 0.012, { color: [0.12, 0.2, 0.28], material: 0.95, sides: 14 }),
  })),
  { name: 'posts for the well', build(shape) {
    for (const s of [-1, 1]) shape.box([WELL.x + s * 0.23, 0.45, WELL.z], [0.04, 0.6, 0.04], darkWood);
    shape.cylinder([WELL.x, 0.62, WELL.z], 0, 0.035, 0.44, { ...wood, sides: 10 });
  } },
  { name: 'a roof on the well', build: (shape) => shape.gable([WELL.x, 0.74, WELL.z], [0.7, 0.22, 0.56], tiles) },
  { name: 'a bench', build(shape) {
    shape.box([2.72, 0.17, 2.35], [0.62, 0.035, 0.2], wood).box([2.72, 0.32, 2.26], [0.62, 0.12, 0.03], wood);
    for (const s of [-1, 1]) shape.box([2.72 + s * 0.26, 0.12, 2.33], [0.04, 0.34, 0.16], darkWood);
  } },
  { name: 'a lamp by the gate', build(shape) {
    shape.cylinder([0.28, 0.42, 3.66], 1, 0.022, 0.84, { color: COLOR.dark, material: 0.5, sides: 8 });
    shape.box([0.28, 0.9, 3.66], [0.14, 0.16, 0.14], { color: [1, 0.90, 0.60], material: SURFACE.GLOW, radius: 0.02 });
    shape.box([0.28, 1.0, 3.66], [0.18, 0.04, 0.18], { color: COLOR.dark, material: 0.5, radius: 0.01 });
  } },
];

const barnyard = [
  { name: 'a foundation for the barn', build: (shape) => shape.box([BARN.x, 0.04, BARN.z], [BARN.w + 0.1, 0.08, BARN.d + 0.1], { ...stone, radius: 0.01 }) },
  { name: 'the frame of the barn', build(shape) {
    for (const a of [-1, 0, 1]) for (const b of [-1, 1]) shape.box([BARN.x + (a * (BARN.w - 0.08)) / 2, BARN.h / 2, BARN.z + (b * (BARN.d - 0.08)) / 2], [0.08, BARN.h, 0.08], darkWood);
    for (const b of [-1, 1]) shape.box([BARN.x, BARN.h - 0.04, BARN.z + (b * (BARN.d - 0.08)) / 2], [BARN.w, 0.08, 0.08], darkWood);
    shape.box([BARN.x, BARN.h + BARN.roof - 0.06, BARN.z], [BARN.w, 0.07, 0.07], darkWood);
  } },
  { name: 'red barn walls', build(shape) {
    shape.box([BARN.x, BARN.h / 2 + 0.03, BARN.z], [BARN.w - 0.02, BARN.h - 0.06, BARN.d - 0.02], red);
    for (let i = 0; i <= 10; i++) shape.box([BARN.x - BARN.w / 2 + (i * BARN.w) / 10, BARN.h / 2 + 0.03, BARN.z + BARN.d / 2 - 0.005], [0.014, BARN.h - 0.06, 0.02], { ...red, color: shade(COLOR.barnRed, 0.75) });
    addGableEnds(shape, BARN, red);
  } },
  { name: 'the barn roof', build(shape) {
    const look = { color: [0.28, 0.30, 0.34], material: 0.3 };
    addRoofHalf(shape, BARN, 1, look);
    addRoofHalf(shape, BARN, -1, look);
  } },
  { name: 'barn doors', build(shape) {
    const z = BARN.z + BARN.d / 2 + 0.01;
    for (const s of [-1, 1]) {
      const x = BARN.x + s * 0.235;
      shape.box([x, 0.42, z], [0.45, 0.72, 0.04], { ...red, color: shade(COLOR.barnRed, 1.2) });
      for (const [dx, dy, w, h] of [[-0.2, 0, 0.045, 0.72], [0.2, 0, 0.045, 0.72], [0, 0.34, 0.45, 0.045], [0, -0.34, 0.45, 0.045], [0, 0, 0.45, 0.045]]) shape.box([x + dx, 0.42 + dy, z + 0.02], [w, h, 0.03], white);
    }
  } },
  { name: 'the first ring of the silo', build: (shape) => shape.cylinder([6.0, 0.4, 0.15], 1, 0.34, 0.8, { color: COLOR.steel, material: 0.62, sides: 24 }) },
  { name: 'the second ring of the silo', build(shape) {
    shape.cylinder([6.0, 1.2, 0.15], 1, 0.34, 0.8, { color: shade(COLOR.steel, 1.08), material: 0.62, sides: 24 });
    for (const y of [0.4, 0.8, 1.2]) shape.cylinder([6.0, y, 0.15], 1, 0.352, 0.03, { color: shade(COLOR.steel, 0.8), material: 0.5, sides: 24 });
  } },
  { name: 'a dome on the silo', build(shape) {
    shape.blob([6.0, 1.6, 0.15], [0.7, 0.62, 0.7], { color: COLOR.steelBlue, material: 0.6 });
    addLogo(shape, [6.0, 1.1, 0.5], 0.32);
  } },
  ...Array.from({ length: 3 }, (_, i) => ({
    name: `plowed field ${i + 1}`,
    build(shape) {
      const [w, x] = [FIELD.w / 3, FIELD.x + (i - 1) * (FIELD.w / 3)];
      shape.box([x, 0.02, FIELD.z], [w + (i === 1 ? 0 : 0.05), 0.04, FIELD.d + 0.1], { color: COLOR.soil, material: 0.08 });
      for (let row = 0; row < CROP_ROWS; row++) shape.box([x, 0.05, cropRow(row)], [w, 0.07, 0.15], { color: shade(COLOR.soil, 1.35), material: 0.08, radius: 0.035 });
    },
  })),
  // Corn 2-3 is the third row in the second part of the field.
  ...PLANTED.flatMap((rows, part) => Array.from({ length: rows }, (_, row) => {
    return { name: `corn ${part + 1}-${row + 1}`, build(shape) { for (let i = 0; i < 3; i++) addCorn(shape, FIELD.x - FIELD.w / 2 + 0.17 + (part * 3 + i) * 0.27, cropRow(row), part * 3 + i + row); } };
  })),
];

const airfield = [
  { name: 'a landing pad for the cube', build(shape) {
    shape.cylinder([2.75, 0.02, 0.72], 1, 0.46, 0.04, { color: [0.32, 0.34, 0.37], material: 0.3, sides: 30 });
    shape.ring([2.75, 0.045, 0.72], 0.34, 0.39, { color: COLOR.yellow, material: 0.4 });
  } },
  { name: 'a base for the windmill', build: (shape) => shape.cylinder([MILL.x, 0.12, MILL.z], 1, 0.48, 0.24, { ...stone, sides: 8 }) },
  { name: 'the windmill tower', build(shape) {
    for (let i = 0; i < 6; i++) shape.cylinder([MILL.x, 0.36 + i * 0.25, MILL.z], 1, 0.4 - i * 0.03, 0.26, { color: shade(COLOR.white, 1 - (i % 2) * 0.05), material: 0.14, sides: 8 });
    shape.box([MILL.x, 0.42, MILL.z + 0.38], [0.2, 0.36, 0.05], { ...darkWood });
    addWindow(shape, [MILL.x, 1.15, MILL.z + 0.32]);
  } },
  { name: 'a cap on the windmill', build(shape) {
    shape.blob([MILL.x, 1.86, MILL.z], [0.62, 0.5, 0.66], { color: COLOR.roofTile });
    shape.cylinder([MILL.x, 1.84, MILL.z + 0.36], 2, 0.05, 0.2, { ...darkWood, sides: 10 });
  } },
  { name: 'sails on the windmill', spins: { center: [MILL.x, 1.84, MILL.z + 0.45] }, build(shape) {
    shape.cylinder([0, 0, 0], 2, 0.08, 0.08, { color: COLOR.yellow, material: 0.4, sides: 12 });
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const long = (from, to, wide) => [dx ? Math.abs(to - from) : wide, dy ? Math.abs(to - from) : wide];
      const [w, h] = long(0.05, 0.98, 0.035);
      shape.box([dx * 0.5, dy * 0.5, 0], [w, h, 0.03], darkWood);
      const [cw, ch] = long(0.28, 0.96, 0.2);
      shape.box([dx * 0.62 - dy * 0.1, dy * 0.62 + dx * 0.1, 0.005], [cw, ch, 0.015], { color: COLOR.paper, material: 0.16 });
    }
  } },
  { name: 'solar panels on the barn', build(shape) {
    const slope = (BARN.roof + 0.14) / (BARN.d / 2 + 0.16);
    for (const i of [-1, 0, 1]) {
      const x = BARN.x + i * 0.52;
      const p = (dx, k) => { const z = 0.18 + k * 0.42; return [x + dx, BARN.h + BARN.roof - z * slope + 0.05, BARN.z + z]; };
      shape.quad(p(-0.23, 1), p(0.23, 1), p(0.23, 0), p(-0.23, 0), { color: [0.08, 0.14, 0.32], material: 0.95 });
      for (const k of [0, 0.5, 1]) shape.box(p(0, k), [0.47, 0.012, 0.014], { color: COLOR.steel, material: 0.6 });
      for (const dx of [-0.23, 0, 0.23]) shape.quad(p(dx - 0.008, 1).map((v, n) => v + (n === 1 ? 0.004 : 0)), p(dx + 0.008, 1).map((v, n) => v + (n === 1 ? 0.004 : 0)), p(dx + 0.008, 0).map((v, n) => v + (n === 1 ? 0.004 : 0)), p(dx - 0.008, 0).map((v, n) => v + (n === 1 ? 0.004 : 0)), { color: COLOR.steel, material: 0.6 });
    }
  } },
  { name: 'a weather vane', build(shape) {
    const x = BARN.x - 0.72, y = BARN.h + BARN.roof;
    shape.box([x, y + 0.18, BARN.z], [0.02, 0.36, 0.02], { color: COLOR.dark, material: 0.5 });
    shape.box([x, y + 0.36, BARN.z], [0.42, 0.02, 0.02], { color: COLOR.yellow, material: 0.7 });
    shape.triangle([x + 0.17, y + 0.43, BARN.z], [x + 0.17, y + 0.29, BARN.z], [x + 0.3, y + 0.36, BARN.z], { color: COLOR.yellow, material: 0.7 }).triangle([x + 0.3, y + 0.36, BARN.z], [x + 0.17, y + 0.29, BARN.z], [x + 0.17, y + 0.43, BARN.z], { color: COLOR.yellow, material: 0.7 });
  } },
  { name: 'a parcel locker', build(shape) {
    shape.box([2.3, 0.3, 3.62], [0.66, 0.6, 0.26], { color: COLOR.yellow, material: 0.45, radius: 0.015 });
    for (let i = 0; i < 6; i++) shape.box([2.3 + ((i % 3) - 1) * 0.2, 0.18 + Math.floor(i / 3) * 0.25, 3.755], [0.17, 0.21, 0.015], { color: shade(COLOR.yellow, 0.82), material: 0.5 });
  } },
  { name: 'a bird house', build(shape) {
    shape.box([3.25, 0.45, 2.75], [0.04, 0.9, 0.04], darkWood).box([3.25, 0.98, 2.75], [0.2, 0.22, 0.2], { color: COLOR.teal, material: 0.3 });
    shape.gable([3.25, 1.09, 2.75], [0.28, 0.14, 0.3], { ...tiles, along: 'z', ends: { color: COLOR.teal, material: 0.3 } });
    shape.cylinder([3.25, 0.99, 2.855], 2, 0.035, 0.015, { color: COLOR.dark, material: 0.2, sides: 12 });
  } },
  { name: 'a beacon on the silo', build(shape) {
    shape.cylinder([6.0, 2.0, 0.15], 1, 0.025, 0.3, { color: COLOR.dark, material: 0.5, sides: 8 });
    shape.blob([6.0, 2.2, 0.15], 0.15, { color: [1, 0.55, 0.12], material: SURFACE.GLOW });
  } },
];

const greenhouse = [
  { name: 'a brick base for the greenhouse', build(shape) {
    const { x, z, w, d } = GLASS;
    for (const s of [-1, 1]) {
      shape.box([x + (s * w) / 2, 0.1, z], [0.08, 0.2, d + 0.08], { color: COLOR.brick, material: SURFACE.BRICK });
      shape.box([x, 0.1, z + (s * d) / 2], [w, 0.2, 0.08], { color: COLOR.brick, material: SURFACE.BRICK });
    }
  } },
  { name: 'the frame of the greenhouse', build(shape) {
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
  { name: 'glass in the greenhouse', build(shape) {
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
  { name: 'plants in the greenhouse', build(shape) {
    for (const s of [-1, 1]) {
      shape.box([GLASS.x + s * 0.27, 0.14, GLASS.z], [0.32, 0.16, GLASS.d - 0.2], { color: COLOR.soil, material: 0.08 });
      for (let i = 0; i < 6; i++) {
        const z = GLASS.z - GLASS.d / 2 + 0.24 + i * 0.245;
        shape.blob([GLASS.x + s * 0.27, 0.34, z], [0.24, 0.28, 0.22], { color: shade(COLOR.leaf, 0.9 + (i % 3) * 0.16) });
        if (i % 2) shape.blob([GLASS.x + s * 0.2, 0.4, z + 0.07], 0.07, { color: [0.86, 0.18, 0.12], material: 0.6 });
      }
    }
  } },
  { name: 'a pond', build(shape) {
    const discs = [[-1.25, 3.1, 0.42], [-0.95, 2.95, 0.4], [-1.08, 3.24, 0.36]];
    for (const [x, z, r] of discs) shape.cylinder([x, 0.012, z], 1, r + 0.07, 0.024, { color: COLOR.stone, material: 0.14, sides: 26 });
    for (const [x, z, r] of discs) shape.cylinder([x, 0.02, z], 1, r, 0.028, { color: [0.20, 0.44, 0.60], material: 0.95, sides: 26 });
    for (const [x, z] of [[-1.62, 2.86], [-1.42, 3.5], [-0.62, 2.72]]) for (let i = 0; i < 4; i++) shape.box([x + i * 0.035, 0.16 + (i % 2) * 0.05, z + (i % 3) * 0.03], [0.012, 0.34, 0.012], { color: COLOR.leaf, material: 0.2 });
  } },
  { name: 'two ducks', build(shape) {
    for (const [x, z, s] of [[-1.25, 3.1, 1], [-0.95, 2.92, -1]]) {
      shape.blob([x, 0.1, z], [0.2, 0.12, 0.13], white).blob([x + s * 0.08, 0.19, z], 0.09, white);
      shape.box([x + s * 0.135, 0.185, z], [0.05, 0.018, 0.035], { color: COLOR.beamOrange, material: 0.4 });
    }
  } },
  { name: 'an orchard', build(shape) {
    addTree(shape, 3.75, -1.1, 0.7, { fruit: [0.95, 0.72, 0.18] });
    addTree(shape, 6.25, 1.35, 0.6, { fruit: [0.84, 0.14, 0.10] });
    addTree(shape, -0.35, -1.15, 0.72, { fruit: [0.95, 0.72, 0.18] });
  } },
  { name: 'beehives', build(shape) {
    for (const [i, x] of [1.7, 2.0].entries()) {
      const color = i ? [0.96, 0.82, 0.45] : [0.72, 0.84, 0.88];
      shape.box([x, 0.08, -1.25], [0.24, 0.04, 0.24], darkWood);
      for (const y of [0.17, 0.3]) shape.box([x, y, -1.25], [0.22, 0.12, 0.22], { color, material: 0.2, radius: 0.008 });
      shape.box([x, 0.38, -1.25], [0.26, 0.03, 0.26], white);
    }
  } },
  { name: 'a farm cat', build(shape) {
    const fur = { color: [0.93, 0.92, 0.89], material: 0.16 };
    shape.blob([2.6, 0.27, 2.34], [0.24, 0.15, 0.14], fur).blob([2.47, 0.35, 2.37], 0.12, fur);
    for (const s of [-1, 1]) shape.triangle([2.47 + s * 0.05, 0.39, 2.39], [2.47 + s * 0.015, 0.4, 2.39], [2.47 + s * 0.045, 0.45, 2.385], fur).triangle([2.47 + s * 0.015, 0.4, 2.39], [2.47 + s * 0.05, 0.39, 2.39], [2.47 + s * 0.045, 0.45, 2.385], fur);
    shape.box([2.75, 0.24, 2.4], [0.16, 0.035, 0.035], { ...fur, radius: 0.015 });
  } },
  { name: 'a flag', build(shape) {
    shape.cylinder([1.95, 0.95, 1.55], 1, 0.02, 1.9, { color: COLOR.white, material: 0.5, sides: 8 });
    shape.box([2.19, 1.72, 1.55], [0.46, 0.3, 0.015], { color: COLOR.teal, material: 0.2 });
    addLogo(shape, [2.19, 1.72, 1.558], 0.2, { color: COLOR.white });
  } },
];

// --- On the other side of the road -------------------------------------------------
const PASTURE = { left: -2.2, right: 2.2, back: 4.95, front: 7.3 };
const GARAGE = { x: 5.7, z: 5.75, w: 1.9, d: 1.3, h: 0.95 };
const TRACTOR = { x: 3.75, z: 5.75 };
const wool = { color: [0.94, 0.93, 0.89], material: 0.08 };
const black = { color: [0.12, 0.12, 0.13], material: 0.15 };

/** `turn` is 1 when the animal looks to the right. */
function addSheep(shape, x, z, turn = 1) {
  shape.blob([x, 0.24, z], [0.36, 0.25, 0.25], wool).blob([x - turn * 0.06, 0.33, z], [0.22, 0.14, 0.2], wool);
  shape.blob([x + turn * 0.21, 0.29, z], [0.15, 0.13, 0.12], black).blob([x + turn * 0.17, 0.36, z], [0.12, 0.08, 0.12], wool);
  for (const s of [-1, 1]) shape.box([x + turn * 0.17, 0.31, z + s * 0.08], [0.05, 0.025, 0.06], black);
  for (const a of [-1, 1]) for (const b of [-1, 1]) shape.box([x + a * 0.1, 0.07, z + b * 0.07], [0.035, 0.15, 0.035], black);
}

function addWheel(shape, x, z, radius, width) {
  shape.cylinder([x, radius, z], 2, radius, width, { color: COLOR.rubber, material: 0.2, sides: 24 });
  for (const s of [-1, 1]) shape.cylinder([x, radius, z + s * (width / 2 + 0.004)], 2, radius * 0.55, 0.01, { color: COLOR.yellow, material: 0.5, sides: 18 });
}

const pasture = [
  // Road 0 is there from the start. The others are one cell long, see AREAS.pasture.
  ...[[-6.2, -1.2], [-1.2, -0.2], [-0.2, 0.8], [0.8, 1.8], [1.8, 2.8], [2.8, 10.8]].map(([from, to], i) => ({
    name: `road ${i}`,
    build(shape) {
      const [x, length] = [(from + to) / 2, to - from];
      shape.box([x, 0.006, 4.42], [length, 0.012, 0.62], { color: [0.60, 0.55, 0.46], material: 0.08 });
      for (const z of [4.27, 4.57]) shape.box([x, 0.014, z], [length, 0.004, 0.1], { color: [0.50, 0.45, 0.37], material: 0.08 });
      for (let u = from + 0.2; u < to; u += 0.61) shape.blob([u, 0.012, 4.42 + (Math.round(u * 3) % 2 ? 0.34 : -0.34)], [0.12, 0.05, 0.08], stone);
    },
  })),
  { name: 'a signpost', build(shape) {
    shape.box([2.55, 0.36, 4.86], [0.06, 0.72, 0.06], darkWood);
    for (const [y, dx, color] of [[0.62, 0.08, COLOR.wood], [0.47, -0.08, shade(COLOR.wood, 1.2)]]) shape.box([2.55 + dx, y, 4.9], [0.46, 0.11, 0.025], { color, material: 0.1, radius: 0.01 });
  } },
  ...[[PASTURE.left, -1.2], [-1.2, -0.2], [-0.2, 0.8], [0.8, PASTURE.right]].map(([from, to], i) => ({ name: `pasture fence ${i + 1}`, build: (shape) => addFence(shape, [from, PASTURE.back], [to, PASTURE.back]) })),
  { name: 'the left side of the pasture', build: (shape) => addFence(shape, [PASTURE.left, PASTURE.back], [PASTURE.left, PASTURE.front]) },
  { name: 'the right side of the pasture', build: (shape) => addFence(shape, [PASTURE.right, PASTURE.back], [PASTURE.right, PASTURE.front]) },
  { name: 'the far side of the pasture', build: (shape) => addFence(shape, [PASTURE.left, PASTURE.front], [PASTURE.right, PASTURE.front]) },
  { name: 'a shelter for the animals', build(shape) {
    const [x, z] = [-1.4, 5.55];
    for (const a of [-1, 1]) for (const b of [-1, 1]) shape.box([x + a * 0.5, 0.3, z + b * 0.3], [0.06, 0.6, 0.06], darkWood);
    shape.box([x, 0.3, z - 0.31], [1.0, 0.56, 0.04], red).box([x - 0.51, 0.3, z], [0.04, 0.56, 0.6], red);
    shape.gable([x, 0.6, z], [1.24, 0.3, 0.86], { color: COLOR.roofTile, material: 0.18, ends: red });
    shape.box([x, 0.03, z], [0.9, 0.06, 0.52], { color: [0.86, 0.70, 0.34], material: 0.08 });
  } },
  { name: 'hay bales', build(shape) {
    const hay = { color: [0.88, 0.71, 0.33], material: 0.08, sides: 22 };
    for (const [x, y, z] of [[1.7, 0.17, 5.35], [1.7, 0.17, 5.72], [1.72, 0.47, 5.53]]) {
      shape.cylinder([x, y, z], 0, 0.17, 0.34, hay);
      for (const s of [-1, 1]) shape.cylinder([x + s * 0.172, y, z], 0, 0.09, 0.004, { ...hay, color: [0.74, 0.57, 0.24] });
    }
  } },
  { name: 'a water trough', build(shape) {
    shape.box([1.5, 0.12, 6.75], [0.74, 0.2, 0.3], { color: COLOR.steel, material: 0.6, radius: 0.02 });
    shape.box([1.5, 0.215, 6.75], [0.66, 0.02, 0.22], { color: [0.24, 0.50, 0.66], material: 0.95 });
  } },
  { name: 'the first sheep', build: (shape) => addSheep(shape, 0.05, 6.35) },
  { name: 'two more sheep', build(shape) {
    addSheep(shape, -0.75, 6.85, -1);
    addSheep(shape, 0.45, 6.95, 1);
  } },
  { name: 'a cow', build(shape) {
    const [x, z] = [-1.45, 6.5];
    const hide = { color: [0.93, 0.91, 0.87], material: 0.16 };
    shape.blob([x, 0.36, z], [0.62, 0.34, 0.3], hide);
    for (const [dx, y, dz, s] of [[-0.12, 0.45, 0.08, 0.17], [0.13, 0.4, 0.1, 0.14], [0.05, 0.5, -0.04, 0.13], [-0.22, 0.34, 0.09, 0.12]]) shape.blob([x + dx, y, z + dz], [s, s * 0.8, 0.12], black);
    shape.blob([x + 0.37, 0.48, z], [0.22, 0.2, 0.18], hide).blob([x + 0.46, 0.43, z], [0.12, 0.11, 0.14], { color: [0.90, 0.62, 0.58], material: 0.2 });
    for (const s of [-1, 1]) {
      shape.box([x + 0.33, 0.6, z + s * 0.07], [0.03, 0.07, 0.03], { color: [0.86, 0.80, 0.66], material: 0.4 });
      shape.box([x + 0.32, 0.53, z + s * 0.12], [0.05, 0.04, 0.09], black);
      for (const a of [-0.2, 0.2]) shape.box([x + a, 0.12, z + s * 0.09], [0.06, 0.26, 0.06], hide);
    }
  } },
  ...[[-1.75, 6.95], [-0.45, 5.4], [0.55, 5.35]].map(([x, z], k) => ({
    name: `clover ${k + 1}`,
    build(shape) { for (let i = 0; i < 9; i++) addFlower(shape, x + Math.cos(i * 2.4) * 0.06 * Math.sqrt(i) * 1.6, z + Math.sin(i * 2.4) * 0.06 * Math.sqrt(i) * 1.6, [[0.93, 0.62, 0.78], [0.95, 0.94, 0.90]][i % 2], 1.1); },
  })),
  { name: 'a feeder', build(shape) {
    shape.box([-0.62, 0.17, 5.75], [0.5, 0.12, 0.2], wood).box([-0.62, 0.24, 5.75], [0.44, 0.05, 0.15], { color: [0.88, 0.71, 0.33], material: 0.08 });
    for (const s of [-1, 1]) shape.box([-0.62 + s * 0.2, 0.06, 5.75], [0.04, 0.13, 0.18], darkWood);
  } },
  { name: 'a sheepdog', build(shape) {
    const [x, z] = [1.45, 4.62];
    const brown = { color: [0.52, 0.32, 0.18], material: 0.12 };
    shape.blob([x, 0.13, z], [0.17, 0.24, 0.16], brown).blob([x + 0.02, 0.15, z + 0.05], [0.1, 0.17, 0.1], wool);
    shape.blob([x + 0.02, 0.29, z + 0.02], [0.15, 0.13, 0.14], brown).blob([x + 0.04, 0.27, z + 0.09], [0.08, 0.06, 0.08], wool);
    for (const s of [-1, 1]) shape.blob([x + 0.02 + s * 0.07, 0.33, z], [0.05, 0.09, 0.05], { color: [0.34, 0.20, 0.11], material: 0.12 });
  } },
];

const workshop = [
  { name: 'a floor for the garage', build: (shape) => shape.box([GARAGE.x, 0.03, GARAGE.z], [GARAGE.w + 0.2, 0.06, GARAGE.d + 0.2], stone) },
  { name: 'garage walls', build(shape) {
    const { x, z, w, d, h } = GARAGE;
    const wall = { color: [0.36, 0.54, 0.62], material: 0.14 };
    shape.box([x, h / 2 + 0.06, z - d / 2], [w, h, 0.06], wall);
    for (const s of [-1, 1]) shape.box([x + (s * w) / 2, h / 2 + 0.06, z], [0.06, h, d], wall);
  } },
  { name: 'a roof on the garage', build(shape) {
    const { x, z, w, d, h } = GARAGE;
    shape.box([x, h + 0.1, z], [w + 0.24, 0.08, d + 0.24], { color: [0.24, 0.27, 0.31], material: 0.3, radius: 0.02 });
    shape.box([x, h - 0.02, z + d / 2 + 0.02], [w, 0.16, 0.04], { color: COLOR.white, material: 0.3 });
  } },
  { name: 'a workbench', build(shape) {
    const [x, z] = [GARAGE.x + 0.25, GARAGE.z - 0.35];
    shape.box([x, 0.42, z], [1.1, 0.05, 0.4], { color: COLOR.wood, material: 0.14 });
    for (const a of [-1, 1]) shape.box([x + a * 0.48, 0.23, z], [0.06, 0.34, 0.34], darkWood);
    shape.box([x - 0.3, 0.52, z], [0.24, 0.14, 0.16], { color: [0.80, 0.16, 0.12], material: 0.5, radius: 0.02 });
    shape.box([x + 0.22, 0.47, z + 0.04], [0.26, 0.03, 0.05], { color: COLOR.steel, material: 0.7 });
    for (let i = 0; i < 5; i++) shape.box([x - 0.4 + i * 0.2, 0.78, z - 0.24], [0.035, 0.16 + (i % 2) * 0.06, 0.02], { color: i % 2 ? COLOR.beamOrange : COLOR.steel, material: 0.6 });
  } },
  { name: 'a tractor, still without wheels', build(shape) {
    const { x, z } = TRACTOR;
    const green = { color: [0.16, 0.50, 0.20], material: 0.6, radius: 0.03 };
    shape.box([x + 0.2, 0.36, z], [0.56, 0.24, 0.28], green).box([x - 0.24, 0.34, z], [0.36, 0.2, 0.4], green);
    shape.box([x - 0.24, 0.66, z], [0.34, 0.42, 0.36], { ...glass, radius: 0.02 }).box([x - 0.24, 0.89, z], [0.42, 0.05, 0.44], green);
    shape.cylinder([x + 0.26, 0.6, z + 0.07], 1, 0.022, 0.28, { color: COLOR.dark, material: 0.5, sides: 10 });
    for (const s of [-1, 1]) shape.box([x + 0.485, 0.4, z + s * 0.09], [0.01, 0.06, 0.06], { color: [1, 0.93, 0.62], material: SURFACE.GLOW });
  } },
  { name: 'wheels on the tractor', build(shape) {
    const { x, z } = TRACTOR;
    for (const s of [-1, 1]) { addWheel(shape, x - 0.24, z + s * 0.28, 0.27, 0.14); addWheel(shape, x + 0.34, z + s * 0.2, 0.15, 0.1); }
  } },
  { name: 'a trailer', build(shape) {
    const { x, z } = TRACTOR;
    shape.box([x - 0.56, 0.2, z], [0.3, 0.04, 0.05], { color: COLOR.dark, material: 0.5 });
    shape.box([x - 1.02, 0.26, z], [0.72, 0.06, 0.52], darkWood);
    for (const s of [-1, 1]) {
      shape.box([x - 1.02, 0.36, z + s * 0.25], [0.72, 0.15, 0.03], wood).box([x - 1.02 + s * 0.35, 0.36, z], [0.03, 0.15, 0.5], wood);
      addWheel(shape, x - 1.02, z + s * 0.3, 0.14, 0.07);
    }
  } },
  { name: 'pumpkins on the trailer', build(shape) {
    const { x, z } = TRACTOR;
    for (const [dx, dz, size] of [[-1.22, -0.1, 0.24], [-1.0, 0.09, 0.26], [-0.82, -0.09, 0.22], [-1.2, 0.13, 0.18]]) {
      shape.blob([x + dx, 0.29 + size * 0.38, z + dz], [size, size * 0.8, size], { color: [0.92, 0.48, 0.10], material: 0.3 });
      shape.box([x + dx, 0.29 + size * 0.84, z + dz], [0.025, 0.05, 0.025], { color: COLOR.darkLeaf, material: 0.1 });
    }
  } },
  { name: 'lamps along the road', build(shape) {
    for (const x of [-1.4, 3.1, 6.4]) {
      shape.box([x, 0.45, 4.02 + 0.12], [0.045, 0.9, 0.045], { color: COLOR.dark, material: 0.5 });
      shape.box([x, 0.9, 4.24], [0.045, 0.04, 0.26], { color: COLOR.dark, material: 0.5 });
      shape.box([x, 0.875, 4.34], [0.1, 0.03, 0.12], { color: [1, 0.90, 0.60], material: SURFACE.GLOW });
    }
  } },
  { name: 'a scarecrow', build(shape) {
    const [x, z] = [5.55, 2.95];
    shape.box([x, 0.4, z], [0.045, 0.8, 0.045], darkWood).box([x, 0.58, z], [0.62, 0.04, 0.04], darkWood);
    shape.box([x, 0.52, z], [0.24, 0.28, 0.12], { color: [0.72, 0.22, 0.18], material: 0.1, radius: 0.03 });
    for (const s of [-1, 1]) shape.box([x + s * 0.2, 0.58, z], [0.2, 0.09, 0.09], { color: [0.72, 0.22, 0.18], material: 0.1, radius: 0.03 });
    shape.blob([x, 0.76, z], [0.17, 0.17, 0.16], { color: [0.90, 0.76, 0.46], material: 0.08 });
    shape.cylinder([x, 0.84, z], 1, 0.15, 0.02, { color: [0.60, 0.44, 0.20], material: 0.08 }).cylinder([x, 0.89, z], 1, 0.08, 0.1, { color: [0.60, 0.44, 0.20], material: 0.08 });
  } },
  { name: 'a basket with sandbags', build(shape) {
    const [x, z] = [-2.75, -0.9];
    shape.box([x, 0.2, z], [0.42, 0.34, 0.42], { color: [0.58, 0.40, 0.22], material: 0.1, radius: 0.03 });
    shape.box([x, 0.38, z], [0.46, 0.05, 0.46], darkWood);
    for (const s of [-1, 1]) shape.blob([x + s * 0.24, 0.2, z + 0.12], [0.1, 0.16, 0.1], { color: [0.80, 0.72, 0.54], material: 0.08 });
  } },
  { name: 'a hot-air balloon', build(shape) {
    const [x, z] = [-2.75, -0.9];
    for (const a of [-1, 1]) for (const b of [-1, 1]) shape.box([x + a * 0.19, 0.62, z + b * 0.19], [0.015, 0.5, 0.015], black);
    // Rings from the opening at the bottom to the top, with a stripe for every slice.
    const outline = [[0.86, 0.22], [1.1, 0.48], [1.4, 0.72], [1.75, 0.82], [2.1, 0.74], [2.36, 0.48], [2.5, 0.02]];
    const slices = 16;
    const point = (i, [y, r]) => { const a = (i / slices) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
    for (let i = 0; i < slices; i++) {
      const color = [COLOR.teal, COLOR.white, COLOR.beamOrange, COLOR.white][i % 4];
      for (let k = 0; k < outline.length - 1; k++) shape.quad(point(i, outline[k]), point(i, outline[k + 1]), point(i + 1, outline[k + 1]), point(i + 1, outline[k]), { color, material: 0.2 });
    }
  } },
];

// --- Evenings by the fire, and something big behind the fence ---------------------------
const FIRE = { x: -2.75, z: 1.75 };
const ROCKET = { x: 7.6, z: 0.75 };
const hull = { color: [0.93, 0.94, 0.95], material: 0.6, sides: 26 };

const project = [
  { name: 'a stack of firewood', build(shape) {
    for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - (row % 2); i++) {
      const at = [2.16, 0.06 + row * 0.095, 0.2 + (row % 2) * 0.055 + i * 0.11];
      shape.cylinder(at, 0, 0.052, 0.36, { color: COLOR.bark, material: 0.08, sides: 10 });
      shape.cylinder([at[0] + 0.182, at[1], at[2]], 0, 0.04, 0.004, { color: [0.86, 0.68, 0.44], material: 0.08, sides: 10 });
    }
  } },
  { name: 'a fire pit', build(shape) {
    const { x, z } = FIRE;
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; shape.blob([x + Math.cos(a) * 0.23, 0.05, z + Math.sin(a) * 0.23], [0.15, 0.13, 0.13], stone); }
    for (const s of [-1, 1]) shape.box([x, 0.08, z + s * 0.03], [0.26, 0.05, 0.05], darkWood);
    for (const [dx, y, dz, size, color] of [[0, 0.18, 0, 0.17, [1, 0.42, 0.08]], [-0.06, 0.15, 0.04, 0.11, [1, 0.66, 0.14]], [0.06, 0.16, 0.03, 0.12, [1, 0.62, 0.12]], [0.01, 0.27, 0.01, 0.09, [1, 0.80, 0.26]]]) shape.blob([x + dx, y, z + dz], [size, size * 1.5, size], { color, material: SURFACE.GLOW });
  } },
  { name: 'logs to sit on', build(shape) {
    const { x, z } = FIRE;
    for (const s of [-1, 1]) shape.cylinder([x + s * 0.52, 0.09, z], 2, 0.09, 0.5, { color: COLOR.bark, material: 0.08, sides: 14 });
    shape.cylinder([x, 0.09, z + 0.5], 0, 0.09, 0.5, { color: COLOR.bark, material: 0.08, sides: 14 });
  } },
  ...[[0, 10], [10, 16], [16, 31]].map(([first, end], k) => ({
    name: `fence lights ${k + 1}`,
    build(shape) {
      const colors = [[1, 0.86, 0.5], [1, 0.42, 0.34], [0.5, 1, 0.6], [0.5, 0.72, 1]];
      for (let i = first; i < end; i++) {
        const x = YARD.left + ((YARD.right - YARD.left) * i) / 30;
        shape.blob([x, 0.46 - Math.abs(Math.sin((i / 5) * Math.PI)) * 0.07, YARD.front + 0.03], 0.075, { color: colors[i % 4], material: SURFACE.GLOW });
      }
    },
  })),
  { name: 'a weather station', build(shape) {
    const [x, z] = [GARAGE.x + 0.7, GARAGE.z - 0.3];
    shape.cylinder([x, 1.35, z], 1, 0.018, 0.5, { color: COLOR.white, material: 0.4, sides: 8 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; shape.box([x + Math.cos(a) * 0.06, 1.6, z + Math.sin(a) * 0.06], [0.12, 0.014, 0.014], black).blob([x + Math.cos(a) * 0.13, 1.6, z + Math.sin(a) * 0.13], 0.08, black); }
    shape.box([x, 1.36, z + 0.05], [0.16, 0.14, 0.1], { color: COLOR.white, material: 0.4, radius: 0.02 });
    shape.box([x, 1.36, z + 0.102], [0.1, 0.07, 0.006], { color: [0.4, 1, 0.6], material: SURFACE.GLOW });
  } },
  { name: 'a dish that listens to space', build(shape) {
    const [x, y, z] = [GARAGE.x - 0.5, 1.38, GARAGE.z - 0.1];
    shape.cylinder([x, y - 0.16, z], 1, 0.03, 0.2, { color: COLOR.steel, material: 0.6, sides: 10 });
    // Rings of a bowl that looks up and to the left.
    const point = (r, a) => { const u = Math.cos(a) * r, v = Math.sin(a) * r, d = r * r * 1.5; return [x + u * 0.8 - d * 0.6 + 0.1, y + v * 0.7 + d * 0.7 + 0.05, z + v * 0.7 + u * 0.3]; };
    for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) {
      const [r1, r2] = [k * 0.13 + 0.001, (k + 1) * 0.13];
      const [a, b] = [(i / 14) * Math.PI * 2, ((i + 1) / 14) * Math.PI * 2];
      shape.quad(point(r1, a), point(r2, a), point(r2, b), point(r1, b), { color: COLOR.white, material: 0.3 });
    }
    shape.blob([x - 0.08, y + 0.24, z + 0.02], 0.06, red);
  } },
  { name: 'a hole for the launch pad', build: (shape) => shape.cylinder([ROCKET.x, 0.008, ROCKET.z], 1, 0.68, 0.016, { color: COLOR.dirt, material: 0.08, sides: 30 }) },
  { name: 'a deeper hole', build: (shape) => shape.cylinder([ROCKET.x, 0.012, ROCKET.z], 1, 0.6, 0.022, { color: shade(COLOR.dirt, 0.72), material: 0.08, sides: 30 }) },
  { name: 'an even deeper hole', build: (shape) => shape.cylinder([ROCKET.x, 0.016, ROCKET.z], 1, 0.5, 0.028, { color: shade(COLOR.dirt, 0.5), material: 0.08, sides: 30 }) },
  { name: 'a launch pad', build(shape) {
    const { x, z } = ROCKET;
    shape.cylinder([x, 0.04, z], 1, 0.62, 0.08, { ...stone, sides: 30 });
    shape.ring([x, 0.084, z], 0.42, 0.5, { color: COLOR.yellow, material: 0.3 });
    for (const a of [0.8, 2.4, 3.9, 5.5]) shape.box([x + Math.cos(a) * 0.55, 0.12, z + Math.sin(a) * 0.55], [0.06, 0.08, 0.06], { color: [1, 0.3, 0.2], material: SURFACE.GLOW });
  } },
  { name: 'a launch tower', build(shape) {
    const { x, z } = ROCKET;
    const beam = { color: [0.80, 0.30, 0.16], material: 0.4 };
    for (const a of [-1, 1]) for (const b of [-1, 1]) shape.box([x + 0.46 + a * 0.09, 1.05, z - 0.12 + b * 0.09], [0.03, 1.95, 0.03], beam);
    for (let i = 0; i < 9; i++) for (const b of [-1, 1]) shape.box([x + 0.46, 0.2 + i * 0.22, z - 0.12 + b * 0.09], [0.2, 0.025, 0.025], beam);
    for (const y of [0.9, 1.5]) shape.box([x + 0.28, y, z - 0.08], [0.26, 0.05, 0.08], beam);
  } },
  { name: 'the first stage of a rocket', build(shape) {
    const { x, z } = ROCKET;
    shape.cylinder([x, 0.66, z], 1, 0.2, 0.86, hull);
    for (const y of [0.3, 1.02]) shape.cylinder([x, y, z], 1, 0.205, 0.06, { ...hull, color: COLOR.dark });
    for (const [dx, dz] of [[0, 0], [0.09, 0.06], [-0.09, 0.06]]) shape.cylinder([x + dx, 0.17, z + dz], 1, 0.055, 0.12, { color: COLOR.steel, material: 0.7, sides: 14 });
  } },
  { name: 'fins on the rocket', build(shape) {
    const { x, z } = ROCKET;
    const look = { color: COLOR.teal, material: 0.5 };
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5;
      const at = (r, y, side) => [x + Math.cos(a) * r - Math.sin(a) * side, y, z + Math.sin(a) * r + Math.cos(a) * side];
      for (const s of [-0.012, 0.012]) shape.quad(at(0.19, 0.62, s), at(0.42, 0.3, s), at(0.42, 0.12, s), at(0.19, 0.26, s), look);
      shape.quad(at(0.19, 0.62, -0.012), at(0.42, 0.3, -0.012), at(0.42, 0.3, 0.012), at(0.19, 0.62, 0.012), look);
    }
  } },
  { name: 'the second stage', build(shape) {
    const { x, z } = ROCKET;
    shape.cylinder([x, 1.36, z], 1, 0.185, 0.6, hull);
    shape.cylinder([x, 1.6, z], 1, 0.19, 0.05, { ...hull, color: COLOR.teal });
    addLogo(shape, [x, 1.36, z + 0.19], 0.19);
  } },
  { name: 'a cabin at the top, ready for launch', build(shape) {
    const { x, z } = ROCKET;
    shape.cylinder([x, 1.73, z], 1, 0.17, 0.16, hull);
    shape.blob([x, 1.86, z], [0.34, 0.5, 0.34], { color: COLOR.teal, material: 0.55 });
    shape.cylinder([x, 1.76, z + 0.168], 2, 0.075, 0.02, { color: COLOR.dark, material: 0.5, sides: 20 });
    shape.cylinder([x, 1.76, z + 0.176], 2, 0.055, 0.02, { color: [1, 0.86, 0.5], material: SURFACE.GLOW, sides: 20 });
    shape.box([x, 2.17, z], [0.018, 0.2, 0.018], { color: COLOR.steel, material: 0.6 }).blob([x, 2.28, z], 0.05, { color: [1, 0.3, 0.2], material: SURFACE.GLOW });
  } },
];

/** { [name]: { name, build, spins } } */
export const pieces = Object.fromEntries([...house, ...garden, ...barnyard, ...airfield, ...greenhouse, ...pasture, ...workshop, ...project].map((piece) => [piece.name, piece]));
const acrossTheRoad = new Set([...pasture, ...workshop].map(({ name }) => name));
/** When the farm grows across the road, the camera on the start page has to step back. */
export const isAcrossTheRoad = (name) => acrossTheRoad.has(name);

/** The part of the rocket that leaves when it is launched. */
export const ROCKET_PIECES = ['the first stage of a rocket', 'fins on the rocket', 'the second stage', 'a cabin at the top, ready for launch'];

/** Many pieces as one model. The ones that spin have to be drawn on their own. */
export const together = (names) => (shape) => { for (const name of names) pieces[name].build(shape); };
export const spinning = (names) => names.filter((name) => pieces[name].spins);
export const still = (names) => names.filter((name) => !pieces[name].spins);

/** What is there from the start: a meadow with some trees, waiting for someone to begin. */
export function meadow(shape) {
  for (const [x, z, size] of [[-2.9, -2.6, 1.3], [-1.2, -3.4, 1.1], [0.9, -3.1, 1.25], [4.2, -3.3, 1.3], [6.2, -2.8, 1.1], [8.2, -1.8, 1.4], [-3.6, 0.2, 1.2], [9.8, -1.1, 1.2], [-3.4, 3.0, 1.0]]) {
    addTree(shape, x, z, size, { color: shade(size > 1.2 ? COLOR.darkLeaf : COLOR.leaf, 1.05) });
  }
  addBush(shape, 2.6, -2.7, 0.6, COLOR.darkLeaf);
  addBush(shape, 8.7, 3.8, 0.5);
  for (const [x, z, s] of [[-3.1, 5.1, 0.34], [8.7, 5.05, 0.4], [2.7, 8.5, 0.24]]) shape.blob([x, s * 0.25, z], [s, s * 0.7, s * 0.8], { ...stone });
}

/** Flowers in the meadow around the farm. */
const PETALS = [[0.95, 0.94, 0.90], [0.92, 0.28, 0.40], [0.98, 0.82, 0.30], [0.62, 0.42, 0.86], [0.40, 0.58, 0.92]];
export const flowers = (count) => (shape) => {
  for (let i = 0; i < count; i++) {
    // Spread along the golden angle, and keep them outside the fence.
    const angle = i * 2.39996;
    const x = 2.45 + Math.cos(angle) * (4.75 + (i % 7) * 0.24);
    let z = 1.35 + Math.sin(angle) * (3.35 + (i % 5) * 0.28);
    if (z > 4.05) z += 0.72; // nothing grows on the road
    if (z > 4.8 && x > 4.4) z += 1.9; // or in the garage
    addFlower(shape, x, z, PETALS[i % PETALS.length], 1.7);
  }
};
