import { BLOCK } from './models/blocks.js';
import { JOINT } from './models/cube.js';
import { MOOD, SCREEN_PAINT } from './materials.js';
import { mix, smooth } from './math.js';
import { isLanded } from '../game/world.js';

export const CUBE_SCALE = 1.12;
export const PARCEL_STEP = 0.199; // height each parcel adds to the stack on the roof
const REST_ARM = 1;
const WORKING_ARM = 1.45;
const FULL_TURN = Math.PI * 2;
const between = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));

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
  forward: (pose, world) => drive(pose, world, 1),
  back: (pose, world) => drive(pose, world, -1),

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
  pickUp(pose, world) {
    const from = { ...pose };
    const { cos, sin } = heading(pose);
    const parcel = pose.parcels.find((p) => !p.carried && p.cellX === world.x && p.cellY === world.y);
    const top = JOINT.roof + pose.stacked++ * PARCEL_STEP;
    let gripX = 0.33;
    return {
      ms: 1250,
      frame(t) {
        if (t < 0.2) {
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

  /** Lifts the top parcel off the roof and lets it fall into the cell in front. */
  drop(pose, world, { x, y, surface, delivered }) {
    const from = { ...pose };
    const parcel = pose.parcels.filter((p) => p.carried).reduce((a, b) => (a.y > b.y ? a : b));
    const startY = parcel.y;
    const { cos, sin } = heading(pose);
    const ground = surface * BLOCK + 0.112;
    let released = null;
    pose.stacked--;
    return {
      ms: 1150,
      frame(t) {
        pose.look = from.look * Math.max(1 - t * 4, 0);
        if (t < 0.45) {
          const e = smooth(t / 0.45);
          parcel.x = 0.44 * e;
          parcel.y = startY + Math.sin(e * Math.PI) * 0.12 - Math.max(startY - 0.5, 0) * e;
          armsHold(pose, parcel);
          return;
        }
        if (!released) {
          // Back to world coordinates once the arms let go.
          const reach = (parcel.x + JOINT.bodyX) * CUBE_SCALE - 0.08;
          released = { x: pose.x + cos * reach, y: pose.height + parcel.y * CUBE_SCALE, z: pose.z + sin * reach };
          Object.assign(parcel, { carried: false, cellX: x, cellY: y });
        }
        const e = between(t, 0.45, delivered ? 0.8 : 0.88);
        parcel.x = mix(released.x, x, smooth(e));
        parcel.z = mix(released.z, y, smooth(e));
        parcel.y = mix(released.y, ground, e * e);
        if (delivered) {
          const sink = between(t, 0.8, 0.95);
          parcel.y -= sink * 0.25;
          parcel.scale = 1 - sink;
          if (sink === 1) pose.parcels = pose.parcels.filter((p) => p !== parcel);
        }
        restArms(pose, between(t, 0.5, 0.75), 1.4);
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

function drive(pose, world, sign) {
  const from = { ...pose };
  const { cos, sin } = heading(pose);
  const pushed = sign > 0 && isLanded(world) ? pose.parcels.find((p) => !p.carried && p.cellX === world.x && p.cellY === world.y) : null;
  const flying = pose.rotors > 0;
  // Flying onto a roof of the same height is a landing.
  const rotors = isLanded(world) ? 0 : 1;
  return {
    ms: 560,
    frame(t) {
      const e = smooth(t);
      pose.x = mix(from.x, world.x, e);
      pose.z = mix(from.z, world.y, e);
      pose.wheels = from.wheels + (flying ? 0 : (sign * e) / 0.08);
      pose.look = from.look * Math.max(1 - t * 2.5, 0);
      pose.rotors = mix(from.rotors, rotors, smooth(rotors > from.rotors ? between(t, 0, 0.3) : between(t, 0.7, 1)));
      pose.tilt = Math.sin(t * FULL_TURN) * 0.03 - (flying ? Math.sin(t * Math.PI) * 0.12 * sign : 0);
      if (!pushed) return;
      // The bumper nudges the parcel, so the two never overlap.
      const reach = (pose.x - world.x) * cos + (pose.z - world.y) * sin + 0.132;
      if (reach > 0) { pushed.x = world.x + cos * reach; pushed.z = world.y + sin * reach; }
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
