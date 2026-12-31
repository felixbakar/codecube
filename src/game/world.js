import { createRandom } from './random.js';

export const COLS = 6;
export const ROWS = 4;

/** Directions in turning order (clockwise): right, down, left, up. */
export const DIRECTIONS = [
  { dx: 1, dy: 0, name: 'right' },
  { dx: 0, dy: 1, name: 'down' },
  { dx: -1, dy: 0, name: 'left' },
  { dx: 0, dy: -1, name: 'up' },
];

const same = (a, x, y) => a.x === x && a.y === y;
const point = ([x, y]) => ({ x, y });

/**
 * Builds a world from a level layout:
 *   start: [x, y, direction]   direction defaults to 0 (right)
 *   boxes: [[x, y], …]         parcels to pick up
 *   red:   [[x, y], …]         parcels that must stay
 *   racks: [[x, y], …]         tall obstacles
 *   low:   [[x, y], …]         low obstacles, used when a rack would hide the cells behind it
 *   pad:   [x, y]              charging pad to finish on
 *   report: number             the number report() should send
 * `layout` can also be a function (random) => layout for levels that change.
 */
export function createWorld(layout, random = createRandom()) {
  const plan = typeof layout === 'function' ? layout(random) : layout;
  const [x, y, dir = 0] = plan.start;
  return {
    x, y, dir,
    angle: dir * 90, // keeps growing when turning, so the animation never spins the long way
    boxes: [
      ...(plan.boxes ?? []).map((b) => ({ ...point(b), red: false })),
      ...(plan.red ?? []).map((b) => ({ ...point(b), red: true })),
    ],
    walls: [
      ...(plan.racks ?? []).map((w) => ({ ...point(w), low: false })),
      ...(plan.low ?? []).map((w) => ({ ...point(w), low: true })),
    ],
    pad: plan.pad ? point(plan.pad) : null,
    expectedReport: plan.report ?? null,
    reported: null,
  };
}

export function cloneWorld(world) {
  return structuredClone(world);
}

export const isInside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const wallAt = (world, x, y) => world.walls.find((w) => same(w, x, y)) ?? null;
export const boxAt = (world, x, y) => world.boxes.find((b) => same(b, x, y)) ?? null;
export const isOnPad = (world) => Boolean(world.pad) && same(world.pad, world.x, world.y);

/** The cell in front of the cube, and whether it can be entered. */
export function ahead(world) {
  const { dx, dy } = DIRECTIONS[world.dir];
  const x = world.x + dx;
  const y = world.y + dy;
  return { x, y, free: isInside(x, y) && !wallAt(world, x, y) };
}

export function describeWorld(world) {
  const left = world.boxes.filter((b) => !b.red).length;
  return `The cube is in column ${world.x + 1}, row ${world.y + 1}, facing ${DIRECTIONS[world.dir].name}. Parcels left: ${left}.`;
}
