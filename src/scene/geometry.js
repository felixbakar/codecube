import { normalize } from './math.js';

const FLAT = [0, 0];
const BEVEL = [-1, 0, 0, 1];
const ROUND = [-1, -0.414, 0, 0, 0.414, 1];

/**
 * Collects triangles for one mesh. Vertex layout, 10 floats:
 * position (3), normal (3), color (3), material (1).
 */
export class Shape {
  constructor() { this.vertices = []; }

  /** Box centered on `at`. `radius` rounds the edges, `round` makes them extra smooth. */
  box(at, size, { color, material = 0.3, radius = 0, round = false }) {
    const half = size.map((s) => s / 2);
    const r = Math.min(radius, ...half);
    const tilt = round ? ROUND : r ? BEVEL : FLAT;
    const n = tilt.length;
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      for (const side of [-1, 1]) {
        const corner = (i, j) => {
          let normal = [0, 0, 0];
          normal[axis] = side; normal[u] = tilt[i]; normal[v] = tilt[j];
          normal = normalize(normal);
          const sign = [0, 0, 0];
          sign[axis] = side; sign[u] = i < n / 2 ? -1 : 1; sign[v] = j < n / 2 ? -1 : 1;
          const position = at.map((c, k) => c + sign[k] * (half[k] - r) + normal[k] * r);
          return [...position, ...normal, ...color, material];
        };
        for (let i = 0; i < n - 1; i++) {
          for (let j = 0; j < n - 1; j++) {
            const a = corner(i, j), b = corner(i + 1, j), c = corner(i + 1, j + 1), d = corner(i, j + 1);
            this.vertices.push(a, b, c, a, c, d);
          }
        }
      }
    }
    return this;
  }

  /** Cylinder along an axis: 0 = x, 1 = y, 2 = z. */
  cylinder(at, axis, radius, length, { color, material = 0.3, sides = 20 }) {
    const u = (axis + 1) % 3;
    const v = (axis + 2) % 3;
    const point = (angle, end, r, cap) => {
      const p = [...at];
      const normal = [0, 0, 0];
      p[axis] += (end * length) / 2;
      p[u] += Math.cos(angle) * r;
      p[v] += Math.sin(angle) * r;
      if (cap) normal[axis] = end;
      else { normal[u] = Math.cos(angle); normal[v] = Math.sin(angle); }
      return [...p, ...normal, ...color, material];
    };
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const b = ((i + 1) / sides) * Math.PI * 2;
      this.vertices.push(point(a, -1, radius), point(b, -1, radius), point(b, 1, radius), point(a, -1, radius), point(b, 1, radius), point(a, 1, radius));
      for (const end of [-1, 1]) this.vertices.push(point(0, end, 0, true), point(a, end, radius, true), point(b, end, radius, true));
    }
    return this;
  }

  /** Flat ring lying on the floor. */
  ring([x, y, z], inner, outer, { color, material, sides = 40 }) {
    const point = (angle, r) => [x + Math.cos(angle) * r, y, z + Math.sin(angle) * r, 0, 1, 0, ...color, material];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const b = ((i + 1) / sides) * Math.PI * 2;
      this.vertices.push(point(a, inner), point(b, inner), point(b, outer), point(a, inner), point(b, outer), point(a, outer));
    }
    return this;
  }

  toArray() {
    const out = new Float32Array(this.vertices.length * 10);
    this.vertices.forEach((vertex, i) => out.set(vertex, i * 10));
    return out;
  }
}
