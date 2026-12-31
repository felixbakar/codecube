import { CUBE_SCALE, animations } from './animations.js';
import { MOOD } from './materials.js';
import { chain, clamp, lookAt, scale, translate, turnY, turnZ } from './math.js';
import { arm, base, beacon, body, JOINT, numberBars, pixel, wheel } from './models/cube.js';
import { hall } from './models/hall.js';
import { levelProps } from './models/obstacles.js';
import { parcel } from './models/parcel.js';
import { QUALITY, Renderer } from './renderer.js';

const VIEW = { target: [2.5, 0.2, 1.24], distance: 16.7, pitch: 0.84, halfAngleTan: Math.tan(0.17), aspect: 1.24 };
const MAX_YAW = 0.7;
const TAP_SLOP = 8;       // px a finger may move and still count as a tap
const SLOW_FRAME = 34;    // ms, average above this lowers the quality

/**
 * The 3D view of a world. It knows nothing about C++ or levels:
 *   show(world)                 draw a world from scratch
 *   perform(action, world, done) animate one command
 *   react(name)                 crash, cheer or puzzled
 *   onTapCell = (x, y) => {}    called when a cell is tapped
 */
export class Scene {
  constructor(canvas, { quality = 0, speed = () => 1, onQuality } = {}) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.renderer.onRestore = () => this.draw();
    this.quality = quality;
    this.speed = speed;
    this.onQuality = onQuality;
    this.onTapCell = null;
    this.yaw = 0;
    this.playing = null;
    this.props = null;

