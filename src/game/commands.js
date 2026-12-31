import { HIGH, inputAt, isInput, LOOP_MS, LOW, partOn, passTime, PIN_MODES, setOutput } from './board.js';
import { COLORS, colorName } from './colors.js';
import { finishStep, launchProblem, nextStep, WORK } from './farmwork.js';
import {
  ahead, beltAt, binAt, blockAt, blocker, boxAt, changeHeight, doorAt, feedNext, heightAt, isInside, isLanded, isOnPad,
  laserAt, MAX_ALTITUDE, MAX_BLOCKS, MAX_DEPTH, moveTo, plannedHeightAt, plantAt, rideFrom, screenAt,
} from './world.js';

/** Ready-made numbers the player can use in C++, like RED. */
export const constants = { ...COLORS, ...WORK, HIGH, LOW, ...PIN_MODES };

const BLOCKED = {
  edge: 'crash! The way is blocked.',
  wall: 'crash! The way is blocked.',
  plant: 'crash! Mind the plants. They can\'t be driven over.',
  screen: 'crash! There is a screen in the way.',
  bin: 'crash! There is a bin in the way.',
  door: 'crash! The door is closed.',
  farm: 'crash! The cube can\'t drive through that.',
  block: 'crash! There are blocks in the way.',
  hole: 'crash! The cube almost fell into the hole.',
};

function drive(world, steps, fail) {
  const next = ahead(world, steps);
  if (next.blocker) fail(BLOCKED[next.blocker], 'crash');
  if (nextStep(world.farm, next.x, next.y)) fail('there is nothing to drive on yet. Build it first.', 'crash');
  if (laserAt(world, next.x, next.y)) fail('zap! The laser was on.', 'crash');
  // On the ground, belts carry the cube on until something stops it.
  const path = world.altitude === 0 ? rideFrom(world, next.x, next.y) : [{ x: next.x, y: next.y }];
  const stop = path.findIndex((cell, i) => i > 0 && (blocker(world, cell.x, cell.y) || laserAt(world, cell.x, cell.y)));
  if (stop > 0) path.length = stop;
  for (const cell of path) moveTo(world, cell.x, cell.y);
  return { name: steps > 0 ? 'forward' : 'back', path };
}

function turn(world, by) {
  world.dir = (world.dir + by + 4) % 4;
  world.angle += by * 90;
  return 'turn';
}

/** The ground in front, if it can be changed. */
function groundAhead(world, fail) {
  const { x, y, blocker } = ahead(world);
  if (!isInside(x, y) || blocker === 'wall' || blocker === 'plant') fail('there is no free ground in front of the cube.');
  if (boxAt(world, x, y)) fail('there is a parcel in the way.');
  if (world.pad?.x === x && world.pad?.y === y) fail('the charging pad has to stay where it is.');
  return { x, y, height: heightAt(world, x, y) };
}

const DOING = {
  [WORK.BUILD]: { words: 'something to build', call: 'build();', action: 'raise' },
  [WORK.DIG]: { words: 'something to dig', call: 'dig();', action: 'plow' },
  [WORK.PLANT]: { words: 'something to plant', call: 'plant();', action: 'grow' },
  [WORK.ANIMAL]: { words: 'an animal to let out', call: 'letOut();', action: 'letOut' },
};

/** Does the next piece of work in front of the cube, if it is of this kind. */
function work(world, kind, fail) {
  const { x, y } = ahead(world);
  const step = nextStep(world.farm, x, y);
  if (!step) fail(world.farm ? 'there is no work left to do in front of the cube.' : 'that only works on the farm.');
  if (WORK[step.kind] !== kind) fail(`there is ${DOING[WORK[step.kind]].words} in front of the cube, so use ${DOING[WORK[step.kind]].call}`);
  if (step.height > world.altitude) fail(`the next piece goes ${step.height} blocks up, and the cube is at ${world.altitude}. Fly up first.`);
  finishStep(world.farm, x, y);
  return { name: DOING[kind].action, x, y, height: step.height, pieces: step.pieces };
}

