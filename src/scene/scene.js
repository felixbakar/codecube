import { inputAt, isInput, MAX_ANALOG } from '../game/board.js';
import { blueprintMistakes, COLS, heightAt, isLaserOn, ROWS } from '../game/world.js';
import { createRandom } from '../game/random.js';
import { CubeActor } from './actor.js';
import { Farmland } from './farmland.js';
import { animations, CUBE_SCALE, inFrontOf, parcelSize } from './animations.js';
import { MOOD, PAINT } from './materials.js';
import { chain, clamp, mix, scale, smooth, translate, turnY } from './math.js';
import * as blocks from './models/blocks.js';
import * as electronics from './models/electronics.js';
import * as machines from './models/machines.js';
import { flame, smoke } from './models/marks.js';
import { addPad } from './models/obstacles.js';
import { dryPlant, healthyPlant, pot, POT_TOP } from './models/nature.js';
import { parcel } from './models/parcel.js';
import { stages } from './stages/index.js';
import { orbit } from './view.js';

const { BLOCK } = blocks;
const BELT_TOP = 0.06;
const QUEUE_STEP = 0.52; // room for each parcel that waits to arrive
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
    this.farmland = new Farmland(view.renderer);
    const mesh = (build) => view.renderer.mesh(build);
    this.stageMeshes = new Map();
    this.partMeshes = new Map(); // parts on the circuit board, one mesh for each way they can look
    this.meshes = {
      parcels: PAINT.map((_, color) => mesh(parcel(color))),
      roofs: new Map([[null, mesh(blocks.roof(null))], ...PAINT.map((_, color) => [color, mesh(blocks.roof(color))])]),
      pit: mesh(blocks.pit), clod: mesh(blocks.clod), drop: mesh(blocks.drop), smoke: mesh(smoke), flame: mesh(flame),
      frame: [mesh(blocks.frame(false)), mesh(blocks.frame(true))],
      posts: [mesh(blocks.posts(false)), mesh(blocks.posts(true))],
      cross: [mesh(blocks.cross(false)), mesh(blocks.cross(true))],
      pot: mesh(pot), healthy: mesh(healthyPlant), dry: mesh(dryPlant),
      door: mesh(machines.door), doorLight: [mesh(machines.doorLight('red')), mesh(machines.doorLight('green'))],
      plate: [mesh(machines.plate(false)), mesh(machines.plate(true))],
      laserPosts: mesh(machines.laserPosts), laserBeams: mesh(machines.laserBeams),
      belt: mesh(machines.beltBase), slats: mesh(machines.slats),
    };
  }

  show(world, theme = 'warehouse') {
    this.view.use(this);
    this.stage = stages[theme];
    this.world = world;
    if (!this.stageMeshes.has(theme)) {
      this.stageMeshes.set(theme, { surroundings: this.view.renderer.mesh(this.stage.surroundings), block: this.view.renderer.mesh(this.stage.block), parcel: this.stage.parcel ? this.view.renderer.mesh(this.stage.parcel) : null });
    }
    this.fixed = this.stageMeshes.get(theme);
    if (world.farm) this.farmland.show(world.farm);
    if (this.props) this.view.renderer.remove(this.props);
    this.props = this.view.renderer.mesh((shape) => this.#addProps(shape, world));

    this.pose = CubeActor.pose({
      x: world.x, z: world.y, angle: world.angle, height: world.altitude * BLOCK,
      stacked: world.carried.length, loose: [],
      stacks: world.blocks.map((b) => ({ x: b.x, z: b.y, height: b.height, color: b.color })),
      plants: world.plants.map((p) => ({ x: p.x, z: p.y, health: p.soil < Math.min(world.healthy[0], 40) ? 0 : 1 })),
      parcels: [
        ...world.boxes.map((box, i) => {
          const size = parcelSize(box.weight);
          const underCube = box.x === world.x && box.y === world.y && !world.altitude;
          const place = underCube ? inFrontOf(world.x, world.y, world.angle) : { x: box.x, z: box.y };
          return { cellX: box.x, cellY: box.y, color: box.color, ...place, y: Math.max(heightAt(world, box.x, box.y), 0) * BLOCK + 0.112 * size, spin: ((i * 1.7) % 1 - 0.5) * 0.16, scale: size, carried: false };
        }),
        ...world.carried.map((p, i) => ({ color: p.color, x: 0, y: 0.65 + i * 0.199, z: 0, spin: 0, scale: parcelSize(p.weight), carried: true })),
        ...(world.feed?.queue ?? []).map((p, i) => ({ waiting: true, color: p.color, x: world.feed.x, z: world.feed.y - 0.85 - i * QUEUE_STEP, y: BELT_TOP + 0.112 * parcelSize(p.weight), spin: 0, scale: parcelSize(p.weight), carried: false })),
      ],
      ...this.#machineState(world),
      belts: 0,
      farm: { fresh: [], place: null, busy: null, lift: world.farm?.rocket === 'gone' ? 99 : 0 },
      time: world.board?.time ?? 0,
      gaze: () => this.#gaze(),
    });
    this.pose.look = this.#gaze();
    this.view.draw();
  }

  perform(action, world, done) {
    const { name, ...data } = typeof action === 'string' ? { name: action } : action;
    this.world = world;
    this.machinesBefore = this.pose.doors.map((door) => door.open);
    Object.assign(this.pose, { number: null, badge: false, loose: [], mood: MOOD.calm });
    Object.assign(this.pose.farm, { fresh: [], busy: null });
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
    const { world } = this;
    const items = [
      { mesh: fixed.surroundings, matrix: world.farm ? this.farmland.origin : translate(0, 0, 0) },
      { mesh: this.props, matrix: translate(0, 0, 0) },
      ...this.cube.items(pose),
    ];
    const upper = this.cube.upper(pose);
    for (const p of pose.parcels) {
      if (p.waiting && p.z < -1.3) continue; // still behind the wall
      const mesh = p.color === 0 && fixed.parcel ? fixed.parcel : meshes.parcels[p.color];
      const size = p.scale / CUBE_SCALE;
      items.push(p.carried
        ? { mesh, matrix: chain(upper, translate(p.x, p.y, 0), scale(size, size, size)) }
        : { mesh, matrix: chain(translate(p.x, p.y, p.z), turnY(p.spin), scale(p.scale, p.scale, p.scale)) });
    }
    for (const stack of pose.stacks) this.#addStack(items, stack);
    for (const plant of pose.plants) this.#addPlant(items, plant);
    for (const thing of pose.loose) {
      const mesh = thing.mesh === 'block' ? fixed.block : meshes[thing.mesh];
      items.push({ mesh, matrix: chain(translate(thing.x, thing.y, thing.z), scale(thing.scale, thing.scale, thing.scale)) });
    }
    this.#addMachines(items);
    if (world.farm) items.push(...this.farmland.items(world.farm, pose.farm, this.view.yaw));
    if (world.board) this.#addElectronics(items);
    this.#addBlueprint(items);
    return items;
  }

  // --- Internals ----------------------------------------------------------------
  #addProps(shape, world) {
    const random = createRandom(7);
    for (const wall of world.walls) (wall.low ? this.stage.low : this.stage.rack)(shape, wall.x, wall.y, random);
    for (const { x, y, value } of world.screens) machines.screen(value)(moved(shape, x, y));
    for (const { x, y, colors } of world.bins) machines.bin(colors)(moved(shape, x, y));
    if (world.feed) machines.feedHatch(shape, world.feed.x);
    if (world.board) {
      electronics.board(shape);
      world.board.parts.forEach((part, i) => electronics.wire(shape, part, i));
    }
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

  #machineState(world) {
    return {
      doors: world.doors.map((door) => ({ x: door.x, z: door.y, open: door.open ? 1 : 0 })),
      lasers: world.lasers.map((laser) => ({ x: laser.x, z: laser.y, on: isLaserOn(world, laser) })),
      plates: world.plates.map((plate) => ({ x: plate.x, z: plate.y, pressed: world.doors.some((door) => door.id === plate.id && door.open) })),
    };
  }

  #addMachines(items) {
    const { meshes, pose, world } = this;
    for (const { x, z, open } of pose.doors) {
      const y = -open * (machines.DOOR_HEIGHT + 0.05);
      if (open < 1) items.push({ mesh: meshes.door, matrix: translate(x, y, z) });
      items.push({ mesh: meshes.doorLight[open > 0 ? 1 : 0], noShadow: true, matrix: translate(x, open > 0 ? 0.02 : machines.DOOR_HEIGHT + 0.01, z) });
    }
    for (const { x, z, pressed } of pose.plates) items.push({ mesh: meshes.plate[pressed ? 1 : 0], matrix: translate(x, 0, z) });
    for (const { x, z, on } of pose.lasers) {
      items.push({ mesh: meshes.laserPosts, matrix: translate(x, 0, z) });
      if (on) items.push({ mesh: meshes.laserBeams, noShadow: true, matrix: translate(x, 0, z) });
    }
    const belts = world.belts.map((belt) => ({ x: belt.x, z: belt.y, dir: belt.dir }));
    if (world.feed) for (let z = world.feed.y - 1; z >= -1; z--) belts.push({ x: world.feed.x, z, dir: 1 });
    for (const { x, z, dir } of belts) {
      const place = chain(translate(x, 0, z), turnY((dir * Math.PI) / 2));
      items.push({ mesh: meshes.belt, matrix: place }, { mesh: meshes.slats, noShadow: true, matrix: chain(place, translate(pose.belts, 0, 0)) });
    }
  }

  /** The parts on the circuit board, as they look at pose.time. */
  #addElectronics(items) {
    const { board } = this.world;
    const step = (value, max) => Math.min(Math.ceil((value / max) * electronics.LEVELS), electronics.LEVELS);
    for (const part of board.parts) {
      const [x, z] = part.at;
      const place = translate(x, 0, z);
      const add = (key, build, matrix = place) => {
        if (!this.partMeshes.has(key)) this.partMeshes.set(key, this.view.renderer.mesh(build));
        items.push({ mesh: this.partMeshes.get(key), matrix });
      };
      const { kind, pin, color } = part;
      const value = isInput(part) ? inputAt(part, this.pose.time) : board.outputs[pin] ?? 0;
      if (kind === 'led') { const level = step(value, 255); add(`led ${color} ${level} ${pin}`, electronics.led(color, level, pin)); }
      if (kind === 'pump') add(`pump ${value > 0} ${pin}`, electronics.pump(value > 0, pin));
      if (kind === 'button') add(`button ${value} ${pin}`, electronics.button(!value, pin));
      if (kind === 'light') { const level = step(value, MAX_ANALOG); add(`light ${level} ${pin}`, electronics.lightSensor(level, pin)); }
      if (kind === 'knob') {
        add(`knob ${pin}`, electronics.knob(pin));
        add('knob top', electronics.knobTop, chain(place, turnY((electronics.knobAngle(value) * Math.PI) / 180)));
      }
      if (kind === 'soil') {
        add(`soil ${pin}`, electronics.soilSensor(pin));
        const [mesh, size] = value < 1500 ? [this.meshes.dry, 0.75] : [this.meshes.healthy, 0.85];
        items.push({ mesh, matrix: chain(translate(x, electronics.SOIL_TOP, z), scale(size, size, size)) });
      }
    }
  }

  /** Doors, lasers and belts move by themselves while the cube does something. */
  #runMachines(t, now) {
    const { pose, world } = this;
    pose.belts = (now * 0.0011) % machines.SLAT_STEP;
    pose.doors.forEach((door, i) => { if (world.doors[i].open) door.open = mix(this.machinesBefore[i], 1, smooth(clamp((t - 0.4) / 0.6, 0, 1))); });
    if (t > 0.9) { const { lasers, plates } = this.#machineState(world); Object.assign(pose, { lasers, plates }); }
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
        if (running) this.#runMachines(t, now);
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

/** Builds a model somewhere else than at the origin. */
function moved(shape, dx, dz) {
  return {
    box: (at, size, look) => shape.box([at[0] + dx, at[1], at[2] + dz], size, look),
    cylinder: (at, ...rest) => shape.cylinder([at[0] + dx, at[1], at[2] + dz], ...rest),
    quad: (...args) => shape.quad(...args.slice(0, 4).map(([x, y, z]) => [x + dx, y, z + dz]), args[4]),
  };
}