    const r = this.renderer;
    this.meshes = {
      hall: r.mesh(hall), base: r.mesh(base), body: r.mesh(body), arm: r.mesh(arm), wheel: r.mesh(wheel),
      pixel: r.mesh(pixel), beacon: r.mesh(beacon), parcel: r.mesh(parcel(false)), redParcel: r.mesh(parcel(true)),
    };
    this.#listen();
    this.resize = new ResizeObserver(() => { if (!this.playing) this.draw(); });
    this.resize.observe(canvas);
  }

  show(world) {
    this.playing = null;
    if (this.props) this.renderer.remove(this.props);
    this.props = this.renderer.mesh(levelProps(world));
    this.pose = {
      x: world.x, z: world.y, height: 0, angle: world.angle, bump: 0, tilt: 0, wheels: 0,
      arm: 1, armStretch: 1, look: 0, eyes: 1, mouth: 1.1, mood: MOOD.calm, number: null, stacked: 0,
      parcels: world.boxes.map((box, i) => ({ cellX: box.x, cellY: box.y, red: box.red, x: box.x, z: box.y, spin: ((i * 1.7) % 1 - 0.5) * 0.16, carried: false })),
      gaze: () => this.#gaze(),
    };
    this.pose.look = this.#gaze();
    this.draw();
  }

  perform(action, world, done) {
    const { name, ...data } = typeof action === 'string' ? { name: action } : action;
    this.#play(animations[name](this.pose, world, data), { running: true, done });
  }

  react(name) { this.#play(animations[name](this.pose), { running: false }); }

  /** Freezes whatever is moving. */
  stop() { this.playing = null; }

  destroy() {
    this.stop();
    this.resize.disconnect();
    this.renderer.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  draw() {
    if (!this.pose || !this.canvas.clientWidth) return;
    const angle = (this.pose.angle * Math.PI) / 180;
    this.renderer.render(this.#items(), this.#camera(), {
      quality: this.quality,
      face: this.pose.mood,
      beacon: this.beaconOn ? [1, 0.62, 0.1] : [0.55, 0.25, 0.04],
      cube: [this.pose.x - Math.cos(angle) * 0.22, this.pose.z - Math.sin(angle) * 0.22, Math.cos(angle), Math.sin(angle)],
    });
  }

  /** Which cell a point on the page is over, or null. */
  cellAt(clientX, clientY) {
    const box = this.canvas.getBoundingClientRect();
    const { eye, target, halfAngleTan } = this.#camera();
    const { side, up, back } = lookAt(eye, target);
    const u = (((clientX - box.left) / box.width) * 2 - 1) * halfAngleTan * (box.width / box.height);
    const v = (1 - ((clientY - box.top) / box.height) * 2) * halfAngleTan;
    const ray = [0, 1, 2].map((i) => side[i] * u + up[i] * v - back[i]);
    const t = -eye[1] / ray[1];
    const x = Math.round(eye[0] + ray[0] * t);
    const y = Math.round(eye[2] + ray[2] * t);
    return x >= 0 && y >= 0 && x < 6 && y < 4 ? { x, y } : null;
  }

  // --- Internals ----------------------------------------------------------------
  #play({ ms, frame }, { running, done }) {
    const token = {};
    this.playing = token;
    const duration = ms / (running ? this.speed() : 1);
    let start = 0;
    let last = 0;
    let frames = 0;
    const tick = (now) => {
      if (this.playing !== token) return;
      if (!start) start = now;
      const t = Math.min((now - start) / duration, 1);
      frame(t);
      this.beaconOn = running && Math.floor(now / 220) % 2 === 0;
      this.draw();
      if (last) frames++;
      last = now;
      if (t < 1) { requestAnimationFrame(tick); return; }
      this.playing = null;
      this.#watchSpeed((last - start) / Math.max(frames, 1), frames);
      done?.();
    };
    requestAnimationFrame(tick);
  }

  /** Lowers the quality after a few slow animations in a row. */
  #watchSpeed(average, frames) {
    if (frames < 5) return;
    this.slow = average > SLOW_FRAME ? (this.slow ?? 0) + 1 : 0;
    if (this.slow < 3 || this.quality >= QUALITY.length - 1) return;
    this.slow = 0;
    this.quality++;
    this.onQuality?.(this.quality);
  }

  /** How far the body has to turn to look at the player. */
  #gaze() {
    const turn = Math.PI / 2 - this.yaw - (this.pose.angle * Math.PI) / 180;
    return clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -1.15, 1.15);
  }

  #camera() {
    const aspect = this.canvas.clientWidth / this.canvas.clientHeight;
    const distance = VIEW.distance * Math.max(1, VIEW.aspect / aspect);
    const [x, y, z] = VIEW.target;
    const flat = Math.cos(VIEW.pitch) * distance;
    return {
      target: VIEW.target,
      halfAngleTan: VIEW.halfAngleTan,
      eye: [x + Math.sin(this.yaw) * flat, y + Math.sin(VIEW.pitch) * distance, z + Math.cos(this.yaw) * flat],
    };
  }

  #items() {
    const { pose, meshes } = this;
    const angle = (pose.angle * Math.PI) / 180;
    const forward = pose.bump - 0.08;
    const root = chain(
      translate(pose.x + Math.cos(angle) * forward, pose.height, pose.z + Math.sin(angle) * forward),
      turnY(angle), turnZ(pose.tilt), scale(CUBE_SCALE, CUBE_SCALE, CUBE_SCALE),
    );
    const upper = chain(root, translate(JOINT.bodyX, 0, 0), turnY(pose.look));
    const items = [
      { mesh: meshes.hall, matrix: translate(0, 0, 0) },
      { mesh: this.props, matrix: translate(0, 0, 0) },
      { mesh: meshes.base, matrix: root },
      { mesh: meshes.body, matrix: upper },
      { mesh: meshes.beacon, matrix: chain(upper, translate(...JOINT.beacon)) },
    ];
    const light = (y, z, height, width) => items.push({ mesh: meshes.pixel, matrix: chain(upper, translate(JOINT.screenX, y, z), scale(1, height / 0.1, width / 0.1)) });
    if (pose.number === null) {
      light(JOINT.mouthY, 0, 0.016, 0.062 * pose.mouth);
      for (const side of [-1, 1]) light(JOINT.eyes.y, side * JOINT.eyes.z, 0.095 * pose.eyes, 0.062);
    } else for (const bar of numberBars(pose.number)) light(bar.y, bar.z, bar.height, bar.width);

    const [sx, sy, sz] = JOINT.shoulder;
    for (const side of [-1, 1]) {
      items.push({ mesh: meshes.arm, matrix: chain(upper, translate(sx, sy, side * sz), turnZ(pose.arm), scale(1, pose.armStretch, side)) });
      for (const end of [-1, 1]) {
        const { x, y, z } = JOINT.wheel;
        items.push({ mesh: meshes.wheel, matrix: chain(root, translate(JOINT.bodyX + end * x, y, side * z), turnZ(-pose.wheels)) });
      }
    }
    for (const p of pose.parcels) {
      const mesh = p.red ? meshes.redParcel : meshes.parcel;
      items.push(p.carried
        ? { mesh, matrix: chain(upper, translate(p.x, p.y, 0), scale(1 / CUBE_SCALE, 1 / CUBE_SCALE, 1 / CUBE_SCALE)) }
        : { mesh, matrix: chain(translate(p.x, 0.112, p.z), turnY(p.spin)) });
    }
    return items;
  }

  #listen() {
    const { canvas } = this;
    let drag = null;
    canvas.addEventListener('pointerdown', (event) => {
      drag = { x: event.clientX, y: event.clientY, yaw: this.yaw, moved: false };
      canvas.setPointerCapture?.(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      if (Math.abs(dx) > TAP_SLOP) drag.moved = true;
      if (!drag.moved) return;
      this.yaw = clamp(drag.yaw - dx * 0.006, -MAX_YAW, MAX_YAW);
      if (!this.playing) this.draw();
    });
    canvas.addEventListener('pointerup', (event) => {
      if (drag && !drag.moved && Math.abs(event.clientY - drag.y) < TAP_SLOP && this.onTapCell) {
        const cell = this.cellAt(event.clientX, event.clientY);
        if (cell) this.onTapCell(cell.x, cell.y);
      }
      drag = null;
    });
    canvas.addEventListener('pointercancel', () => { drag = null; });
  }
}
