import { JOINT } from './models/cube.js';
import { MOOD } from './materials.js';
import { mix, smooth } from './math.js';

export const CUBE_SCALE = 1.12;
const PARCEL_STEP = 0.199; // height each parcel adds to the stack on the roof
const REST_ARM = 1;
const FULL_TURN = Math.PI * 2;

/**
 * Every animation, by name. Commands in src/game/commands.js return these names.
 *
 * Each entry is (pose, world, action) => { ms, frame(t) } where t runs from 0 to
 * 1. `pose` is what the scene draws, `world` is the state after the command.
 * To add one: write a function here and return its name from a command.
 */
export const animations = {
  forward(pose, world) {
    const from = { ...pose };
    const { cos, sin } = heading(pose);
    const pushed = pose.parcels.find((p) => !p.carried && p.cellX === world.x && p.cellY === world.y);
    return {
      ms: 560,
      frame(t) {
        const e = smooth(t);
        pose.x = mix(from.x, world.x, e);
        pose.z = mix(from.z, world.y, e);
        pose.wheels = from.wheels + e / 0.08;
        pose.look = from.look * Math.max(1 - t * 2.5, 0);
        pose.tilt = Math.sin(t * FULL_TURN) * 0.03;
        if (!pushed) return;
        // The bumper nudges the parcel, so the two never overlap.
        const reach = (pose.x - world.x) * cos + (pose.z - world.y) * sin + 0.132;
        if (reach > 0) { pushed.x = world.x + cos * reach; pushed.z = world.y + sin * reach; }
      },
    };
  },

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

  pickUp(pose, world) {
    const from = { ...pose };
    const { cos, sin } = heading(pose);
    const parcel = pose.parcels.find((p) => !p.carried && p.cellX === world.x && p.cellY === world.y);
    const top = JOINT.roof + pose.stacked++ * PARCEL_STEP;
    let gripX = 0.33;
    const armsFollow = () => {
      const dx = parcel.x - JOINT.shoulder[0];
      const dy = parcel.y - JOINT.shoulder[1];
      pose.arm = Math.atan2(dx, -dy);
      if (pose.arm < -1) pose.arm += FULL_TURN;
      pose.armStretch = Math.hypot(dx, dy) / JOINT.armLength;
    };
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
          armsFollow();
        } else if (t < 0.86) {
          parcel.x = 0;
          parcel.y = top + 0.08 * (1 - smooth((t - 0.75) / 0.11));
          armsFollow();
        } else {
          parcel.x = 0;
          parcel.y = top;
          pose.arm = mix(3.4, REST_ARM, smooth((t - 0.86) / 0.14));
          pose.armStretch = 1;
        }
      },
    };
  },

  report(pose, world, action) {
    const from = pose.look;
    const towardsPlayer = pose.gaze();
    pose.number = action.value;
    return { ms: 900, frame(t) { pose.look = mix(from, towardsPlayer, smooth(Math.min(t * 2.5, 1))); } };
  },

  // --- Reactions, played when a run ends ---------------------------------------
  crash(pose) {
    const wheels = pose.wheels;
    Object.assign(pose, { mood: MOOD.angry, mouth: 0.5, armStretch: 1 });
    return {
      ms: 520,
      frame(t) {
        pose.bump = t < 0.3 ? smooth(t / 0.3) * 0.2 : 0.2 * (1 - smooth((t - 0.3) / 0.7));
        pose.tilt = t < 0.3 ? 0 : Math.sin((t - 0.3) * 22) * 0.06 * (1 - t);
        pose.look = Math.sin(t * 25) * 0.25 * (1 - t);
        pose.wheels = wheels + pose.bump / 0.08;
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
        pose.height = Math.abs(Math.sin(t * 9.42)) * 0.13 * (1 - t);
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
