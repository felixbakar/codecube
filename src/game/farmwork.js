/**
 * Work on the farm: cells with something to do, one step at a time.
 *
 * The world only knows the names of the pieces. What they look like is in
 * src/farm/parts.js, and which steps a level has is in src/levels/farm.js.
 */

/** Kinds of work, also ready-made numbers in C++. jobAhead() answers with one of them. */
export const WORK = { NOTHING: 0, BUILD: 1, DIG: 2, PLANT: 3, ANIMAL: 4 };

/** The countdown the rocket waits for. */
const COUNTDOWN = [5, 4, 3, 2, 1];

/**
 * From a layout's `farm`:
 *   area       which part of the farm the cells show, see src/farm/areas.js
 *   standing   names of the pieces that are there from the start
 *   blocked    [[x, y], …] cells with something in the way
 *   jobs       [{ at, flat, ready, steps: [{ kind, height, pieces }] }]
 *   launch     true when a rocket is waiting to be launched
 */
export function createFarm({ area, standing = [], blocked = [], jobs = [], launch = false }) {
  const farm = {
    area,
    standing,
    blocked: blocked.map(([x, y]) => ({ x, y })),
    jobs: jobs.map(({ at: [x, y], flat = false, ready = 0, steps }) => ({ x, y, flat, done: ready, steps })),
    built: [], // what has been added to `standing`, in order
    rocket: launch ? 'waiting' : null,
  };
  for (const job of farm.jobs) for (const step of job.steps.slice(0, job.done)) farm.built.push(...step.pieces);
  return farm;
}

const jobAt = (farm, x, y) => farm?.jobs.find((job) => job.x === x && job.y === y) ?? null;

/** The next thing to do in a cell: { kind, height, pieces }, or null. */
export function nextStep(farm, x, y) {
  const job = jobAt(farm, x, y);
  return job?.steps[job.done] ?? null;
}

export function finishStep(farm, x, y) {
  const job = jobAt(farm, x, y);
  farm.built.push(...job.steps[job.done].pieces);
  job.done++;
}

export const stepsLeft = (farm) => farm.jobs.reduce((sum, job) => sum + job.steps.length - job.done, 0);

/** Things that stand on the farm can't be driven through. Flat ones, like a path, can. */
export const isInTheWay = (farm, x, y) => Boolean(farm) && (farm.blocked.some((cell) => cell.x === x && cell.y === y) || jobAt(farm, x, y)?.flat === false);

/** Why the rocket can't be launched yet, or null. */
export function launchProblem(farm, reports) {
  if (!farm?.rocket) return 'there is no rocket to launch here.';
  if (farm.rocket === 'gone') return 'the rocket has already left.';
  if (reports.join() === COUNTDOWN.join()) return null;
  return `the rocket waits for the countdown ${COUNTDOWN.join(', ')}. ${reports.length ? `The cube reported ${reports.join(', ')}` : 'The cube hasn\'t reported anything yet'}.`;
}

/** What is left to do when the code has finished, or null. */
export function farmProblem(farm) {
  const left = stepsLeft(farm);
  if (left) return `The code finished, but ${left} ${left === 1 ? 'piece of work is' : 'pieces of work are'} left to do.`;
  if (farm.rocket === 'waiting') return 'The code finished, but the rocket is still on the ground. End with launch();';
  return null;
}
