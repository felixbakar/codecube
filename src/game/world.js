import { COLORS } from './colors.js';
import { createRandom } from './random.js';

export const COLS = 6;
export const ROWS = 4;
export const MAX_BLOCKS = 4;  // how high a stack can get
export const MAX_DEPTH = 2;   // how deep a hole can get
export const MAX_ALTITUDE = 5;

/** Directions in turning order (clockwise): right, down, left, up. */
export const DIRECTIONS = [
  { dx: 1, dy: 0, name: 'right' },
  { dx: 0, dy: 1, name: 'down' },
  { dx: -1, dy: 0, name: 'left' },
  { dx: 0, dy: -1, name: 'up' },
];

/** How moist the soil should be, unless a level says something else. */
export const HEALTHY = [40, 80];

const at = (list, x, y) => list.find((thing) => thing.x === x && thing.y === y) ?? null;
const point = ([x, y]) => ({ x, y });

/**
 * Builds a world from a level layout. Everything except `start` is optional.
 *   start: [x, y, direction]         direction defaults to 0 (right)
 *   boxes: [[x, y, color], …]        parcels to pick up, brown when no color is given
 *   red:   [[x, y], …]               red parcels that must stay
 *   racks: [[x, y], …]               tall obstacles, can't be flown over
 *   low:   [[x, y], …]               low obstacles, used when a rack would hide the cells behind it
 *   pad:   [x, y]                    charging pad to finish on
 *   report: number                   the number report() should send
 *   blocks: [[x, y, height, color], …]  what stands there from the start, a negative height is a hole.
 *                                    With a color it is a roof that wants a parcel of that color.
 *   blueprint: [[x, y, height], …]   what the ground should look like at the end
 *   plants: [[x, y, soil, care], …]  care true: must be watered, false: must not
 *   healthy: [min, max]              soil every plant should end up with
 *   tank:  number                    how many times water() can be used
 *   lift:  number                    how many times up() can be used
 *   carried: [color, …]              parcels the cube already has, the last one on top
 *   beacon: [x, y]                   where a parcel has to stand at the end
 * `layout` can also be a function (random) => layout for levels that change.
 */
export function createWorld(layout, random = createRandom()) {
  const plan = typeof layout === 'function' ? layout(random) : layout;
  const [x, y, dir = 0] = plan.start;
  const list = (name, build) => (plan[name] ?? []).map((entry) => ({ ...point(entry), ...build(entry) }));
  const world = {
    x, y, dir,
    angle: dir * 90, // keeps growing when turning, so the animation never spins the long way
    altitude: 0,
    boxes: [
      ...list('boxes', ([, , color = COLORS.BROWN]) => ({ color, stays: false })),
      ...list('red', () => ({ color: COLORS.RED, stays: true })),
    ],
    carried: (plan.carried ?? []).map((color) => ({ color })),
    walls: [...list('racks', () => ({ low: false })), ...list('low', () => ({ low: true }))],
    pad: plan.pad ? point(plan.pad) : null,
    blocks: list('blocks', ([, , height, color = null]) => ({ height, color })),
    blueprint: list('blueprint', ([, , height]) => ({ height })),
    plants: list('plants', ([, , soil, care = null]) => ({ soil, care, watered: false })),
    healthy: plan.healthy ?? HEALTHY,
    tank: plan.tank ?? null,
    lift: plan.lift ?? null,
    beacon: plan.beacon ? point(plan.beacon) : null,
    expectedReport: plan.report ?? null,
    reported: null,
  };
  world.before = structuredClone(world.blocks); // to notice blocks in the wrong place
  world.altitude = Math.max(heightAt(world, x, y), 0);
  return world;
}

export const cloneWorld = (world) => structuredClone(world);

// --- Looking ---------------------------------------------------------------------
export const isInside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const boxAt = (world, x, y) => at(world.boxes, x, y);
export const plantAt = (world, x, y) => at(world.plants, x, y);
export const blockAt = (world, x, y) => at(world.blocks, x, y);
/** Height of what stands in a cell. 0 is flat ground and below 0 is a hole. */
export const heightAt = (world, x, y) => blockAt(world, x, y)?.height ?? 0;
export const plannedHeightAt = (world, x, y) => at(world.blueprint, x, y)?.height ?? 0;
export const isOnPad = (world) => Boolean(world.pad) && world.pad.x === world.x && world.pad.y === world.y;
/** True when the cube stands on something instead of hovering. */
export const isLanded = (world) => world.altitude <= Math.max(heightAt(world, world.x, world.y), 0);

/** What stops the cube from entering a cell: 'edge', 'wall', 'plant', 'block', 'hole' or null. */
export function blocker(world, x, y) {
  if (!isInside(x, y)) return 'edge';
  if (at(world.walls, x, y)) return 'wall';
  if (plantAt(world, x, y)) return 'plant';
  const height = heightAt(world, x, y);
  if (height > world.altitude) return 'block';
  return height < 0 && world.altitude === 0 ? 'hole' : null;
}

/** The cell in front of the cube (or behind it, with steps = -1). */
export function ahead(world, steps = 1) {
  const { dx, dy } = DIRECTIONS[world.dir];
  const x = world.x + dx * steps;
  const y = world.y + dy * steps;
  return { x, y, blocker: blocker(world, x, y) };
}

/** Cells that do not look the way the blueprint wants. */
export function blueprintMistakes(world) {
  if (!world.blueprint.length) return [];
  const mistakes = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const wanted = at(world.blueprint, x, y)?.height ?? at(world.before, x, y)?.height ?? 0;
      if (heightAt(world, x, y) !== wanted) mistakes.push({ x, y, wanted, planned: Boolean(at(world.blueprint, x, y)) });
    }
  }
  return mistakes;
}

// --- Changing ---------------------------------------------------------------------
export function changeHeight(world, x, y, by) {
  const block = blockAt(world, x, y);
  if (block) block.height += by;
  else world.blocks.push({ x, y, height: by, color: null });
}

export function describeWorld(world) {
  const left = world.boxes.filter((b) => !b.stays).length;
  const parts = [`The cube is in column ${world.x + 1}, row ${world.y + 1}, facing ${DIRECTIONS[world.dir].name}.`];
  if (world.altitude) parts.push(`Height: ${world.altitude}.`);
  if (left) parts.push(`Parcels left: ${left}.`);
  if (world.carried.length) parts.push(`Carrying: ${world.carried.length}.`);
  if (world.plants.length) parts.push(`Soil: ${world.plants.map((p) => p.soil).join(', ')}.`);
  if (world.blueprint.length) parts.push(`Cells left on the blueprint: ${blueprintMistakes(world).length}.`);
  return parts.join(' ');
}
