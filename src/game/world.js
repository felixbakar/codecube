import { createBoard, describeBoard } from './board.js';
import { COLORS } from './colors.js';
import { createFarm, isInTheWay, stepsLeft } from './farmwork.js';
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

/** What a parcel weighs, in kilos, unless a level says something else. */
export const WEIGHT = 10;

/** How moist the soil should be, unless a level says something else. */
export const HEALTHY = [40, 80];

const at = (list, x, y) => list.find((thing) => thing.x === x && thing.y === y) ?? null;
const point = ([x, y]) => ({ x, y });

/**
 * Builds a world from a level layout. Everything except `start` is optional.
 *   start: [x, y, direction]         direction defaults to 0 (right)
 *   boxes: [[x, y, color, weight], …]  parcels to pick up, brown when no color is given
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
 *   order: 'sorted' | 'heaviest last'  how the parcels in each row should stand at the end
 *   doors: [[x, y, id, code], …]     closed until the plate with the same id is pressed, or until
 *                                    the code is entered when there is one
 *   plates: [[x, y, id], …]          pressed when the cube drives onto them
 *   screens: [[x, y, number], …]     read with readScreen()
 *   patient: true                    a wrong code does not set off the alarm
 *   lasers: [[x, y, on, off, phase], …]  on for `on` moves, then off for `off` moves
 *   bins:  [[x, y, color], …]        takes parcels of that color. A list takes several colors, and
 *                                    without a color it takes everything
 *   belts: [[x, y, direction], …]    carry the cube or a dropped parcel along
 *   feed:  [x, y, [[color, weight], …]]  where parcels arrive one at a time. The next one comes
 *                                    when the cell is empty
 *   board: { duration, parts, goal }  a circuit board, see board.js
 *   farm:  { area, standing, jobs, … }  a part of the farm with work to do, see farmwork.js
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
    time: 0,         // one tick per command that does something, drives the lasers
    boxes: [
      ...list('boxes', ([, , color = COLORS.BROWN, weight = WEIGHT]) => ({ color, weight, stays: false })),
      ...list('red', () => ({ color: COLORS.RED, weight: WEIGHT, stays: true })),
    ],
    carried: (plan.carried ?? []).map((color) => ({ color, weight: WEIGHT })),
    walls: [...list('racks', () => ({ low: false })), ...list('low', () => ({ low: true }))],
    pad: plan.pad ? point(plan.pad) : null,
    blocks: list('blocks', ([, , height, color = null]) => ({ height, color })),
    blueprint: list('blueprint', ([, , height]) => ({ height })),
    plants: list('plants', ([, , soil, care = null]) => ({ soil, care, watered: false })),
    healthy: plan.healthy ?? HEALTHY,
    tank: plan.tank ?? null,
    lift: plan.lift ?? null,
    beacon: plan.beacon ? point(plan.beacon) : null,
    order: plan.order ?? null,
    doors: list('doors', ([, , id, code = null]) => ({ id, code, open: false })),
    plates: list('plates', ([, , id]) => ({ id })),
    screens: list('screens', ([, , value]) => ({ value })),
    patient: plan.patient ?? false,
    lasers: list('lasers', ([, , on = 2, off = 2, phase = 0]) => ({ on, off, phase })),
    bins: list('bins', ([, , colors = null]) => ({ colors: colors === null ? null : [colors].flat(), count: 0 })),
    belts: list('belts', ([, , direction]) => ({ dir: direction })),
    feed: plan.feed ? { ...point(plan.feed), queue: plan.feed[2].map(([color, weight = WEIGHT]) => ({ color, weight })) } : null,
    board: plan.board ? createBoard(plan.board) : null,
    farm: plan.farm ? createFarm(plan.farm) : null,
    expectedReport: plan.report ?? null,
    reported: null,
    reports: [], // everything that was reported, in order
  };
  world.before = structuredClone(world.blocks); // to notice blocks in the wrong place
  world.altitude = Math.max(heightAt(world, x, y), 0);
  feedNext(world);
  return world;
}

export const cloneWorld = (world) => structuredClone(world);

// --- Looking ---------------------------------------------------------------------
export const isInside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const boxAt = (world, x, y) => at(world.boxes, x, y);
export const plantAt = (world, x, y) => at(world.plants, x, y);
export const doorAt = (world, x, y) => at(world.doors, x, y);
export const screenAt = (world, x, y) => at(world.screens, x, y);
export const binAt = (world, x, y) => at(world.bins, x, y);
export const beltAt = (world, x, y) => at(world.belts, x, y);
export const blockAt = (world, x, y) => at(world.blocks, x, y);
/** Height of what stands in a cell. 0 is flat ground and below 0 is a hole. */
export const heightAt = (world, x, y) => blockAt(world, x, y)?.height ?? 0;
export const plannedHeightAt = (world, x, y) => at(world.blueprint, x, y)?.height ?? 0;
export const isOnPad = (world) => Boolean(world.pad) && world.pad.x === world.x && world.pad.y === world.y;
/** True when the cube stands on something instead of hovering. */
export const isLanded = (world) => world.altitude <= Math.max(heightAt(world, world.x, world.y), 0);

