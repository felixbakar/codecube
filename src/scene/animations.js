import { arrivals } from './farmland.js';
import { BLOCK } from './models/blocks.js';
import { JOINT } from './models/cube.js';
import { MOOD, SCREEN_PAINT } from './materials.js';
import { mix, smooth } from './math.js';
import { isLanded } from '../game/world.js';

export const CUBE_SCALE = 1.12;
export const PARCEL_STEP = 0.199; // height each parcel adds to the stack on the roof
const BUMPER = 0.132;            // how far ahead of the cell's middle a parcel stands when the cube is in it
const RIDE_MS = 250;             // time for each cell on a belt
const BELT_TOP = 0.06;
const REST_ARM = 1;
const WORKING_ARM = 1.45;
const FULL_TURN = Math.PI * 2;
const between = (t, from, to) => (to > from ? Math.max(0, Math.min(1, (t - from) / (to - from))) : Number(t >= to));

/** How big a parcel is drawn, from its weight in kilos. */
export const parcelSize = (weight) => 0.85 + weight * 0.015;
/** Where a parcel stands when it shares a cell with the cube. */
export function inFrontOf(x, z, degrees) {
  const a = (degrees * Math.PI) / 180;
  return { x: x + Math.cos(a) * BUMPER, z: z + Math.sin(a) * BUMPER };
}
/** A place along a list of cells, where 0 is the first one and 1 the last. */
function along(path, t) {
  if (path.length === 1) return { x: path[0].x, z: path[0].y };
  const steps = (path.length - 1) * Math.min(Math.max(t, 0), 1);
  const i = Math.min(Math.floor(steps), path.length - 2);
  return { x: mix(path[i].x, path[i + 1].x, steps - i), z: mix(path[i].y, path[i + 1].y, steps - i) };
}

/**
 * Every animation, by name. Commands in src/game/commands.js return these names.
 *
 * Each entry is (pose, world, action) => { ms, frame(t) } where t runs from 0 to
 * 1. `pose` is what the scene draws, `world` is the state after the command.
 * Things that fly through the air go in pose.loose: [{ mesh, x, y, z, scale }].
 * To add one: write a function here and return its name from a command.
 */
