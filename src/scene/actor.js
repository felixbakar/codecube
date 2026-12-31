import { CUBE_SCALE } from './animations.js';
import { MOOD } from './materials.js';
import { chain, scale, translate, turnY, turnZ } from './math.js';
import { arm, base, beacon, body, JOINT, numberBars, pixel, propeller, rotorArm, wheel } from './models/cube.js';

/** The cube as meshes and joints. Both the levels and the farm draw it from a pose. */
export class CubeActor {
  constructor(renderer) {
    const mesh = (build) => renderer.mesh(build);
    this.meshes = { base: mesh(base), body: mesh(body), arm: mesh(arm), wheel: mesh(wheel), pixel: mesh(pixel), beacon: mesh(beacon), rotorArm: mesh(rotorArm), propeller: mesh(propeller) };
  }

  static pose(values) {
    return {
      x: 0, z: 0, height: 0, angle: 0, bump: 0, tilt: 0, wheels: 0, rotors: 0, spin: 0,
      arm: 1, armStretch: 1, look: 0, eyes: 1, mouth: 1.1, mood: MOOD.calm, number: null, badge: false, ...values,
    };
  }

  /** Matrix of the upper body, which parcels on the roof follow. */
  upper(pose) { return chain(this.#root(pose), translate(JOINT.bodyX, 0, 0), turnY(pose.look)); }

  #root(pose) {
    const angle = (pose.angle * Math.PI) / 180;
    const forward = pose.bump - 0.08;
    return chain(
      translate(pose.x + Math.cos(angle) * forward, pose.height, pose.z + Math.sin(angle) * forward),
      turnY(angle), turnZ(pose.tilt), scale(CUBE_SCALE, CUBE_SCALE, CUBE_SCALE),
    );
  }

  items(pose) {
    const { meshes } = this;
    const root = this.#root(pose);
    const upper = this.upper(pose);
    const items = [
      { mesh: meshes.base, matrix: root },
      { mesh: meshes.body, matrix: upper },
      { mesh: meshes.beacon, matrix: chain(upper, translate(...JOINT.beacon)) },
    ];
    const light = (y, z, height, width) => items.push({ mesh: meshes.pixel, matrix: chain(upper, translate(JOINT.screenX, y, z), scale(1, height / 0.1, width / 0.1)) });
    if (pose.number !== null) for (const bar of numberBars(pose.number)) light(bar.y, bar.z, bar.height, bar.width);
    else if (pose.badge) light(0.36, 0, 0.15, 0.2);
    else {
      light(JOINT.mouthY, 0, 0.016, 0.062 * pose.mouth);
      for (const side of [-1, 1]) light(JOINT.eyes.y, side * JOINT.eyes.z, 0.095 * pose.eyes, 0.062);
    }

    const [sx, sy, sz] = JOINT.shoulder;
    for (const side of [-1, 1]) {
      items.push({ mesh: meshes.arm, matrix: chain(upper, translate(sx, sy, side * sz), turnZ(pose.arm), scale(1, pose.armStretch, side)) });
      for (const end of [-1, 1]) {
        const { x, y, z } = JOINT.wheel;
        items.push({ mesh: meshes.wheel, matrix: chain(root, translate(JOINT.bodyX + end * x, y, side * z), turnZ(-pose.wheels)) });
        if (pose.rotors > 0.02) {
          const joint = chain(upper, translate(end * JOINT.rotor.x * pose.rotors, JOINT.rotor.y, side * JOINT.rotor.z * pose.rotors));
          const size = scale(pose.rotors, 1, pose.rotors);
          items.push({ mesh: meshes.rotorArm, matrix: chain(joint, scale(end * pose.rotors, 1, side * pose.rotors)) });
          items.push({ mesh: meshes.propeller, matrix: chain(joint, turnY(pose.spin * end * side), size) });
        }
      }
    }
    return items;
  }

  /** What the floor shader needs to know about the cube. */
  static shade(pose) {
    const angle = (pose.angle * Math.PI) / 180;
    return { cube: [pose.x - Math.cos(angle) * 0.22, pose.z - Math.sin(angle) * 0.22, Math.cos(angle), Math.sin(angle)], altitude: pose.height, face: pose.mood };
  }
}