/** Finds the part on a pin and checks that the pin is set up for it. */
function connected(world, pin, wantsInput, fail) {
  if (!world.board) fail('there is no circuit board on this level.');
  const part = partOn(world.board, pin);
  if (!part) fail(`nothing is connected to pin ${pin}.`);
  if (isInput(part) !== wantsInput) fail(wantsInput ? `pin ${pin} has a ${part.kind === 'led' ? 'lamp' : part.kind}, so there is nothing to read.` : `pin ${pin} has a ${part.kind} that gives values. You can't write to it.`);
  return part;
}

function writePin(world, pin, value, fail) {
  connected(world, pin, false, fail);
  if (world.board.modes[pin] !== PIN_MODES.OUTPUT) fail(`pin ${pin} isn't an output yet. Put pinMode(${pin}, OUTPUT); in setup().`);
  return setOutput(world.board, pin, value) ? 'signal' : null;
}

/** Runs after every round of loop(), see execute() in src/cpp/interpreter.js. */
export function everyLoop(world) {
  return passTime(world.board, LOOP_MS) ? { name: 'passTime', ms: LOOP_MS } : null;
}
/** Extra options for running a program in this world. */
export const runOptions = (world) => (world.board ? { everyLoop } : {});

/** The parcel scan() looks at: the one in the cell, or the top one the cube carries. */
const parcelToScan = (world) => boxAt(world, world.x, world.y) ?? world.carried.at(-1) ?? null;

/**
 * Everything the player can call from C++.
 *
 * To add a command:
 *   1. Add an entry here.
 *      - `read(world, fail, args)` returns a value and does not move anything (a sensor).
 *        `show(value)` is optional and returns an animation, so the player sees the reading.
 *      - `run(world, args, fail)` changes the world and returns the name of the
 *        animation to play, or { name, …data }.
 *   2. If it returns a new animation name, add it in src/scene/animations.js.
 *   3. Describe it in `help` and pick a `group`. `names` are the names of the values in the help.
 *      The help screen reads them from here. Sensors also have words for the explanations: `yes` and
 *      `no`, or `says` when the answer is a number. See src/cpp/explain.js.
 */