/** The belt that parcels arrive on takes up the cells behind the arrival cell. */
const isFeedLane = ({ feed }, x, y) => Boolean(feed) && x === feed.x && y < feed.y;

/** Lasers are safe: they stay off as long as the cube stands in them. */
export const isLaserOn = (world, laser) => !(laser.x === world.x && laser.y === world.y) && (world.time + laser.phase) % (laser.on + laser.off) < laser.on;
export const laserAt = (world, x, y) => { const laser = at(world.lasers, x, y); return Boolean(laser) && isLaserOn(world, laser); };

/** What stops the cube from entering a cell: 'edge', 'wall', 'plant', 'screen', 'bin', 'door', 'farm', 'block', 'hole' or null. */
export function blocker(world, x, y) {
  if (!isInside(x, y)) return 'edge';
  if (at(world.walls, x, y) || isFeedLane(world, x, y)) return 'wall';
  if (world.board && (y === 0 || world.board.parts.some((part) => part.at[0] === x && part.at[1] === y))) return 'wall';
  if (isInTheWay(world.farm, x, y)) return 'farm';
  if (plantAt(world, x, y)) return 'plant';
  if (screenAt(world, x, y)) return 'screen';
  if (binAt(world, x, y)) return 'bin';
  if (doorAt(world, x, y)?.open === false) return 'door';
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

/** Parcels that stand in the wrong order, for levels with an `order`. Rows are read from left to right. */
export function isInOrder(world) {
  for (let y = 0; y < ROWS; y++) {
    const weights = world.boxes.filter((b) => b.y === y).sort((a, b) => a.x - b.x).map((b) => b.weight);
    if (world.order === 'sorted' && weights.some((w, i) => i > 0 && w < weights[i - 1])) return false;
    if (world.order === 'heaviest last' && weights.length && weights.at(-1) !== Math.max(...weights)) return false;
  }
  return true;
}

// --- Changing ---------------------------------------------------------------------
/** Moves the cube to a cell and presses the plate there. */
export function moveTo(world, x, y) {
  world.x = x;
  world.y = y;
  const plate = world.altitude === 0 ? at(world.plates, x, y) : null;
  if (plate) for (const door of world.doors) if (door.id === plate.id) door.open = true;
}

/** Follows the belts from a cell. Returns every cell passed, starting with that one. */
export function rideFrom(world, x, y) {
  const path = [{ x, y }];
  for (let belt = beltAt(world, x, y); belt && path.length < 30; belt = beltAt(world, x, y)) {
    const { dx, dy } = DIRECTIONS[belt.dir];
    if (!isInside(x + dx, y + dy)) break;
    x += dx;
    y += dy;
    path.push({ x, y });
  }
  return path;
}

/** Lets the next parcel in when the arrival cell is empty. Returns true if one came. */
export function feedNext(world) {
  const { feed } = world;
  if (!feed?.queue.length || boxAt(world, feed.x, feed.y)) return false;
  world.boxes.push({ x: feed.x, y: feed.y, stays: false, ...feed.queue.shift() });
  return true;
}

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
  if (world.board) parts.push(describeBoard(world.board));
  if (world.farm) parts.push(`Work left: ${stepsLeft(world.farm)}.`);
  if (world.order) parts.push(`Weights: ${[...world.boxes].sort((a, b) => a.x - b.x).map((b) => b.weight).join(', ')}.`);
  if (world.doors.length) parts.push(`Closed doors: ${world.doors.filter((d) => !d.open).length}.`);
  if (world.screens.length) parts.push(`Screens: ${world.screens.map((s) => s.value).join(', ')}.`);
  if (world.lasers.length) parts.push(`Lasers on: ${world.lasers.filter((l) => isLaserOn(world, l)).length} of ${world.lasers.length}.`);
  if (world.carried.length) parts.push(`Carrying: ${world.carried.length}.`);
  if (world.plants.length) parts.push(`Soil: ${world.plants.map((p) => p.soil).join(', ')}.`);
  if (world.blueprint.length) parts.push(`Cells left on the blueprint: ${blueprintMistakes(world).length}.`);
  return parts.join(' ');
}