export const animations = {
  // --- Moving ------------------------------------------------------------------
  forward: (pose, world, { path }) => drive(pose, world, 1, path),
  back: (pose, world, { path }) => drive(pose, world, -1, path),

  turn(pose, world) {
    const from = { ...pose };
    const lean = world.angle > pose.angle ? 0.35 : -0.35;
    return {
      ms: 460,
      frame(t) {
        pose.angle = mix(from.angle, world.angle, smooth(t));
        pose.look = from.look * Math.max(1 - t * 2.5, 0) + Math.sin(t * Math.PI) * lean;
        pose.wheels = from.wheels + Math.sin(t * Math.PI) * 0.4;
      },
    };
  },

  /** Up or down one block. The propellers fold out on the way up and in after landing. */
  rise(pose, world) {
    const from = { ...pose };
    const target = world.altitude * BLOCK;
    const rotors = isLanded(world) ? 0 : 1;
    return {
      ms: 520,
      frame(t) {
        pose.rotors = rotors ? Math.max(from.rotors, smooth(between(t, 0, 0.35))) : mix(from.rotors, 0, smooth(between(t, 0.75, 1)));
        pose.height = mix(from.height, target, smooth(between(t, rotors ? 0.15 : 0, 1)));
        pose.look = from.look * Math.max(1 - t * 2.5, 0);
        pose.tilt = Math.sin(t * FULL_TURN) * 0.02;
      },
    };
  },

  // --- Parcels -----------------------------------------------------------------
  pickUp(pose, world, { next }) {
    const from = { ...pose };
    const { cos, sin } = heading(pose);
    const parcel = pose.parcels.find((p) => !p.carried && p.cellX === world.x && p.cellY === world.y);
    const top = JOINT.roof + pose.stacked++ * PARCEL_STEP;
    let gripX = 0.33;
    const start = { x: parcel.x, z: parcel.z };
    const front = inFrontOf(world.x, world.y, pose.angle);
    const queue = pose.parcels.filter((p) => p.waiting);
    const places = queue.map((p) => p.z);
    const last = { x: queue[0]?.x, y: queue[0]?.y };
    if (next) Object.assign(queue[0], { waiting: false, cellX: world.x, cellY: world.y });
    return {
      ms: 1250,
      frame(t) {
        if (next && t > 0.45) {
          // The line moves one step, and the first parcel rolls up to the cube.
          const e = smooth(between(t, 0.45, 1));
          queue[0].x = mix(last.x, front.x, e);
          queue[0].z = mix(places[0], front.z, e);
          queue[0].y = mix(last.y, 0.112 * queue[0].scale, smooth(between(t, 0.6, 0.8)));
          for (let i = 1; i < queue.length; i++) queue[i].z = mix(places[i], places[i - 1], e);
        }
        if (t < 0.2) {
          parcel.x = mix(start.x, front.x, smooth(t / 0.2));
          parcel.z = mix(start.z, front.z, smooth(t / 0.2));
          pose.arm = mix(from.arm, 0.97, smooth(t / 0.2));
          pose.look = from.look * (1 - t / 0.2);
          return;
        }
        if (!parcel.carried) {
          // From here on the parcel is placed relative to the body, not the floor.
          const dx = parcel.x - pose.x + cos * 0.08;
          const dz = parcel.z - pose.z + sin * 0.08;
          gripX = (dx * cos + dz * sin) / CUBE_SCALE - JOINT.bodyX;
          parcel.carried = true;
          pose.look = 0;
        }
        if (t < 0.75) {
          const swing = 0.87 + 2.27 * smooth((t - 0.2) / 0.55);
          const lift = (0.645 - Math.cos(swing)) / 1.645;
          parcel.x = gripX * (Math.max(Math.sin(swing), 0) / 0.764) ** 0.8;
          parcel.y = 0.1 + (top - 0.02) * lift;
          pose.tilt = Math.sin((t - 0.2) * 5.7) * 0.02;
          armsHold(pose, parcel);
        } else if (t < 0.86) {
          parcel.x = 0;
          parcel.y = top + 0.08 * (1 - smooth((t - 0.75) / 0.11));
          armsHold(pose, parcel);
        } else {
          parcel.x = 0;
          parcel.y = top;
          restArms(pose, (t - 0.86) / 0.14);
        }
      },
    };
  },

  /**
   * Lifts the top parcel off the roof and lets it fall into the cell in front.
   * `path` has more than one cell when it lands on a belt that takes it further.
   */
  drop(pose, world, { path, surface, delivered }) {
    const from = { ...pose };
    const parcel = pose.parcels.filter((p) => p.carried).reduce((a, b) => (a.y > b.y ? a : b));
    const startY = parcel.y;
    const size = parcel.scale;
    const { cos, sin } = heading(pose);
    const end = path.at(-1);
    const onBelt = path.length > 1;
    const ground = (onBelt ? BELT_TOP : surface * BLOCK) + 0.112 * size;
    const ms = 1150 + (path.length - 1) * RIDE_MS;
    const at = (part) => (part * 1150) / ms; // the drop itself always takes the same time
    let released = null;
    pose.stacked--;
    return {
      ms,
      frame(t) {
        pose.look = from.look * Math.max(1 - t * 4, 0);
        if (t < at(0.45)) {
          const e = smooth(t / at(0.45));
          parcel.x = 0.44 * e;
          parcel.y = startY + Math.sin(e * Math.PI) * 0.12 - Math.max(startY - 0.5, 0) * e;
          armsHold(pose, parcel);
          return;
        }
        if (!released) {
          // Back to world coordinates once the arms let go.
          const reach = (parcel.x + JOINT.bodyX) * CUBE_SCALE - 0.08;
          released = { x: pose.x + cos * reach, y: pose.height + parcel.y * CUBE_SCALE, z: pose.z + sin * reach };
          Object.assign(parcel, { carried: false, cellX: end.x, cellY: end.y });
        }
        const e = between(t, at(0.45), at(0.8));
        const ride = along(path, between(t, at(0.62), 1 - at(0.2)));
        parcel.x = mix(released.x, ride.x, smooth(e));
        parcel.z = mix(released.z, ride.z, smooth(e));
        parcel.y = mix(released.y, ground, e * e);
        if (delivered) {
          const sink = between(t, 1 - at(0.2), 1 - at(0.05));
          if (onBelt) parcel.y += Math.sin(between(t, 1 - at(0.4), 1) * Math.PI) * 0.35; // hops over the edge of the bin
          parcel.y -= sink * 0.25;
          parcel.scale = size * (1 - sink * 0.999);
          if (sink === 1) pose.parcels = pose.parcels.filter((p) => p !== parcel);
        }
        restArms(pose, between(t, at(0.5), at(0.75)), 1.4);
      },
    };
  },

  /** Two parcels change places under the hovering cube. */
  swap(pose, world, { x, y }) {
    const here = pose.parcels.find((p) => !p.carried && p.cellX === world.x && p.cellY === world.y);
    const there = pose.parcels.find((p) => !p.carried && p.cellX === x && p.cellY === y);
    const from = { ...pose };
    const { cos, sin } = heading(pose);
    const moves = [[here, { x: here.x, z: here.z }, { x, z: y }, 1], [there, { x: there.x, z: there.z }, { x: world.x, z: world.y }, -1]];
    Object.assign(here, { cellX: x, cellY: y });
    Object.assign(there, { cellX: world.x, cellY: world.y });
    return {
      ms: 900,
      frame(t) {
        const e = smooth(between(t, 0.15, 0.9));
        const arc = Math.sin(e * Math.PI);
        pose.look = from.look * Math.max(1 - t * 3, 0);
        pose.arm = mix(REST_ARM, 0.35, Math.sin(t * Math.PI));
        pose.tilt = -0.05 * Math.sin(t * Math.PI);
        for (const [parcel, start, end, side] of moves) {
          parcel.x = mix(start.x, end.x, e) - sin * side * arc * 0.42;
          parcel.z = mix(start.z, end.z, e) + cos * side * arc * 0.42;
          parcel.y = 0.112 * parcel.scale + arc * 0.12;
        }
      },
    };
  },

  showColor(pose, world, { color }) {
    Object.assign(pose, { mood: SCREEN_PAINT[color], badge: true });
    return { ms: 420, frame() {} };
  },

  // --- Building ----------------------------------------------------------------
  build(pose, world, { x, y, height }) {
    const stack = stackAt(pose, x, y);
    const from = { ...pose };
    const bottom = (height - 1) * BLOCK;
    const mesh = height > 0 ? 'block' : 'clod';
    return {
      ms: 620,
      frame(t) {
        pose.look = from.look * Math.max(1 - t * 3, 0);
        pose.arm = mix(from.arm, WORKING_ARM + Math.min(height, 3) * 0.25, smooth(between(t, 0, 0.3)));
        const fall = between(t, 0.15, 0.7);
        const landed = fall === 1;
        // A filled hole gets earth, everything else gets a block.
        pose.loose = landed ? [] : [{ mesh, x, z: y, y: mix(bottom + 0.95, bottom, fall * fall), scale: mix(0.35, 1, smooth(Math.min(fall * 2.5, 1))) }];
        if (landed) stack.height = height;
        if (t > 0.75) restArms(pose, between(t, 0.75, 1), WORKING_ARM);
      },
    };
  },

  dig(pose, world, { x, y, height }) {
    const stack = stackAt(pose, x, y);
    const from = { ...pose };
    const { cos, sin } = heading(pose);
    const wasBlock = height >= 0;
    const start = (wasBlock ? height : 0) * BLOCK;
    return {
      ms: 680,
      frame(t) {
        pose.look = from.look * Math.max(1 - t * 3, 0);
        pose.arm = t < 0.35 ? mix(from.arm, 0.55, smooth(t / 0.35)) : mix(0.55, 1.6, smooth(between(t, 0.35, 0.65)));
        pose.tilt = t < 0.35 ? -0.05 * smooth(t / 0.35) : -0.05 * (1 - between(t, 0.35, 0.6));
        const throwing = between(t, 0.35, 0.9);
        if (throwing > 0) stack.height = height;
        pose.loose = throwing > 0 && throwing < 1 ? [-0.5, 0, 0.45].slice(0, wasBlock ? 1 : 3).map((side) => ({
          mesh: wasBlock ? 'block' : 'clod',
          x: x + cos * throwing * 0.5 - sin * (side + (wasBlock ? 1.2 : 0.6)) * throwing,
          z: y + sin * throwing * 0.5 + cos * (side + (wasBlock ? 1.2 : 0.6)) * throwing,
          y: start + Math.sin(throwing * Math.PI) * 0.8,
          scale: (1 - throwing * 0.8) * (wasBlock ? 0.8 : 1.4),
        })) : [];
        if (t > 0.75) restArms(pose, between(t, 0.75, 1), 1.6);
      },
    };
  },

  // --- The farm ----------------------------------------------------------------
  raise: (pose, world, work) => farmWork(pose, world, work, work.height > 0 ? 'lower' : 'raise'),
  grow: (pose, world, work) => farmWork(pose, world, work, 'raise'),
  letOut: (pose, world, work) => farmWork(pose, world, work, 'hop'),
  plow(pose, world, work) {
    const { ms, frame } = farmWork(pose, world, work, 'raise');
    const { cos, sin } = heading(pose);
    return {
      ms,
      frame(t) {
        frame(t);
        const throwing = between(t, 0.2, 0.75);
        pose.loose = throwing > 0 && throwing < 1 ? [-0.6, -0.2, 0.25, 0.6].map((side, i) => ({
          mesh: 'clod', scale: 1.5 * (1 - throwing * 0.7), y: Math.sin(throwing * Math.PI) * (0.7 + i * 0.1),
          x: work.x + (cos * (i % 2 ? 0.4 : -0.2) - sin * side * 1.4) * throwing, z: work.y + (sin * (i % 2 ? 0.4 : -0.2) + cos * side * 1.4) * throwing,
        })) : [];
      },
    };
  },

  /** The rocket shakes, lifts and leaves a cloud behind. */
  launch(pose) {
    const from = { ...pose };
    const [x, z] = [2, 1]; // the launch pad, seen from the last part of the farm
    return {
      ms: 4200,
      frame(t) {
        const flight = between(t, 0.22, 1);
        pose.farm.lift = t < 0.22 ? Math.abs(Math.sin(t * 160)) * 0.012 : flight ** 2.2 * 14;
        pose.look = mix(from.look, 0, smooth(Math.min(t * 6, 1)));
        pose.arm = mix(from.arm, 2.8, smooth(between(t, 0.3, 0.5)));
        Object.assign(pose, { mood: MOOD.happy, mouth: 2.2 });
        pose.loose = [];
        if (t > 0.06 && pose.farm.lift < 12) pose.loose.push({ mesh: 'flame', x, z, y: 0.16 + pose.farm.lift, scale: 1 + Math.abs(Math.sin(t * 190)) * 0.35 });
        for (let i = 0; i < 16; i++) {
          const life = between(t, 0.06 + i * 0.024, 0.55 + i * 0.026);
          if (life <= 0 || life >= 1) continue;
          const a = i * 2.4;
          pose.loose.push({ mesh: 'smoke', x: x + Math.cos(a) * life * 1.5, z: z + Math.sin(a) * life * 1.1, y: 0.12 + life * 0.35 + (i % 4) * 0.05, scale: Math.sin(life * Math.PI) * (0.7 + (i % 3) * 0.35) + 0.001 });
        }
      },
    };
  },

  // --- Growing -----------------------------------------------------------------
  water(pose, world, { x, y }) {
    const from = { ...pose };
    const plant = pose.plants.find((p) => p.x === x && p.z === y);
    const soil = world.plants.find((p) => p.x === x && p.y === y).soil;
    const healthy = soil >= Math.min(world.healthy[0], 35) ? 1 : plant.health;
    const before = plant.health;
    const { cos, sin } = heading(pose);
    return {
      ms: 1100,
      frame(t) {
        pose.look = from.look * Math.max(1 - t * 3, 0);
        pose.arm = mix(from.arm, 2, smooth(between(t, 0, 0.2)));
        pose.loose = [];
        for (let i = 0; i < 12; i++) {
          const life = (t * 2.2 - 0.25 - i * 0.1);
          if (life <= 0 || life >= 1) continue;
          const spread = ((i * 7) % 5 - 2) * 0.045;
          pose.loose.push({ mesh: 'drop', x: mix(pose.x + cos * 0.34, x, life) - sin * spread, z: mix(pose.z + sin * 0.34, y, life) + cos * spread, y: mix(0.72, 0.46, life) + Math.sin(life * Math.PI) * 0.3, scale: 1 });
        }
        plant.health = mix(before, healthy, smooth(between(t, 0.45, 1)));
        if (t > 0.8) restArms(pose, between(t, 0.8, 1), 2);
      },
    };
  },

  // --- Security ----------------------------------------------------------------
  wait(pose) {
    const from = { ...pose };
    return { ms: 420, frame(t) { pose.look = from.look * (1 - t); pose.eyes = t > 0.3 && t < 0.6 ? 0.15 : 1; } };
  },

  enterCode(pose, world, { value, right }) {
    const from = { ...pose };
    pose.number = value;
    return {
      ms: right ? 1000 : 620,
      frame(t) {
        const press = Math.sin(between(t, 0.05, 0.45) * Math.PI);
        pose.arm = mix(REST_ARM, 1.75, press);
        pose.look = from.look * Math.max(1 - t * 3, 0) + (right ? 0 : Math.sin(t * 25) * 0.12 * between(t, 0.4, 0.6) * (1 - t));
        if (t > 0.4) pose.mood = right ? MOOD.happy : MOOD.angry;
      },
    };
  },

  // --- Numbers on the screen ---------------------------------------------------
  showNumber(pose, world, { value }) {
    pose.number = value;
    return { ms: 420, frame() {} };
  },

  report(pose, world, { value }) {
    const from = pose.look;
    const towardsPlayer = pose.gaze();
    pose.number = value;
    return { ms: 900, frame(t) { pose.look = mix(from, towardsPlayer, smooth(Math.min(t * 2.5, 1))); } };
  },

  // --- Circuit board -----------------------------------------------------------
  /** A pin changed. The lamp itself is drawn from the world, so this is only a moment to see it. */
  signal: () => ({ ms: 30, frame() {} }),

  /** Time goes by on the board, in real time. Buttons and sensors follow pose.time. */
  passTime(pose, world, { ms }) {
    const from = world.board.time - ms;
    return { ms: Math.max(ms, 1), frame(t) { pose.time = from + ms * t; pose.eyes = pose.time % 2600 > 2480 ? 0.15 : 1; } };
  },

  // --- Reactions, played when a run ends ---------------------------------------
  crash(pose) {
    const { wheels, height } = pose;
    Object.assign(pose, { mood: MOOD.angry, mouth: 0.5, armStretch: 1 });
    return {
      ms: 520,
      frame(t) {
        pose.bump = t < 0.3 ? smooth(t / 0.3) * 0.2 : 0.2 * (1 - smooth((t - 0.3) / 0.7));
        pose.tilt = t < 0.3 ? 0 : Math.sin((t - 0.3) * 22) * 0.06 * (1 - t);
        pose.look = Math.sin(t * 25) * 0.25 * (1 - t);
        pose.wheels = wheels + pose.bump / 0.08;
        pose.height = height;
      },
    };
  },

  cheer(pose) {
    const from = { ...pose };
    const towardsPlayer = pose.gaze();
    Object.assign(pose, { mood: MOOD.happy, eyes: 0.5, mouth: 2.6 });
    return {
      ms: 1300,
      frame(t) {
        pose.height = from.height + Math.abs(Math.sin(t * 9.42)) * 0.13 * (1 - t);
        pose.arm = from.arm + (2.9 - from.arm) * Math.sin(Math.min(t * 1.25, 1) * Math.PI);
        pose.look = mix(from.look, towardsPlayer, smooth(Math.min(t * 3, 1))) + Math.sin(t * 18) * 0.2 * (1 - t);
      },
    };
  },

  puzzled(pose) {
    const from = pose.look;
    const towardsPlayer = pose.gaze();
    Object.assign(pose, { mood: MOOD.puzzled, mouth: 0.5 });
    return {
      ms: 900,
      frame(t) { pose.look = mix(from, towardsPlayer, smooth(Math.min(t * 2.5, 1))) + Math.sin(t * 12.6) * 0.35 * (1 - t); },
    };
  },
};

