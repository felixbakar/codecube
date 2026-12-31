import { SURFACE } from '../materials.js';

/** Colors for the kinds of work on the farm. */
export const MARK = { BUILD: [0.38, 0.78, 1], DIG: [1, 0.66, 0.32], PLANT: [0.62, 1, 0.42], ANIMAL: [1, 0.62, 0.84] };
const PLATE = [0.05, 0.09, 0.13];

/** Corners on the ground around a cell with work to do. */
export const corners = (kind) => (shape) => {
  const look = { color: MARK[kind], material: SURFACE.GLOW };
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      shape.box([a * 0.33, 0, b * 0.45], [0.27, 0.03, 0.05], look);
      shape.box([a * 0.45, 0, b * 0.33], [0.05, 0.03, 0.27], look);
    }
  }
};

export const TAG = 0.2;      // width of one tag
const LEAN = 0.72;           // they lean back towards the camera, in radians

/** A small dark tag with a picture of one piece of work. Tags stand in a row above the cell. */
export const tag = (kind) => (shape) => {
  const c = Math.cos(LEAN), s = Math.sin(LEAN);
  // u is to the right and v is up on the tag, w is towards the camera.
  const at = (u, v, w) => [u, v * c + w * s, w * c - v * s];
  const face = (points, w, color) => { for (let i = 1; i < points.length - 1; i++) shape.triangle(at(...points[0], w), at(...points[i], w), at(...points[i + 1], w), { color, material: SURFACE.GLOW }); };
  const box = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
  const dot = (x, y, r, squash = 1) => Array.from({ length: 10 }, (_, i) => [x + Math.cos((i / 10) * 6.283) * r, y + Math.sin((i / 10) * 6.283) * r * squash]);
  const draw = (points) => face(points, 0.006, MARK[kind]);

  face(box(0, 0, TAG + 0.002, TAG + 0.02), 0, PLATE);
  if (kind === 'BUILD') { // a house
    draw(box(0, -0.03, 0.09, 0.075));
    draw([[-0.075, 0.005], [0.075, 0.005], [0, 0.075]]);
  } else if (kind === 'DIG') { // a spade
    draw(box(0, 0.045, 0.02, 0.09));
    draw(box(0, 0.082, 0.06, 0.018));
    draw([[0, -0.08], [0.042, -0.03], [0.042, 0.008], [-0.042, 0.008], [-0.042, -0.03]]);
  } else if (kind === 'PLANT') { // a sprout
    draw(box(0, -0.035, 0.018, 0.09));
    draw([[0, -0.01], [0.03, 0.0], [0.075, 0.055], [0.02, 0.045]]);
    draw([[0, 0.005], [-0.02, 0.06], [-0.075, 0.07], [-0.03, 0.015]]);
  } else { // a paw
    draw(dot(0, -0.03, 0.042, 0.8));
    for (const [x, y] of [[-0.055, 0.015], [-0.02, 0.05], [0.02, 0.05], [0.055, 0.015]]) draw(dot(x, y, 0.017));
  }
};

/** Smoke and fire from the rocket. */
export const smoke = (shape) => shape.blob([0, 0, 0], 0.4, { color: [0.94, 0.94, 0.95], material: 0.1 });
export const flame = (shape) => {
  shape.blob([0, -0.2, 0], [0.2, 0.62, 0.2], { color: [1, 0.72, 0.2], material: SURFACE.GLOW });
  shape.blob([0, -0.1, 0], [0.13, 0.36, 0.13], { color: [1, 0.96, 0.8], material: SURFACE.GLOW });
};
