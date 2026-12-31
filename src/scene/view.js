import { clamp, lookAt } from './math.js';
import { QUALITY, Renderer } from './renderer.js';

const TAP_SLOP = 8;       // px a finger may move and still count as a tap
const SLOW_FRAME = 34;    // ms, average above this lowers the quality

/**
 * The canvas and everything around it that all 3D pictures share: drawing,
 * animation frames, turning with a finger and quality.
 *
 * What it shows comes from a director: an object with
 *   camera(yaw, aspect)  → { eye, target, halfAngleTan }
 *   items()              → [{ mesh, matrix }]
 *   look()               → see Renderer.render
 *   maxYaw               how far it can be turned
 *   onTap(ground)        optional, gets the point on the ground that was tapped
 */
export class View {
  constructor(canvas, { quality = 0, onQuality } = {}) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.renderer.onRestore = () => this.draw();
    this.quality = quality;
    this.onQuality = onQuality;
    this.director = null;
    this.playing = null;
    this.yaw = 0;
    this.#listen();
    new ResizeObserver(() => { if (!this.playing) this.draw(); }).observe(canvas);
  }

  /** Puts a new director in charge. */
  use(director) {
    if (this.director !== director) this.yaw = 0;
    this.director = director;
    this.playing = null;
  }

  draw() {
    const { director, canvas } = this;
    if (!director || !canvas.clientWidth) return;
    this.renderer.render(director.items(), this.#camera(), { quality: this.quality, ...director.look() });
  }

  /** Runs frame(t) from 0 to 1 over `ms`, then done(). A new animation replaces the old one. */
  animate({ ms, frame, done }) {
    const token = {};
    this.playing = token;
    let start = 0;
    let last = 0;
    let frames = 0;
    const tick = (now) => {
      if (this.playing !== token) return;
      if (!start) start = now;
      const t = Math.min((now - start) / ms, 1);
      frame(t, now);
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

  stop() { this.playing = null; }

  /** The point on the ground under a finger, or null. */
  groundAt(clientX, clientY) {
    const box = this.canvas.getBoundingClientRect();
    const { eye, target, halfAngleTan } = this.#camera();
    const { side, up, back } = lookAt(eye, target);
    const u = (((clientX - box.left) / box.width) * 2 - 1) * halfAngleTan * (box.width / box.height);
    const v = (1 - ((clientY - box.top) / box.height) * 2) * halfAngleTan;
    const ray = [0, 1, 2].map((i) => side[i] * u + up[i] * v - back[i]);
    if (ray[1] >= 0) return null;
    const t = -eye[1] / ray[1];
    return { x: eye[0] + ray[0] * t, z: eye[2] + ray[2] * t };
  }

  #camera() {
    return this.director.camera(this.yaw, this.canvas.clientWidth / this.canvas.clientHeight);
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

  #listen() {
    const { canvas } = this;
    let drag = null;
    canvas.addEventListener('pointerdown', (event) => {
      drag = { x: event.clientX, y: event.clientY, yaw: this.yaw, moved: false };
      canvas.setPointerCapture?.(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!drag || !this.director) return;
      const dx = event.clientX - drag.x;
      if (Math.abs(dx) > TAP_SLOP) drag.moved = true;
      if (!drag.moved) return;
      const { maxYaw } = this.director;
      this.yaw = clamp(drag.yaw - dx * 0.006, -maxYaw, maxYaw);
      if (!this.playing) this.draw();
    });
    canvas.addEventListener('pointerup', (event) => {
      if (drag && !drag.moved && Math.abs(event.clientY - drag.y) < TAP_SLOP && this.director?.onTap) {
        const ground = this.groundAt(event.clientX, event.clientY);
        if (ground) this.director.onTap(ground);
      }
      drag = null;
    });
    canvas.addEventListener('pointercancel', () => { drag = null; });
  }
}

/** Camera that circles a point. It backs off when the picture is narrow, so the width always fits. */
export function orbit({ target, distance, pitch, halfAngleTan, aspect }) {
  return (yaw, currentAspect) => {
    const reach = distance * Math.max(1, aspect / currentAspect);
    const flat = Math.cos(pitch) * reach;
    return { target, halfAngleTan, eye: [target[0] + Math.sin(yaw) * flat, target[1] + Math.sin(pitch) * reach, target[2] + Math.cos(yaw) * flat] };
  };
}