function heading(pose) {
  const a = (pose.angle * Math.PI) / 180;
  return { cos: Math.cos(a), sin: Math.sin(a) };
}

function stackAt(pose, x, z) {
  let stack = pose.stacks.find((s) => s.x === x && s.z === z);
  if (!stack) { stack = { x, z, height: 0, color: null }; pose.stacks.push(stack); }
  return stack;
}

/** `path` has more than one cell when belts carry the cube on after its own step. */
function drive(pose, world, sign, path) {
  const from = { ...pose };
  const { cos, sin } = heading(pose);
  const pushed = sign > 0 && isLanded(world) ? pose.parcels.find((p) => !p.carried && p.cellX === world.x && p.cellY === world.y) : null;
  const flying = pose.rotors > 0;
  // Flying onto a roof of the same height is a landing.
  const rotors = isLanded(world) ? 0 : 1;
  const ms = 560 + (path.length - 1) * RIDE_MS;
  const step = 560 / ms;
  const onBelt = path.length > 1;
  return {
    ms,
    frame(time) {
      const t = Math.min(time / step, 1); // the cube's own step
      const e = smooth(t);
      const ride = along(path, between(time, step, 1));
      pose.x = t < 1 ? mix(from.x, path[0].x, e) : ride.x;
      pose.z = t < 1 ? mix(from.z, path[0].y, e) : ride.z;
      if (onBelt) pose.height = BELT_TOP * smooth(between(t, 0.5, 0.8)) * (1 - smooth(between(time, 1 - step * 0.3, 1)));
      pose.wheels = from.wheels + (flying ? 0 : (sign * e) / 0.08);
      pose.look = from.look * Math.max(1 - t * 2.5, 0);
      pose.rotors = mix(from.rotors, rotors, smooth(rotors > from.rotors ? between(t, 0, 0.3) : between(t, 0.7, 1)));
      pose.tilt = Math.sin(t * FULL_TURN) * 0.03 - (flying ? Math.sin(t * Math.PI) * 0.12 * sign : 0);
      if (!pushed) return;
      // The bumper nudges the parcel, so the two never overlap.
      const reach = (pose.x - world.x) * cos + (pose.z - world.y) * sin + BUMPER;
      if (reach > 0) { pushed.x = world.x + cos * reach; pushed.z = world.y + sin * reach; }
    },
  };
}

