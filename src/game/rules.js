import { execute, CodeError } from '../cpp/index.js';
import { boardProblem } from './board.js';
import { commands, constants, runOptions } from './commands.js';
import { farmProblem } from './farmwork.js';
import { createRandom } from './random.js';
import { blueprintMistakes, boxAt, createWorld, isInOrder, isLanded, isOnPad } from './world.js';

const HIDDEN_WORLDS = 30;

/** Text for the `needs` a level can have. Keys match the `uses` set from metrics.js. */
export const NEEDS = {
  loop: 'a loop',
  for: 'a for loop',
  while: 'a while loop',
  nested: 'a loop inside a loop',
  if: 'an if',
  else: 'an else',
  switch: 'a switch',
  break: 'break',
  variable: 'a variable of your own',
  bool: 'a bool variable',
  function: 'a function of your own',
  parameter: 'a function that takes a value',
  return: 'a function that answers with return',
  list: 'a list',
  logic: '&& or ||',
};

const plants = (n) => `${n} ${n === 1 ? 'plant is' : 'plants are'}`;

export function countBoxesLeft(world) {
  return world.boxes.filter((b) => !b.stays).length + (world.feed?.queue.length ?? 0);
}

/** Did the cube finish the job? Returns null when it did, otherwise what is missing. */
export function whatIsMissing(world, level) {
  if (world.board) return boardProblem(world.board);
  const work = world.farm ? farmProblem(world.farm) : null;
  if (work) return work;
  if (world.order && !isInOrder(world)) return world.order === 'sorted' ? 'The code finished, but the parcels aren\'t in order yet, lightest to the left.' : 'The code finished, but the heaviest parcel isn\'t last.';
  const left = countBoxesLeft(world);
  if (left && !level.leaveBoxes && !world.order) return `The code finished, but ${left} ${left === 1 ? 'parcel is' : 'parcels are'} still there. What\'s missing?`;
  const site = buildingProblem(world);
  if (site) return site;
  if ((world.bins.length || world.blocks.some((b) => b.color !== null)) && world.carried.length) return `The code finished, but the cube still carries ${world.carried.length} ${world.carried.length === 1 ? 'parcel' : 'parcels'}.`;
  if (world.beacon && !boxAt(world, world.beacon.x, world.beacon.y)) return 'The code finished, but the beacon isn\'t standing on the right building.';
  const garden = plantsProblem(world);
  if (garden) return garden;
  if (world.pad && !isOnPad(world)) return 'The code finished, but the cube isn\'t on the charging pad.';
  if (world.pad && !isLanded(world)) return 'The cube is above the charging pad, but it hasn\'t landed.';
  if (world.expectedReport !== null) {
    if (world.reported === null) return 'The cube never sent a report. End with report( … );';
    if (world.reported !== world.expectedReport) return `The cube reported ${world.reported}, but the right answer is ${world.expectedReport}.`;
  }
  return null;
}

function buildingProblem(world) {
  const mistakes = blueprintMistakes(world);
  if (!mistakes.length) return null;
  const extra = mistakes.filter((m) => !m.planned).length;
  const cells = (n) => `${n} ${n === 1 ? 'cell' : 'cells'}`;
  if (extra) return `The code finished, but ${cells(extra)} outside the blueprint changed.`;
  return `The code finished, but ${cells(mistakes.length)} ${mistakes.length === 1 ? 'doesn\'t' : 'don\'t'} match the blueprint yet.`;
}

function plantsProblem(world) {
  const [min, max] = world.healthy;
  if (world.plants.some((p) => p.care === false && p.watered)) return 'A plant that shouldn\'t have been watered got water.';
  const forgotten = world.plants.filter((p) => p.care === true && !p.watered).length;
  if (forgotten) return `The code finished, but ${plants(forgotten)} still waiting for water.`;
  const free = world.plants.filter((p) => p.care === null);
  const goal = min === max ? `exactly ${min}` : `between ${min} and ${max}`;
  const dry = free.filter((p) => p.soil < min).length;
  if (dry) return `The code finished, but ${plants(dry)} too dry. The soil should be ${goal}.`;
  const wet = free.filter((p) => p.soil > max).length;
  if (wet) return `The code finished, but ${plants(wet)} too wet. The soil should be ${goal}.`;
  return null;
}

/** Rules about how the code is written. Returns null when they are followed. */
export function brokenRule(facts, level) {
  for (const [name, max] of Object.entries(level.maxCalls ?? {})) {
    const count = facts.calls[name] ?? 0;
    if (count > max && max === 0) return `It works, but ${name}() can't be used on this level.`;
    if (count > max) return `It works, but ${name}(); appears ${count} times in the code. This level allows ${max === 1 ? 'one' : max}.`;
  }
  for (const need of level.needs ?? []) {
    if (!facts.uses.has(need)) return `It works, but this level has to be solved with ${NEEDS[need]}.`;
  }
  return null;
}

const RECENT = 120; // moves to look back at when a program never ends

/** Runs a compiled program to the end without animation. */
export function runInstantly(program, world) {
  const trail = []; // the cells the cube has been in lately
  try {
    for (const { action } of execute(program, world, commands, constants, runOptions(world))) {
      if (action && !world.board) trail.push(`${world.x},${world.y}`);
      if (trail.length > RECENT) trail.shift();
    }
    return { world, error: null };
  } catch (error) {
    if (!(error instanceof CodeError)) throw error;
    if (error.kind === 'endless' && !world.board) error.message += ` ${describeTrail(trail)}`;
    return { world, error: error.kind === 'done' ? null : error };
  }
}

/** What the cube was doing when it never finished. */
function describeTrail(trail) {
  const cells = new Set(trail).size;
  if (!trail.length) return 'The cube never does anything in it.';
  if (cells === 1) return 'The cube stays in the same cell all the time.';
  return `The cube goes round and round in the same ${cells} cells.`;
}

/** Levels with a changing layout are also tried on worlds the player never sees. */
export function worksEverywhere(program, level) {
  if (typeof level.layout !== 'function') return true;
  for (let seed = 1; seed <= HIDDEN_WORLDS; seed++) {
    const { world, error } = runInstantly(program, createWorld(level.layout, createRandom(seed)));
    if (error || whatIsMissing(world, level)) return false;
  }
  return true;
}

/**
 * Full verdict after a run: { cleared, message, stars }.
 *   clear – solved the level
 *   short – used no more statements than the level's target
 *   hand  – typed the code without command buttons or hints
 */
export function judge({ program, facts, world, level, usedHelp }) {
  const problem = whatIsMissing(world, level) ?? brokenRule(facts, level);
  if (problem) return { cleared: false, message: problem, stars: null };
  if (!worksEverywhere(program, level)) {
    return { cleared: false, message: 'That worked this time, but the code fails when the layout changes. Let the cube check for itself instead of counting cells.', stars: null };
  }
  return {
    cleared: true,
    message: level.win ?? 'Done!',
    stars: { clear: true, short: facts.statements <= (level.target ?? Infinity), hand: !usedHelp },
  };
}
