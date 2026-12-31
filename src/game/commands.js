import { ahead, boxAt, isOnPad } from './world.js';

/**
 * Everything the player can call from C++.
 *
 * To add a command:
 *   1. Add an entry here.
 *      - `read(world)` returns a value and does not move anything (a sensor).
 *      - `run(world, args, fail)` changes the world and returns the name of the
 *        animation to play, or { name, …data }.
 *   2. If it returns a new animation name, add it in src/scene/animations.js.
 *   3. Describe it in `help`. The help screen reads it from here.
 */
export const commands = {
  forward: {
    params: [], returns: 'void', help: 'Drives one cell forward.',
    run(world, args, fail) {
      const target = ahead(world);
      if (!target.free) fail('crash! The way is blocked, so the cube can\'t drive forward.', 'crash');
      world.x = target.x;
      world.y = target.y;
      return 'forward';
    },
  },
  left: {
    params: [], returns: 'void', help: 'Turns a quarter turn to the left on the spot.',
    run(world) {
      world.dir = (world.dir + 3) % 4;
      world.angle -= 90;
      return 'turn';
    },
  },
  right: {
    params: [], returns: 'void', help: 'Turns a quarter turn to the right on the spot.',
    run(world) {
      world.dir = (world.dir + 1) % 4;
      world.angle += 90;
      return 'turn';
    },
  },
  pickUp: {
    params: [], returns: 'void', help: 'Picks up the parcel in the cube\'s cell.',
    run(world, args, fail) {
      const box = boxAt(world, world.x, world.y);
      if (!box) fail('there is no parcel to pick up here.');
      if (box.red) fail('red parcels have to stay. The cube may only take the brown ones.');
      world.boxes.splice(world.boxes.indexOf(box), 1);
      return 'pickUp';
    },
  },
  report: {
    params: ['int'], returns: 'void', help: 'Shows a number on the cube\'s screen and sends it to the office.',
    run(world, [value]) {
      world.reported = Math.trunc(Number(value));
      return { name: 'report', value: world.reported };
    },
  },
  boxHere: {
    params: [], returns: 'bool', help: 'Answers true if there is a parcel in the cube\'s cell, otherwise false.',
    read: (world) => Boolean(boxAt(world, world.x, world.y)),
  },
  wallAhead: {
    params: [], returns: 'bool', help: 'Answers true if the way ahead is blocked, otherwise false.',
    read: (world) => !ahead(world).free,
  },
  onPad: {
    params: [], returns: 'bool', help: 'Answers true if the cube is on the charging pad, otherwise false.',
    read: (world) => isOnPad(world),
  },
};
