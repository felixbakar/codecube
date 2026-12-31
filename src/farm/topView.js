import { Shape } from '../scene/geometry.js';
import { AREAS } from './areas.js';
import { meadow, pieces, ROCKET_PIECES } from './parts.js';

const GRASS = '#8fb35a';

/**
 * The farm seen straight from above, drawn from the same models as in 3D. Used
 * when a browser has no WebGL. Triangles are painted from the ground and up, so
 * what is highest ends up on top.
 */
export class TopView {
  /** `left`, `top`, `width` and `height` are the part of the farm to show, in its own coordinates. */
  constructor({ left, top, width, height, scale }) {
    Object.assign(this, { left, top, scale });
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.round(width * scale);
    this.canvas.height = Math.round(height * scale);
    this.pen = this.canvas.getContext('2d');
    this.pen.fillStyle = GRASS;
    this.pen.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.paint(meadow);
  }

  static of(area, { left, top, width, height, scale }) {
    const { x, z } = AREAS[area];
    return new TopView({ left: left + x, top: top + z, width, height, scale });
  }

  /** Adds pieces by name. */
  add(names) { this.paint((shape) => names.forEach((name) => addAt(shape, pieces[name]))); }

  toImage() { return this.canvas.toDataURL('image/png'); }

  /** Paints a model on top of what is already there. */
  paint(build) {
    const shape = new Shape();
    build(shape);
    const triangles = [];
    for (let i = 0; i < shape.vertices.length; i += 3) triangles.push(shape.vertices.slice(i, i + 3));
    const height = (corners) => corners.reduce((sum, corner) => sum + corner[1], 0);
    triangles.sort((a, b) => height(a) - height(b));
    const { pen, left, top, scale } = this;
    for (const corners of triangles) {
      const [, , , , up, , r, g, b] = corners[0];
      if (up < -0.2) continue; // the underside
      const light = 245 * (0.72 + 0.34 * up);
      pen.fillStyle = `rgb(${Math.min(r * light, 255)} ${Math.min(g * light, 255)} ${Math.min(b * light, 255)})`;
      pen.beginPath();
      corners.forEach(([x, , z], i) => pen[i ? 'lineTo' : 'moveTo']((x - left) * scale, (z - top) * scale));
      pen.fill();
    }
  }
}

/** Pieces that spin are built around their own middle. Triangles can share corners, so each one is only moved once. */
function addAt(shape, { build, spins }) {
  const from = shape.vertices.length;
  build(shape);
  if (!spins) return;
  const [x, y, z] = spins.center;
  for (const vertex of new Set(shape.vertices.slice(from))) { vertex[0] += x; vertex[1] += y; vertex[2] += z; }
}

/** What stands on the farm in a world right now. */
export const standingNow = (farm) => [...farm.standing, ...farm.built].filter((name) => farm.rocket !== 'gone' || !ROCKET_PIECES.includes(name));
