import { blueprintMistakes, COLS, heightAt, ROWS } from '../game/world.js';
import { createRandom } from '../game/random.js';
import { CubeActor } from './actor.js';
import { animations, CUBE_SCALE } from './animations.js';
import { MOOD, PAINT } from './materials.js';
import { chain, clamp, scale, translate, turnY } from './math.js';
import * as blocks from './models/blocks.js';
import { addPad } from './models/obstacles.js';
import { dryPlant, healthyPlant, pot, POT_TOP } from './models/nature.js';
import { parcel } from './models/parcel.js';
import { stages } from './stages/index.js';
import { orbit } from './view.js';

const { BLOCK } = blocks;
const camera = orbit({ target: [2.5, 0.2, 1.24], distance: 16.7, pitch: 0.84, halfAngleTan: Math.tan(0.17), aspect: 1.24 });

/**
 * The 3D picture of a level. It knows nothing about C++:
 *   show(world, theme)           draw a world from scratch
 *   perform(action, world, done) animate one command
 *   react(name)                  crash, cheer or puzzled
 *   onTapCell = (x, y) => {}     called when a cell is tapped
 */
export class Scene {
  constructor(view, { speed = () => 1 } = {}) {
    this.view = view;
    this.speed = speed;
    this.maxYaw = 0.7;
    this.camera = camera;
    this.onTapCell = null;
    this.props = null;
    this.cube = new CubeActor(view.renderer);
    const mesh = (build) => view.renderer.mesh(build);
    this.stageMeshes = new Map();
    this.meshes = {
      parcels: PAINT.map((_, color) => mesh(parcel(color))),
      roofs: new Map([[null, mesh(blocks.roof(null))], ...PAINT.map((_, color) => [color, mesh(blocks.roof(color))])]),
      pit: mesh(blocks.pit), clod: mesh(blocks.clod), drop: mesh(blocks.drop),
      frame: [mesh(blocks.frame(false)), mesh(blocks.frame(true))],
      posts: [mesh(blocks.posts(false)), mesh(blocks.posts(true))],
      cross: [mesh(blocks.cross(false)), mesh(blocks.cross(true))],
      pot: mesh(pot), healthy: mesh(healthyPlant), dry: mesh(dryPlant),
    };
  }