/** The cube works, and a new piece of the farm arrives. `arrival` is a name from src/scene/farmland.js. */
function farmWork(pose, world, { x, y, height, pieces }, arrival) {
  const from = { ...pose };
  const reach = height ? 2.1 : WORKING_ARM;
  Object.assign(pose.farm, { fresh: pieces, busy: { x, y }, place: null });
  return {
    ms: 700,
    frame(t) {
      pose.look = from.look * Math.max(1 - t * 3, 0);
      pose.arm = t < 0.7 ? mix(from.arm, reach, smooth(between(t, 0, 0.25))) + Math.sin(t * 40) * 0.12 * between(t, 0.2, 0.3) * (1 - between(t, 0.6, 0.7)) : pose.arm;
      const e = between(t, 0.15, 0.8);
      pose.farm.place = e > 0 ? arrivals[arrival](e) : null;
      if (t > 0.7) restArms(pose, between(t, 0.7, 1), reach);
      if (t === 1) Object.assign(pose.farm, { fresh: [], busy: null });
    },
  };
}

/** Points and stretches the arms so the hands stay on a parcel. */
function armsHold(pose, parcel) {
  const dx = parcel.x - JOINT.shoulder[0];
  const dy = parcel.y - JOINT.shoulder[1];
  pose.arm = Math.atan2(dx, -dy);
  if (pose.arm < -1) pose.arm += FULL_TURN;
  pose.armStretch = Math.hypot(dx, dy) / JOINT.armLength;
}

function restArms(pose, t, from = 3.4) {
  pose.arm = mix(from, REST_ARM, smooth(t));
  pose.armStretch = 1;
}