export const commands = {
  // --- Moving ---------------------------------------------------------------------
  forward: { params: [], returns: 'void', group: 'Moving', help: 'Moves one cell forward.', run: (world, args, fail) => drive(world, 1, fail) },
  back: { params: [], returns: 'void', group: 'Moving', help: 'Moves one cell backwards, without turning around.', run: (world, args, fail) => drive(world, -1, fail) },
  left: { params: [], returns: 'void', group: 'Moving', help: 'Turns a quarter turn to the left on the spot.', run: (world) => turn(world, -1) },
  right: { params: [], returns: 'void', group: 'Moving', help: 'Turns a quarter turn to the right on the spot.', run: (world) => turn(world, 1) },
  wallAhead: {
    params: [], returns: 'bool', group: 'Moving', yes: 'the way ahead is blocked', no: 'the way ahead is clear', help: 'Answers true if the way ahead is blocked, otherwise false. A closed door counts, a laser does not.',
    read: (world) => ahead(world).blocker !== null,
  },
  onPad: {
    params: [], returns: 'bool', group: 'Moving', yes: 'the cube is on the charging pad', no: "the cube isn't on the charging pad yet", help: 'Answers true if the cube is on the charging pad, otherwise false.',
    read: (world) => isOnPad(world),
  },

  // --- Parcels ----------------------------------------------------------------------
  pickUp: {
    params: [], returns: 'void', group: 'Parcels', help: 'Picks up the parcel in the cube\'s cell and puts it on top of the stack.',
    run(world, args, fail) {
      const box = boxAt(world, world.x, world.y);
      if (!box) fail('there is no parcel to pick up here.');
      if (!isLanded(world)) fail('the cube has to land before it can pick up the parcel.');
      if (box.stays) fail('red parcels have to stay. The cube may only take the brown ones.');
      world.boxes.splice(world.boxes.indexOf(box), 1);
      world.carried.push({ color: box.color, weight: box.weight });
      return { name: 'pickUp', next: feedNext(world) };
    },
  },
  drop: {
    params: [], returns: 'void', group: 'Parcels', help: 'Puts the top parcel in the cell in front: on the ground, on a roof, on a belt or in a bin.',
    run(world, args, fail) {
      if (!world.carried.length) fail('the cube has nothing to drop.');
      const next = ahead(world);
      if (next.blocker === 'block') fail('the roof is higher than the cube. Fly up first.');
      const parcel = world.carried.at(-1);
      const path = beltAt(world, next.x, next.y) ? rideFrom(world, next.x, next.y) : [{ x: next.x, y: next.y }];
      const { x, y } = path.at(-1);
      const bin = binAt(world, x, y);
      const roof = blockAt(world, x, y)?.color ?? null;
      const accepts = bin ? bin.colors : roof === null ? null : [roof];
      if (accepts && !accepts.includes(parcel.color)) fail(`that is the ${accepts.map(colorName).join(' and ')} ${bin ? 'bin' : 'roof'}, but the parcel is ${colorName(parcel.color)}.`);
      if (!bin && (blocker(world, x, y) || boxAt(world, x, y))) fail('there is no room for a parcel in front of the cube.');
      if (!bin && beltAt(world, x, y)) fail('that belt leads nowhere, so the parcel would fall off.');
      const delivered = Boolean(bin) || roof !== null;
      world.carried.pop();
      if (bin) bin.count++;
      if (!delivered) world.boxes.push({ x, y, ...parcel, stays: false });
      return { name: 'drop', path, surface: Math.max(heightAt(world, x, y), 0), delivered };
    },
  },
  boxHere: {
    params: [], returns: 'bool', group: 'Parcels', yes: "there is a parcel in the cube's cell", no: "there is no parcel in the cube's cell", help: 'Answers true if there is a parcel in the cube\'s cell, otherwise false.',
    read: (world) => Boolean(boxAt(world, world.x, world.y)),
  },
  scan: {
    params: [], returns: 'int', group: 'Parcels', says: 'the color of the parcel',
    help: 'Reads the color of the parcel in the cube\'s cell, or of the top one it carries. Answers BROWN, RED, GREEN or BLUE.',
    read(world, fail) {
      const parcel = parcelToScan(world);
      if (!parcel) fail('there is no parcel to scan. Check with boxHere() first.');
      return parcel.color;
    },
    show: (color) => ({ name: 'showColor', color }),
  },
  colorAhead: {
    params: [], returns: 'int', group: 'Parcels', says: 'the color in front', help: 'Reads the color of the parcel, bin or roof in front of the cube. Answers BROWN if it has no color.',
    read(world) { const { x, y } = ahead(world); return boxAt(world, x, y)?.color ?? binAt(world, x, y)?.colors?.[0] ?? blockAt(world, x, y)?.color ?? COLORS.BROWN; },
    show: (color) => ({ name: 'showColor', color }),
  },
  carrying: {
    params: [], returns: 'int', group: 'Parcels', says: 'the number of parcels on the cube', help: 'Answers how many parcels the cube carries.',
    read: (world) => world.carried.length,
  },

  weigh: {
    params: [], returns: 'int', group: 'Parcels', says: 'the weight of the parcel here', help: 'Weighs the parcel in the cube\'s cell, or the top one it carries. Works from the air too.',
    read(world, fail) {
      const parcel = parcelToScan(world);
      if (!parcel) fail('there is no parcel here to weigh.');
      return parcel.weight;
    },
    show: (value) => ({ name: 'showNumber', value }),
  },
  weighAhead: {
    params: [], returns: 'int', group: 'Parcels', says: 'the weight of the parcel in front', help: 'Weighs the parcel in the cell in front of the cube.',
    read(world, fail) {
      const { x, y } = ahead(world);
      const parcel = boxAt(world, x, y);
      if (!parcel) fail('there is no parcel in front of the cube to weigh.');
      return parcel.weight;
    },
    show: (value) => ({ name: 'showNumber', value }),
  },
  swap: {
    params: [], returns: 'void', group: 'Parcels', help: 'Lets the parcel under the cube and the one in front change places. The cube has to hover.',
    run(world, args, fail) {
      const { x, y } = ahead(world);
      const here = boxAt(world, world.x, world.y);
      const there = boxAt(world, x, y);
      if (isLanded(world)) fail('the cube has to hover above the parcels to swap them. Fly up first.');
      if (!here || !there) fail('swap() needs a parcel under the cube and one in front of it.');
      Object.assign(here, { x, y });
      Object.assign(there, { x: world.x, y: world.y });
      return { name: 'swap', x, y };
    },
  },

  // --- Building ---------------------------------------------------------------------
  build: {
    params: [], returns: 'void', group: 'Building', help: 'Builds one piece in the cell in front of the cube. On the farm it is the next thing on the drawing, and everywhere else a block. It also fills holes.',
    run(world, args, fail) {
      if (world.farm) return work(world, WORK.BUILD, fail);
      const { x, y, height } = groundAhead(world, fail);
      if (height >= MAX_BLOCKS) fail(`the cube can't reach higher than ${MAX_BLOCKS} blocks.`);
      changeHeight(world, x, y, 1);
      return { name: 'build', x, y, height: height + 1 };
    },
  },
  dig: {
    params: [], returns: 'void', group: 'Building', help: 'Digs away one layer in front of the cube: the top block, or the ground.',
    run(world, args, fail) {
      if (world.farm) return work(world, WORK.DIG, fail);
      const { x, y, height } = groundAhead(world, fail);
      if (height <= -MAX_DEPTH) fail('there is solid rock down there, so the cube can\'t dig deeper.');
      changeHeight(world, x, y, -1);
      return { name: 'dig', x, y, height: height - 1 };
    },
  },
  heightAhead: {
    params: [], returns: 'int', group: 'Building', says: 'the height in front', help: 'Answers how many blocks high it is in front of the cube. Flat ground is 0 and a hole is less than 0. On the farm it is how high up the next piece goes.',
    read(world) { const { x, y } = ahead(world); return world.farm ? nextStep(world.farm, x, y)?.height ?? 0 : heightAt(world, x, y); },
    show: (value) => ({ name: 'showNumber', value }),
  },
  blueprint: {
    params: [], returns: 'int', group: 'Building', says: 'the height on the blueprint', help: 'Answers how high the blueprint wants the cell in front of the cube to be.',
    read(world) { const { x, y } = ahead(world); return plannedHeightAt(world, x, y); },
    show: (value) => ({ name: 'showNumber', value }),
  },

  // --- Flying -----------------------------------------------------------------------
  up: {
    params: [], returns: 'void', group: 'Flying', help: 'Flies up one block. The cube passes over everything that isn\'t higher than itself.',
    run(world, args, fail) {
      if (world.lift === 0) fail('the battery has no power left for climbing.');
      if (world.altitude >= MAX_ALTITUDE) fail('the cube can\'t fly higher than this.');
      if (world.lift !== null) world.lift--;
      world.altitude++;
      return 'rise';
    },
  },
  down: {
    params: [], returns: 'void', group: 'Flying', help: 'Flies down one block.',
    run(world, args, fail) {
      if (isLanded(world)) fail('the cube is already standing on something.', 'crash');
      world.altitude--;
      return 'rise';
    },
  },
  height: {
    params: [], returns: 'int', group: 'Flying', says: "the cube's own height", help: 'Answers how high up the cube is. On the ground it is 0.',
    read: (world) => world.altitude,
  },
  landed: {
    params: [], returns: 'bool', group: 'Flying', yes: 'the cube stands on something', no: 'the cube is in the air', help: 'Answers true if the cube stands on the ground or on a roof, and false if it hovers.',
    read: (world) => isLanded(world),
  },

  // --- The farm ---------------------------------------------------------------------
  workAhead: {
    params: [], returns: 'bool', group: 'The farm', yes: 'there is work left to do in front', no: 'there is no work left in front', help: 'Answers true if there is something left to do in the cell in front of the cube.',
    read(world) { const { x, y } = ahead(world); return nextStep(world.farm, x, y) !== null; },
  },
  jobAhead: {
    params: [], returns: 'int', group: 'The farm', says: 'the kind of work in front', help: 'Answers what kind of work comes next in front of the cube: BUILD, DIG, PLANT, ANIMAL or NOTHING.',
    read(world) { const { x, y } = ahead(world); return WORK[nextStep(world.farm, x, y)?.kind ?? 'NOTHING']; },
  },
  plant: { params: [], returns: 'void', group: 'The farm', help: 'Plants what the drawing shows in front of the cube.', run: (world, args, fail) => work(world, WORK.PLANT, fail) },
  letOut: { params: [], returns: 'void', group: 'The farm', help: 'Lets an animal out in front of the cube.', run: (world, args, fail) => work(world, WORK.ANIMAL, fail) },
  launch: {
    params: [], returns: 'void', group: 'The farm', help: 'Launches the rocket. It waits for a countdown with report() first.',
    run(world, args, fail) {
      const problem = launchProblem(world.farm, world.reports);
      if (problem) fail(problem);
      world.farm.rocket = 'gone';
      return 'launch';
    },
  },

  // --- Growing ----------------------------------------------------------------------
  readSoil: {
    params: [], returns: 'int', group: 'Growing', says: 'the moisture of the soil', help: 'Measures how moist the soil is in the pot in front of the cube, from 0 to 100.',
    read(world, fail) {
      const { x, y } = ahead(world);
      const plant = plantAt(world, x, y);
      if (!plant) fail('there is no plant in front of the cube to measure.');
      return plant.soil;
    },
    show: (value) => ({ name: 'showNumber', value }),
  },
  water: {
    params: ['int'], names: ['amount'], returns: 'void', group: 'Growing', help: 'Waters the plant in front of the cube. The number is added to the moisture in the soil.',
    run(world, [value], fail) {
      const amount = Math.trunc(Number(value));
      const { x, y } = ahead(world);
      const plant = plantAt(world, x, y);
      if (!plant) fail('there is no plant in front of the cube to water.');
      if (amount <= 0) fail(`water(${amount}) gives no water. The number has to be more than 0.`);
      if (world.tank === 0) fail('the water tank is empty.');
      if (plant.soil + amount > 100) fail(`the pot is flooding. The soil was at ${plant.soil}, and ${amount} more is over 100.`);
      if (world.tank !== null) world.tank--;
      plant.soil += amount;
      plant.watered = true;
      return { name: 'water', x, y };
    },
  },

  // --- Security ---------------------------------------------------------------------
  wait: {
    params: [], returns: 'void', group: 'Security', help: 'Stands still for one move, while lasers go on and off.',
    run: () => 'wait',
  },
  laserAhead: {
    params: [], returns: 'bool', group: 'Security', yes: 'the laser in front is on', no: 'the laser in front is off', help: 'Answers true if there is a laser in front of the cube and it is on right now.',
    read(world) { const { x, y } = ahead(world); return laserAt(world, x, y); },
  },
  readScreen: {
    params: [], returns: 'int', group: 'Security', says: 'the number on the screen', help: 'Reads the number on the screen in front of the cube.',
    read(world, fail) {
      const { x, y } = ahead(world);
      const screen = screenAt(world, x, y);
      if (!screen) fail('there is no screen in front of the cube to read.');
      return screen.value;
    },
    show: (value) => ({ name: 'showNumber', value }),
  },
  enterCode: {
    params: ['int'], names: ['code'], returns: 'void', group: 'Security', help: 'Types a code at the door in front of the cube. The right code opens it.',
    run(world, [value], fail) {
      const code = Math.trunc(Number(value));
      const { x, y } = ahead(world);
      const door = doorAt(world, x, y);
      if (!door || door.code === null) fail('there is no code lock in front of the cube.');
      const right = door.code === code;
      if (!right && !world.patient) fail(`${code} is the wrong code. That set off the alarm.`);
      if (right) door.open = true;
      return { name: 'enterCode', value: code, right };
    },
  },

  // --- Circuit board ----------------------------------------------------------------
  pinMode: {
    params: ['int', 'int'], names: ['pin', 'mode'], returns: 'void', group: 'Circuit board', help: 'Tells the board how a pin is used: OUTPUT, INPUT or INPUT_PULLUP. The first value is the pin.',
    run(world, [pin, mode], fail) {
      if (!world.board) fail('there is no circuit board on this level.');
      const part = partOn(world.board, pin);
      if (!part) fail(`nothing is connected to pin ${pin}.`);
      if (!Object.values(PIN_MODES).includes(mode)) fail('the second value has to be OUTPUT, INPUT or INPUT_PULLUP.');
      if (isInput(part) && mode === PIN_MODES.OUTPUT) fail(`pin ${pin} has a ${part.kind}. That is an input.`);
      if (!isInput(part) && mode !== PIN_MODES.OUTPUT) fail(`pin ${pin} has a ${part.kind === 'led' ? 'lamp' : part.kind}. That needs OUTPUT.`);
      world.board.modes[pin] = mode;
      return null;
    },
  },
  digitalWrite: {
    params: ['int', 'int'], names: ['pin', 'value'], returns: 'void', group: 'Circuit board', help: 'Turns a pin on with HIGH or off with LOW.',
    run: (world, [pin, value], fail) => writePin(world, pin, value ? 255 : 0, fail),
  },
  analogWrite: {
    params: ['int', 'int'], names: ['pin', 'value'], returns: 'void', group: 'Circuit board', help: 'Sets how strong a pin shines, from 0 to 255.',
    run(world, [pin, value], fail) {
      if (value < 0 || value > 255) fail(`${Math.trunc(value)} is outside 0 to 255.`);
      return writePin(world, pin, Math.trunc(value), fail);
    },
  },
  digitalRead: {
    params: ['int'], names: ['pin'], returns: 'int', group: 'Circuit board', says: 'what the button pin reads', help: 'Reads a button. With INPUT_PULLUP the answer is HIGH until the button is pressed, and then LOW.',
    read(world, fail, [pin]) {
      const part = connected(world, pin, true, fail);
      if (part.kind !== 'button') fail(`pin ${pin} has a sensor with many values. Read it with analogRead(${pin}).`);
      const mode = world.board.modes[pin];
      if (mode === undefined) fail(`pin ${pin} isn't set up yet. Put pinMode(${pin}, INPUT_PULLUP); in setup().`);
      if (mode === PIN_MODES.INPUT) fail(`with INPUT the pin floats when nobody presses the button, and gives random answers. Use INPUT_PULLUP.`);
      return inputAt(part, world.board.time);
    },
  },
  analogRead: {
    params: ['int'], names: ['pin'], returns: 'int', group: 'Circuit board', says: 'what the sensor reads', help: 'Reads a sensor, from 0 to 4095.',
    read(world, fail, [pin]) {
      const part = connected(world, pin, true, fail);
      if (part.kind === 'button') fail(`pin ${pin} has a button, which is only on or off. Read it with digitalRead(${pin}).`);
      return inputAt(part, world.board.time);
    },
  },
  delay: {
    params: ['int'], names: ['ms'], returns: 'void', group: 'Circuit board', help: 'Waits for a number of milliseconds. 1000 is one second. Nothing else happens in the meantime.',
    run(world, [value], fail) {
      if (!world.board) fail('there is no circuit board on this level. Use wait() instead.');
      const ms = Math.max(Math.trunc(value), 0);
      const from = world.board.time;
      if (!passTime(world.board, ms)) fail('', 'done');
      return { name: 'passTime', ms: world.board.time - from };
    },
  },
  millis: {
    params: [], returns: 'int', group: 'Circuit board', says: 'the milliseconds since the start', help: 'Answers how many milliseconds have passed since the board started.',
    read(world, fail) {
      if (!world.board) fail('there is no circuit board on this level.');
      return world.board.time;
    },
  },

  // --- Reporting --------------------------------------------------------------------
  report: {
    params: ['int'], names: ['number'], returns: 'void', group: 'Reporting', help: 'Shows a number on the cube\'s screen and sends it to the office.',
    run(world, [value]) {
      world.reported = Math.trunc(Number(value));
      world.reports.push(world.reported);
      return { name: 'report', value: world.reported };
    },
  },
};

// Everything the cube does takes one tick of time. Sensors take none.
for (const command of Object.values(commands)) {
  const { run } = command;
  if (!run) continue;
  command.run = (world, args, fail) => {
    const action = run(world, args, fail);
    world.time++;
    return action;
  };
}