  show(world, theme = 'warehouse') {
    this.view.use(this);
    this.stage = stages[theme];
    this.world = world;
    if (!this.stageMeshes.has(theme)) {
      this.stageMeshes.set(theme, { surroundings: this.view.renderer.mesh(this.stage.surroundings), block: this.view.renderer.mesh(this.stage.block) });
    }
    this.fixed = this.stageMeshes.get(theme);
    if (this.props) this.view.renderer.remove(this.props);
    this.props = this.view.renderer.mesh((shape) => this.#addProps(shape, world));

    this.pose = CubeActor.pose({
      x: world.x, z: world.y, angle: world.angle, height: world.altitude * BLOCK,
      stacked: world.carried.length, loose: [],
      stacks: world.blocks.map((b) => ({ x: b.x, z: b.y, height: b.height, color: b.color })),
      plants: world.plants.map((p) => ({ x: p.x, z: p.y, health: p.soil < Math.min(world.healthy[0], 40) ? 0 : 1 })),
      parcels: [
        ...world.boxes.map((box, i) => ({ cellX: box.x, cellY: box.y, color: box.color, x: box.x, z: box.y, y: Math.max(heightAt(world, box.x, box.y), 0) * BLOCK + 0.112, spin: ((i * 1.7) % 1 - 0.5) * 0.16, scale: 1, carried: false })),
        ...world.carried.map((p, i) => ({ color: p.color, x: 0, y: 0.65 + i * 0.199, z: 0, spin: 0, scale: 1, carried: true })),
      ],
      gaze: () => this.#gaze(),
    });
    this.pose.look = this.#gaze();
    this.view.draw();
  }

  perform(action, world, done) {
    const { name, ...data } = typeof action === 'string' ? { name: action } : action;
    this.world = world;
    Object.assign(this.pose, { number: null, badge: false, loose: [], mood: MOOD.calm });
    this.#play(animations[name](this.pose, world, data), { running: true, done });
  }

  react(name) { this.#play(animations[name](this.pose), { running: false }); }

  /** Freezes whatever is moving. */
  stop() { this.view.stop(); }

  onTap({ x, z }) {
    const cell = { x: Math.round(x), y: Math.round(z) };
    if (cell.x >= 0 && cell.y >= 0 && cell.x < COLS && cell.y < ROWS) this.onTapCell?.(cell.x, cell.y);
  }

  look() {
    return {
      setting: this.stage.setting,
      beacon: this.beaconOn ? [1, 0.62, 0.1] : [0.55, 0.25, 0.04],
      holes: this.pose.stacks.filter((s) => s.height < 0).map((s) => [s.x, s.z, -s.height]),
      ...CubeActor.shade(this.pose),
    };
  }

  items() {
    const { pose, meshes, fixed } = this;
    const items = [
      { mesh: fixed.surroundings, matrix: translate(0, 0, 0) },
      { mesh: this.props, matrix: translate(0, 0, 0) },
      ...this.cube.items(pose),
    ];
    const upper = this.cube.upper(pose);
    for (const p of pose.parcels) {
      const mesh = meshes.parcels[p.color];
      items.push(p.carried
        ? { mesh, matrix: chain(upper, translate(p.x, p.y, 0), scale(1 / CUBE_SCALE, 1 / CUBE_SCALE, 1 / CUBE_SCALE)) }
        : { mesh, matrix: chain(translate(p.x, p.y, p.z), turnY(p.spin), scale(p.scale, p.scale, p.scale)) });
    }
    for (const stack of pose.stacks) this.#addStack(items, stack);
    for (const plant of pose.plants) this.#addPlant(items, plant);
    for (const thing of pose.loose) {
      const mesh = thing.mesh === 'block' ? fixed.block : meshes[thing.mesh];
      items.push({ mesh, matrix: chain(translate(thing.x, thing.y, thing.z), scale(thing.scale, thing.scale, thing.scale)) });
    }
    this.#addBlueprint(items);
    return items;
  }

  // --- Internals ----------------------------------------------------------------
  #addProps(shape, world) {
    const random = createRandom(7);
    for (const wall of world.walls) (wall.low ? this.stage.low : this.stage.rack)(shape, wall.x, wall.y, random);
    if (world.pad) addPad(shape, world.pad.x, world.pad.y, Math.max(heightAt(world, world.pad.x, world.pad.y), 0) * BLOCK + (this.stage.hasRoofs && heightAt(world, world.pad.x, world.pad.y) > 0 ? 0.045 : 0));
  }

  #addStack(items, { x, z, height, color }) {
    for (let i = 0; i < height; i++) items.push({ mesh: this.fixed.block, matrix: translate(x, i * BLOCK, z) });
    for (let i = 0; i < -height; i++) items.push({ mesh: this.meshes.pit, matrix: translate(x, -i * BLOCK, z) });
    if (this.stage.hasRoofs && height > 0) items.push({ mesh: this.meshes.roofs.get(color), matrix: translate(x, height * BLOCK, z) });
  }

  #addPlant(items, { x, z, health }) {
    const { meshes } = this;
    items.push({ mesh: meshes.pot, matrix: translate(x, 0, z) });
    const show = (mesh, size) => { if (size > 0.02) items.push({ mesh, matrix: chain(translate(x, POT_TOP, z), turnY(x * 1.9 + z), scale(size, size, size)) }); };
    show(meshes.dry, health < 0.5 ? 1 - health * 0.6 : 0);
    show(meshes.healthy, health >= 0.5 ? 0.55 + health * 0.45 : 0);
  }

  #addBlueprint(items) {
    const { world, meshes, pose } = this;
    if (!world.blueprint.length) return;
    const wrong = new Set(blueprintMistakes(world).map((m) => `${m.x},${m.y}`));
    for (const { x, y, height } of world.blueprint) {
      const done = wrong.has(`${x},${y}`) ? 0 : 1;
      const built = pose.stacks.find((s) => s.x === x && s.z === y)?.height ?? 0;
      const top = Math.max(height, 0) * BLOCK;
      if (height > 0) items.push({ mesh: meshes.posts[done], noShadow: true, matrix: chain(translate(x, 0, y), scale(1.03, top, 1.03)) });
      if (height < 0 && built >= 0) items.push({ mesh: meshes.cross[done], noShadow: true, matrix: translate(x, 0.02 + built * BLOCK, y) });
      items.push({ mesh: meshes.frame[done], noShadow: true, matrix: chain(translate(x, top + 0.02, y), scale(1.03, 1, 1.03)) });
    }
  }

  #play({ ms, frame }, { running, done }) {
    this.view.animate({
      ms: ms / (running ? this.speed() : 1),
      frame: (t, now) => {
        frame(t);
        this.pose.spin = now * 0.045;
        this.beaconOn = running && Math.floor(now / 220) % 2 === 0;
      },
      done,
    });
  }

  /** How far the body has to turn to look at the player. */
  #gaze() {
    const turn = Math.PI / 2 - this.view.yaw - (this.pose.angle * Math.PI) / 180;
    return clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -1.15, 1.15);
  }
}
