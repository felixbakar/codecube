import { CubeActor } from '../scene/actor.js';
import { MOOD } from '../scene/materials.js';
import { chain, clamp, mix, scale, smooth, translate, turnZ } from '../scene/math.js';
import { FLOOR, OUTDOORS } from '../scene/stages/floors.js';
import { orbit } from '../scene/view.js';
import { ACROSS_THE_ROAD, flowers, meadow, parts } from './parts.js';

const SETTING = {
  light: OUTDOORS,
  floor: { kind: FLOOR.MEADOW, dark: [0.3, 0.45, 0.2], light: [0.45, 0.6, 0.28], mirror: false },
  sky: [0.68, 0.82, 0.93],
};
const NOTHING = [0, 0, 0];
const NEAR = { target: [2.45, 0.42, 1.15], distance: 11.9, pitch: 0.42 };
const FAR = { target: [2.3, 0.42, 2.3], distance: 14.8, pitch: 0.47 };
const CLEAR_AIR = 3.6; // how far behind the middle of the picture the fog begins
const REST_MS = 14000; // how long the farm stays alive before the picture stands still, to save battery

/** The farm on the start page. Shows the first `count` parts, and can raise new ones. */
export class FarmScene {
  constructor(view) {
    this.view = view;
    this.maxYaw = Math.PI;
    this.cube = new CubeActor(view.renderer);
    this.meadow = view.renderer.mesh(meadow);
    this.built = [];   // one mesh for each part that stands
    this.flowers = null;
    this.rising = null; // { mesh, part, size, lift }
    this.pose = CubeActor.pose({ x: 0.9, z: 1.9, angle: 60 });
  }

  /** Draws the farm with `count` parts and `flowerCount` flowers, without animation. */
  show(count, flowerCount) {
    this.view.use(this);
    this.stepBack = count > ACROSS_THE_ROAD ? 1 : 0;
    const { renderer } = this.view;
    for (const { mesh } of this.built.splice(count)) renderer.remove(mesh);
    while (this.built.length < Math.min(count, parts.length)) this.built.push(this.#make(parts[this.built.length]));
    if (this.flowers) renderer.remove(this.flowers);
    this.flowers = renderer.mesh(flowers(flowerCount));
    this.#standBy(parts[Math.max(Math.min(count, parts.length) - 1, 0)]);
    this.view.draw();
  }

  /** Builds the next parts one after another. `onPart(part)` is called as each one starts. */
  raise(howMany, onPart, done) {
    const part = parts[this.built.length];
    const stepBack = this.built.length === ACROSS_THE_ROAD;
    if (!howMany || !part) { done?.(); this.rest(); return; }
    onPart(part);
    const made = this.#make(part);
    const from = { ...this.pose };
    const [x, z] = part.at;
    const far = Math.hypot(x - from.x, z - from.z);
    Object.assign(this.pose, { mood: MOOD.calm, eyes: 1, mouth: 1.1 });
    this.view.animate({
      ms: 2300,
      frame: (t) => {
        if (stepBack) this.stepBack = t * 1.6;
        // The cube rolls over, and the part grows out of the ground.
        const drive = smooth(clamp(t / 0.35, 0, 1));
        this.pose.x = mix(from.x, x, drive);
        this.pose.z = mix(from.z, z, drive);
        this.pose.wheels = from.wheels + (far * drive) / 0.08;
        const grow = clamp((t - 0.35) / 0.35, 0, 1);
        this.rising = grow > 0 ? { ...made, size: overshoot(grow) } : null;
        const joy = clamp((t - 0.62) / 0.38, 0, 1);
        if (joy > 0) Object.assign(this.pose, { mood: MOOD.happy, eyes: 0.5, mouth: 2.6, height: Math.abs(Math.sin(joy * 9.42)) * 0.12 * (1 - joy), arm: 1 + 1.9 * Math.sin(joy * Math.PI) });
      },
      done: () => {
        this.rising = null;
        this.built.push(made);
        this.raise(howMany - 1, onPart, done);
      },
    });
  }

  /** The cube blinks and looks around, and the sails turn. */
  rest() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { angle } = this.pose;
    this.view.animate({
      ms: REST_MS,
      frame: (t) => {
        const s = (t * REST_MS) / 1000;
        this.pose.eyes = s % 3.1 > 2.95 ? 0.1 : 1;
        this.pose.angle = angle + Math.sin(s * 0.7) * 16 * Math.min(1, s, (1 - t) * 6);
      },
      done: () => { this.pose.eyes = 1; this.pose.angle = angle; this.view.draw(); },
    });
  }

  /** Steps back when the farm grows across the road. */
  camera(yaw, aspect) {
    const e = smooth(clamp(this.stepBack, 0, 1));
    const target = NEAR.target.map((from, i) => mix(from, FAR.target[i], e));
    return orbit({ target, distance: this.#between('distance'), pitch: this.#between('pitch'), halfAngleTan: Math.tan(0.3), aspect: 1.25 })(yaw, aspect);
  }

  look() {
    return { setting: { ...SETTING, fog: this.#between('distance') + CLEAR_AIR }, beacon: [1, 0.62, 0.1], holes: [], ...CubeActor.shade(this.pose), altitude: 9 }; // no floor arrow here
  }

  items() {
    this.pose.look = this.#gaze();
    const items = [{ mesh: this.meadow, matrix: translate(0, 0, 0) }, ...this.cube.items(this.pose)];
    if (this.flowers) items.push({ mesh: this.flowers, matrix: translate(0, 0, 0) });
    for (const made of this.built) items.push({ mesh: made.mesh, matrix: this.#place(made.part) });
    if (this.rising) items.push({ mesh: this.rising.mesh, matrix: chain(this.#place(this.rising.part), scale(1, this.rising.size, 1)) });
    return items;
  }

  // --- Internals ----------------------------------------------------------------
  #between(key) { return mix(NEAR[key], FAR[key], smooth(clamp(this.stepBack, 0, 1))); }

  #make(part) { return { part, mesh: this.view.renderer.mesh(part.build) }; }

  #place({ spins }) {
    return chain(translate(...(spins?.center ?? NOTHING)), turnZ(spins ? performance.now() * 0.0012 : 0));
  }

  #standBy(part) {
    [this.pose.x, this.pose.z] = part.at;
    this.pose.look = this.#gaze();
  }

  #gaze() {
    const turn = Math.PI / 2 - this.view.yaw - (this.pose.angle * Math.PI) / 180;
    return clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -1.15, 1.15);
  }
}

/** Grows a little too far and settles, like something with weight. */
function overshoot(t) { return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; }
