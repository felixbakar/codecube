import { CubeActor } from '../scene/actor.js';
import { MOOD } from '../scene/materials.js';
import { chain, clamp, mix, translate, turnZ } from '../scene/math.js';
import { FLOOR, OUTDOORS } from '../scene/stages/floors.js';
import { orbit } from '../scene/view.js';
import { flowers, isAcrossTheRoad, meadow, pieces, spinning, still, together } from './parts.js';

const SETTING = {
  light: OUTDOORS,
  floor: { kind: FLOOR.MEADOW, dark: [0.3, 0.45, 0.2], light: [0.45, 0.6, 0.28], mirror: false },
  sky: [0.68, 0.82, 0.93],
};
const NEAR = { target: [2.45, 0.42, 1.15], distance: 11.9, pitch: 0.42 };
const FAR = { target: [2.3, 0.42, 2.3], distance: 14.8, pitch: 0.47 };
const CLEAR_AIR = 3.6; // how far behind the middle of the picture the fog begins
const REST_MS = 14000; // how long the farm stays alive before the picture stands still, to save battery

/** The farm on the start page, with everything the player has built. */
export class FarmScene {
  constructor(view) {
    this.view = view;
    this.maxYaw = Math.PI;
    this.cube = new CubeActor(view.renderer);
    this.meadow = view.renderer.mesh(meadow);
    this.farm = null;    // one mesh with all pieces that stand still
    this.spinners = [];  // { name, mesh }
    this.flowers = null;
    this.stepBack = 0;
    this.pose = CubeActor.pose({ x: 1.85, z: 2.35, angle: 62 });
  }

  /** `names` are the pieces that stand on the farm, see parts.js. */
  show(names, flowerCount) {
    this.view.use(this);
    const { renderer } = this.view;
    const key = `${names.join()} ${flowerCount}`;
    if (key !== this.key) {
      this.key = key;
      for (const mesh of [this.farm, this.flowers, ...this.spinners.map((spinner) => spinner.mesh)]) if (mesh) renderer.remove(mesh);
      this.farm = renderer.mesh(together(still(names)));
      this.flowers = renderer.mesh(flowers(flowerCount));
      this.spinners = spinning(names).map((name) => ({ name, mesh: renderer.mesh(pieces[name].build) }));
      this.stepBack = names.some(isAcrossTheRoad) ? 1 : 0;
    }
    this.pose.look = this.#gaze();
    this.view.draw();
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
    const target = NEAR.target.map((from, i) => mix(from, FAR.target[i], this.stepBack));
    return orbit({ target, distance: this.#between('distance'), pitch: this.#between('pitch'), halfAngleTan: Math.tan(0.3), aspect: 1.25 })(yaw, aspect);
  }

  look() {
    return { setting: { ...SETTING, fog: this.#between('distance') + CLEAR_AIR }, beacon: [1, 0.62, 0.1], holes: [], ...CubeActor.shade(this.pose), altitude: 9 }; // no floor arrow here
  }

  items() {
    this.pose.look = this.#gaze();
    const turned = turnZ(performance.now() * 0.0012);
    return [
      ...[this.meadow, this.farm, this.flowers].map((mesh) => ({ mesh, matrix: translate(0, 0, 0) })),
      ...this.spinners.map(({ name, mesh }) => ({ mesh, matrix: chain(translate(...pieces[name].spins.center), turned) })),
      ...this.cube.items(this.pose),
    ];
  }

  // --- Internals ----------------------------------------------------------------
  #between(key) { return mix(NEAR[key], FAR[key], this.stepBack); }

  #gaze() {
    const turn = Math.PI / 2 - this.view.yaw - (this.pose.angle * Math.PI) / 180;
    return clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -1.15, 1.15);
  }
}
