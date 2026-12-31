import { standingNow, TopView } from '../farm/topView.js';
import { inputAt, isInput } from '../game/board.js';
import { MARK } from './models/marks.js';
import { blueprintMistakes, COLS, DIRECTIONS, heightAt, isLaserOn, ROWS } from '../game/world.js';

const SVG = 'http://www.w3.org/2000/svg';
const MS = { forward: 420, back: 420, turn: 340, pickUp: 520, drop: 520, report: 700, build: 420, dig: 420, water: 520, swap: 600, enterCode: 600, raise: 420, plow: 420, grow: 380, letOut: 420, launch: 1500 };
const FACE = { calm: '#40f2ff', cheer: '#59ff73', crash: '#ff3826', puzzled: '#ffbf33' };
const PAINT = ['#c08a56', '#bd1f1a', '#248a45', '#1f58bd'];
const GROUND = { warehouse: '#b9bfc3', site: '#b99872', town: '#9a9da2', greenhouse: '#cdb999', vault: '#8b95a3', factory: '#aab5b0', bench: '#2f6b5e' };
const VIEW = { left: -0.75, top: -0.75, width: COLS + 0.5, height: ROWS + 0.8 };
const MARK_PAINT = Object.fromEntries(Object.entries(MARK).map(([kind, color]) => [kind, `rgb(${color.map((c) => Math.round(c * 255)).join(' ')})`]));
const KIND = { BUILD: 'build', DIG: 'dig', PLANT: 'plant', ANIMAL: 'animal' };

function draw(name, attributes, ...children) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}
const square = (x, y, size, look) => draw('rect', { x: x - size / 2, y: y - size / 2, width: size, height: size, rx: 0.04, ...look });
const label = (x, y, text, look = {}) => draw('text', { x, y, 'text-anchor': 'middle', 'font-size': 0.3, 'font-weight': 700, fill: '#15202a', ...look }, String(text));

/**
 * Top-down 2D view, used when a browser has no WebGL. It has the same methods
 * as Scene, so the rest of the game can't tell. Everything except the cube is
 * drawn again from the world after each command.
 */
export class FlatScene {
  constructor({ speed = () => 1 } = {}) {
    this.speed = speed;
    this.canvas = draw('svg', { viewBox: Object.values(VIEW).join(' '), class: 'scene flat' });
    this.things = draw('g', {});
    this.canvas.append(this.things);
    this.onTapCell = null;
    this.canvas.addEventListener('click', (event) => {
      const cell = event.target.closest('[data-cell]')?.dataset.cell.split(',').map(Number);
      if (cell && this.onTapCell) this.onTapCell(...cell);
    });
  }

  show(world, theme = 'warehouse') {
    this.stop();
    this.theme = theme;
    this.farm = null; // the picture of the farm behind the cells
    this.eyes = draw('path', { d: 'M.12-.12v.08M.12.12v-.08', stroke: FACE.calm, 'stroke-width': 0.09 });
    this.cube?.remove();
    this.number?.remove();
    this.number = label(0, 0, '', { class: 'over-cube' });
    this.cube = draw('g', {},
      draw('rect', { x: -0.3, y: -0.3, width: 0.6, height: 0.6, rx: 0.12, fill: '#fafbfb', stroke: '#0e8c74', 'stroke-width': 0.05 }),
      draw('rect', { x: 0.03, y: -0.2, width: 0.19, height: 0.4, rx: 0.05, fill: '#0b1016' }),
      this.eyes,
      draw('path', { d: 'M.36-.1l.1.1-.1.1', fill: 'none', stroke: '#1747a6', 'stroke-width': 0.05 }));
    this.canvas.append(this.cube, this.number);
    this.#paint(world);
    this.#place(world, 0);
  }

  perform(action, world, done) {
    const { name, value, path, ms: exact } = typeof action === 'string' ? { name: action } : action;
    const ms = (exact ?? (name === 'signal' ? 30 : MS[name] ?? 300) + ((path?.length ?? 1) - 1) * 160) / this.speed();
    this.#paint(world);
    this.#place(world, ms);
    this.number.textContent = value ?? (world.altitude ? `↑${world.altitude}` : '');
    this.number.setAttribute('x', world.x);
    this.number.setAttribute('y', world.y - 0.38);
    this.timer = setTimeout(done, ms);
  }

  react(name) { this.eyes?.setAttribute('stroke', FACE[name]); }
  stop() { clearTimeout(this.timer); }

