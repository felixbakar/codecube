import { execute, CodeError } from '../cpp/index.js';
import { commands } from './commands.js';
import { createRandom } from './random.js';
import { createWorld, isOnPad } from './world.js';

const HIDDEN_WORLDS = 30;

/** Text for the `needs` a level can have. Keys match the `uses` set from metrics.js. */
export const NEEDS = {
  loop: 'a loop',
  for: 'a for loop',
  while: 'a while loop',
  if: 'an if',
  else: 'an else',
  variable: 'a variable of your own',
  function: 'a function of your own',
  parameter: 'a function that takes a value',
  return: 'a function that answers with return',
};

export function countBoxesLeft(world) {
  return world.boxes.filter((b) => !b.red).length;
}

/** Did the cube finish the job? Returns null when it did, otherwise what is missing. */
export function whatIsMissing(world, level) {
  const left = countBoxesLeft(world);
  if (left && !level.leaveBoxes) return `The code finished, but ${left} ${left === 1 ? 'parcel is' : 'parcels are'} still there. What\'s missing?`;
  if (world.pad && !isOnPad(world)) return 'The code finished, but the cube isn\'t on the charging pad.';
  if (world.expectedReport !== null) {
    if (world.reported === null) return 'The cube never sent a report. End with report( … );';
    if (world.reported !== world.expectedReport) return `The cube reported ${world.reported}, but the right answer is ${world.expectedReport}.`;
  }
  return null;
}

/** Rules about how the code is written. Returns null when they are followed. */
export function brokenRule(facts, level) {
  for (const [name, max] of Object.entries(level.maxCalls ?? {})) {
    const count = facts.calls[name] ?? 0;
    if (count > max) return `It works, but ${name}(); appears ${count} times in the code. This level allows ${max === 1 ? 'one' : max}.`;
  }
  for (const need of level.needs ?? []) {
    if (!facts.uses.has(need)) return `It works, but this level has to be solved with ${NEEDS[need]}.`;
  }
  return null;
}

/** Runs a compiled program to the end without animation. */
export function runInstantly(program, world) {
  try {
    for (const _ of execute(program, world, commands)); // eslint-disable-line no-unused-vars
    return { world, error: null };
  } catch (error) {
    if (!(error instanceof CodeError)) throw error;
    return { world, error };
  }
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
    stars: { clear: true, short: facts.statements <= level.target, hand: !usedHelp },
  };
}
