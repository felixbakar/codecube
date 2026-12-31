import { AREAS } from '../farm/areas.js';
import { pieces, ROCKET_PIECES, spinning, still, together } from '../farm/parts.js';
import { Shape } from './geometry.js';
import { chain, scale, translate, turnY, turnZ } from './math.js';
import { BLOCK } from './models/blocks.js';
import { corners, MARK, TAG, tag } from './models/marks.js';

const IN_SIGHT = 7.5;    // cells from the middle. What is farther away is not drawn
const TAGS_IN_A_ROW = 4;
const KINDS = Object.keys(MARK);
const byKind = (make) => Object.fromEntries(KINDS.map((kind) => [kind, make(kind)]));

/**
 * The farm inside a level: what stands there, what the cube builds, and marks
 * where there is work to do. Everything on the farm has its place in the farm's
 * own coordinates, so it is moved to where the cells of this level are.
 */
export class Farmland {
  constructor(renderer) {
    this.renderer = renderer;
    this.corners = byKind((kind) => renderer.mesh(corners(kind)));
    this.tags = byKind((kind) => renderer.mesh(tag(kind)));
    this.meshes = new Map(); // name → mesh, for pieces that can change in this level
    this.standing = null;    // one mesh for everything that was there before
    this.key = null;
  }

  /** Where the farm's own middle is, seen from the cells. */
  get origin() { const { x, z } = AREAS[this.area]; return translate(-x, 0, -z); }

  show(farm) {
    this.area = farm.area;
    const key = `${farm.area} ${farm.rocket !== null} ${farm.standing.join()}`;
    if (key === this.key) return;
    this.key = key;
    if (this.standing) this.renderer.remove(this.standing);
    for (const mesh of this.meshes.values()) this.renderer.remove(mesh);
    this.meshes.clear();
    const waiting = farm.rocket !== null ? ROCKET_PIECES : [];
    const near = farm.standing.filter((name) => !waiting.includes(name) && this.#isInSight(name));
    this.standing = this.renderer.mesh(together(still(near)));
    this.spinning = spinning(near);
    this.rocket = waiting;
  }

  /**
   * `pose` says what is moving: { fresh: [names], place: matrix, lift, busy: { x, y } }.
   * `yaw` turns the tags towards the player.
   */
  items(farm, pose, yaw) {
    const { origin } = this;
    const items = [{ mesh: this.standing, matrix: origin }];
    const add = (name, ...matrices) => items.push({ mesh: this.#mesh(name), matrix: chain(origin, ...matrices, turning(name)) });
    for (const name of this.spinning) add(name);
    if (pose.lift < 12) for (const name of this.rocket) add(name, translate(0, pose.lift, 0));
    for (const name of farm.built) {
      if (pose.fresh.includes(name)) { if (pose.place) add(name, pose.place); } else add(name);
    }
    for (const job of farm.jobs) if (job.done < job.steps.length) this.#mark(items, job, yaw, pose.busy?.x === job.x && pose.busy?.y === job.y);
    return items;
  }

  // --- Internals ----------------------------------------------------------------
  /** Shows what to do in a cell: corners, a see-through picture of the next piece, and a tag for each step. */
  #mark(items, { x, y, done, steps }, yaw, isBusy) {
    const { kind, height, pieces: names } = steps[done];
    items.push({ mesh: this.corners[kind], noShadow: true, matrix: translate(x, height * BLOCK + 0.03, y) });
    if (!isBusy) for (const name of names) items.push({ mesh: this.#mesh(name), noShadow: true, ghost: MARK[kind], matrix: chain(this.origin, turning(name)) });
    const left = steps.slice(done);
    const rows = Math.ceil(left.length / TAGS_IN_A_ROW);
    const turned = chain(translate(x, 0.62 + height * BLOCK, y + 0.2), turnY(-yaw));
    left.forEach((step, i) => {
      const row = Math.floor(i / TAGS_IN_A_ROW);
      const inRow = Math.min(left.length - row * TAGS_IN_A_ROW, TAGS_IN_A_ROW);
      const across = (i % TAGS_IN_A_ROW) - (inRow - 1) / 2;
      const up = (rows - 1 - row) * (TAG + 0.02);
      items.push({ mesh: this.tags[step.kind], noShadow: true, onTop: true, matrix: chain(turned, translate(across * TAG, up * 0.75, -up * 0.66)) });
    });
  }

  #mesh(name) {
    if (!this.meshes.has(name)) this.meshes.set(name, this.renderer.mesh(pieces[name].build));
    return this.meshes.get(name);
  }

  #isInSight(name) {
    const { x, z } = AREAS[this.area];
    const shape = new Shape();
    pieces[name].build(shape);
    return shape.vertices.some(([a, , c]) => Math.hypot(a - x - 2.5, c - z - 1) < IN_SIGHT);
  }
}

/** Sails and other things that turn. */
function turning(name) {
  const { spins } = pieces[name];
  return spins ? chain(translate(...(spins.center ?? [0, 0, 0])), turnZ(performance.now() * 0.0012)) : translate(0, 0, 0);
}

/** How a new piece arrives. `t` runs from 0 to 1. Returns a matrix in the farm's coordinates. */
export const arrivals = {
  /** Grows out of the ground, a little too far, and settles. */
  raise: (t) => scale(1, 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, 1),
  /** Comes down from above, for pieces that sit high up. */
  lower: (t) => translate(0, (1 - t) ** 2 * 1.3 + Math.max(Math.sin((t - 0.7) * 10.5), 0) * 0.05 * Number(t > 0.7), 0),
  /** Jumps into place, for animals. */
  hop: (t) => chain(translate(0, Math.sin(t * Math.PI) * 0.45, 0), scale(1, 0.2 + 0.8 * Math.min(t * 1.6, 1), 1)),
};