  #paint(world) {
    const wrong = new Set(blueprintMistakes(world).map((m) => `${m.x},${m.y}`));
    const cells = [this.#farmPicture(world), draw('rect', { x: -0.56, y: -0.56, width: COLS + 0.12, height: ROWS + 0.12, fill: 'none', stroke: '#f5b70a', 'stroke-width': 0.06 })];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) cells.push(draw('g', { 'data-cell': `${x},${y}` }, square(x, y, 0.96, world.farm ? { fill: '#fff', 'fill-opacity': 0.12, stroke: '#fff', 'stroke-opacity': 0.5, 'stroke-width': 0.015 } : { fill: GROUND[this.theme] }), ...this.#cell(world, x, y, wrong)));
    }
    if (world.board) cells.push(draw('rect', { x: 0.8, y: -0.42, width: 3.4, height: 0.84, rx: 0.06, fill: '#0d1720' }), label(2.5, 0.1, 'ESP32', { fill: '#cdd6de' }));
    this.things.replaceChildren(...cells);
  }

  /** Everything on the farm from above. Only what is new is painted each time. */
  #farmPicture({ farm }) {
    if (!farm) return '';
    const names = standingNow(farm);
    if (!this.farm || names.length < this.farm.count) this.farm = { view: TopView.of(farm.area, { ...VIEW, scale: 110 }), count: 0 };
    if (names.length > this.farm.count) {
      this.farm.view.add(names.slice(this.farm.count));
      this.farm.count = names.length;
      this.farm.image = this.farm.view.toImage();
    }
    this.farm.image ??= this.farm.view.toImage();
    return draw('image', { href: this.farm.image, x: VIEW.left, y: VIEW.top, width: VIEW.width, height: VIEW.height });
  }

  #cell(world, x, y, wrong) {
    const here = (list) => list.find((thing) => thing.x === x && thing.y === y);
    const parts = [];
    const job = here(world.farm?.jobs ?? []);
    const step = job?.steps[job.done];
    if (step) {
      const left = job.steps.length - job.done;
      parts.push(square(x, y, 0.9, { fill: 'none', stroke: MARK_PAINT[step.kind], 'stroke-width': 0.07, 'stroke-dasharray': '0.3 0.13' }),
        draw('rect', { x: x - 0.4, y: y - 0.2, width: 0.8, height: 0.44, rx: 0.05, fill: '#0d1720' }),
        label(x, y - 0.02, KIND[step.kind], { fill: MARK_PAINT[step.kind], 'font-size': 0.2 }),
        label(x, y + 0.18, step.height ? `${left} left  ↑${step.height}` : `${left} left`, { fill: '#fff', 'font-size': 0.16 }));
    }
    const height = heightAt(world, x, y);
    const roof = here(world.blocks)?.color ?? null;
    if (height > 0) parts.push(square(x, y, 0.88, { fill: roof === null ? '#b35c40' : PAINT[roof] }), label(x, y + 0.1, height, { fill: '#fff' }));
    if (height < 0) parts.push(square(x, y, 0.84, { fill: '#4d3520' }), label(x, y + 0.1, height, { fill: '#fff' }));
    const wall = here(world.walls);
    if (wall) parts.push(square(x, y, 0.86, { fill: wall.low ? '#a37245' : '#1747a6' }), draw('path', { d: `M${x - 0.43} ${y - 0.12}h.86M${x - 0.43} ${y + 0.16}h.86`, stroke: '#e2601a', 'stroke-width': 0.07 }));
    const plan = here(world.blueprint);
    if (plan) {
      const color = wrong.has(`${x},${y}`) ? '#0b6fae' : '#0f7a54';
      parts.push(square(x, y, 0.9, { fill: 'none', stroke: color, 'stroke-width': 0.06 }), label(x + 0.28, y - 0.2, plan.height, { 'font-size': 0.24, fill: color }));
    }
    if (world.pad && world.pad.x === x && world.pad.y === y) parts.push(draw('circle', { cx: x, cy: y, r: 0.34, fill: '#333940', stroke: '#33ff8c', 'stroke-width': 0.05 }));
    const part = world.board?.parts.find(({ at }) => at[0] === x && at[1] === y);
    if (part) {
      const read = isInput(part) ? inputAt(part, world.board.time) : world.board.outputs[part.pin] ?? 0;
      const LIGHT = { red: '#ff4030', yellow: '#ffd84a', green: '#4dff70', blue: '#5c9dff' };
      const fill = isInput(part) ? '#dfe4e8' : read ? LIGHT[part.color ?? 'blue'] : '#26323b';
      parts.push(draw('circle', { cx: x, cy: y - 0.08, r: 0.32, fill, 'fill-opacity': isInput(part) || !read ? 1 : 0.35 + (0.65 * read) / 255, stroke: '#fff', 'stroke-width': 0.03 }));
      if (isInput(part)) parts.push(label(x, y, part.kind === 'button' ? (read ? 'HIGH' : 'LOW') : read, { 'font-size': 0.2 }));
      parts.push(label(x, y + 0.42, `pin ${part.pin}`, { fill: '#fff', 'font-size': 0.18 }));
    }
    const belt = here(world.belts) ?? (world.feed && x === world.feed.x && y < world.feed.y ? { dir: 1 } : null);
    if (belt) parts.push(square(x, y, 0.96, { fill: '#23272b' }), draw('path', { d: 'M-.2-.24l.24.24-.24.24M.06-.24l.24.24-.24.24', fill: 'none', stroke: '#f5b70a', 'stroke-width': 0.07, transform: `translate(${x} ${y}) rotate(${belt.dir * 90})` }));
    const bin = here(world.bins);
    if (bin) {
      const colors = (bin.colors ?? []).map((color) => PAINT[color]);
      parts.push(square(x, y, 0.86, { fill: colors[0] ?? '#8d969d' }), colors[1] ? draw('rect', { x, y: y - 0.43, width: 0.43, height: 0.86, fill: colors[1] }) : '', square(x, y, 0.56, { fill: '#15202a' }), label(x, y + 0.1, bin.count, { fill: '#fff' }));
    }
    const screen = here(world.screens);
    if (screen) parts.push(square(x, y, 0.8, { fill: '#0b1016', stroke: '#cdd6de', 'stroke-width': 0.05 }), label(x, y + 0.12, screen.value, { fill: '#ffc13d', 'font-size': 0.38 }));
    const plate = here(world.plates);
    if (plate) parts.push(square(x, y, 0.7, { fill: '#dfe4e8' }), draw('circle', { cx: x, cy: y, r: 0.2, fill: 'none', stroke: world.doors.some((d) => d.id === plate.id && d.open) ? '#0f7a54' : '#d98a00', 'stroke-width': 0.07 }));
    const door = here(world.doors);
    if (door) parts.push(door.open ? square(x, y, 0.86, { fill: 'none', stroke: '#33d17a', 'stroke-width': 0.06 }) : square(x, y, 0.88, { fill: '#5b6673', stroke: '#e0382c', 'stroke-width': 0.07 }), door.open ? '' : draw('path', { d: `M${x - 0.18} ${y}h.36M${x} ${y - 0.18}v.36`, stroke: '#e7c566', 'stroke-width': 0.08 }));
    const laser = here(world.lasers);
    if (laser) {
      const on = isLaserOn(world, laser);
      for (const a of [-0.38, 0.38]) for (const b of [-0.38, 0.38]) parts.push(square(x + a, y + b, 0.14, { fill: '#23272b' }));
      if (on) parts.push(square(x, y, 0.7, { fill: '#e0382c55', stroke: '#e0382c', 'stroke-width': 0.05 }), draw('path', { d: `M${x - 0.35} ${y - 0.12}h.7M${x - 0.35} ${y + 0.12}h.7`, stroke: '#e0382c', 'stroke-width': 0.05 }));
    }
    const plant = here(world.plants);
    if (plant) parts.push(draw('circle', { cx: x, cy: y, r: 0.36, fill: plant.soil < world.healthy[0] ? '#a08a3c' : '#2f7a2b' }), label(x, y + 0.1, plant.soil, { fill: '#fff' }));
    const box = here(world.boxes);
    const waiting = belt && world.feed && x === world.feed.x ? world.feed.queue[world.feed.y - 1 - y] : null;
    if (waiting) parts.push(square(x, y, 0.4, { fill: PAINT[waiting.color], stroke: '#fff', 'stroke-width': 0.02 }));
    if (box && x === world.x && y === world.y && !world.order) {
      // Next to the cube, so the color can be seen.
      const { dx, dy } = DIRECTIONS[world.dir];
      parts.push(square(x + dx * 0.36, y + dy * 0.36, 0.26, { fill: PAINT[box.color], stroke: '#fff', 'stroke-width': 0.02 }));
    } else if (box) {
      const size = world.order ? 0.4 + box.weight * 0.009 : 0.4;
      parts.push(square(x, y, size, { fill: PAINT[box.color], stroke: '#fff', 'stroke-width': 0.02 }));
      if (world.order) parts.push(label(x, y + 0.09, box.weight, { fill: '#fff', 'font-size': 0.26 }));
    }
    return parts;
  }

  #place(world, ms) {
    this.cube.style.transition = `transform ${ms}ms ease-in-out`;
    this.cube.style.transform = `translate(${world.x}px, ${world.y}px) rotate(${world.angle}deg)`;
    this.cube.dataset.cell = `${world.x},${world.y}`;
  }
}
