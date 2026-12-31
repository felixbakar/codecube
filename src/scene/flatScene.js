import { blueprintMistakes, COLS, heightAt, ROWS } from '../game/world.js';

const SVG = 'http://www.w3.org/2000/svg';
const MS = { forward: 420, back: 420, turn: 340, pickUp: 520, drop: 520, report: 700, build: 420, dig: 420, water: 520 };
const FACE = { calm: '#40f2ff', cheer: '#59ff73', crash: '#ff3826', puzzled: '#ffbf33' };
const PAINT = ['#c08a56', '#bd1f1a', '#248a45', '#1f58bd'];
const GROUND = { warehouse: '#b9bfc3', site: '#b99872', town: '#9a9da2', greenhouse: '#cdb999' };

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
    this.canvas = draw('svg', { viewBox: `-0.75 -0.75 ${COLS + 0.5} ${ROWS + 0.8}`, class: 'scene flat' });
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
    const { name, value } = typeof action === 'string' ? { name: action } : action;
    const ms = (MS[name] ?? 300) / this.speed();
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
    const cells = [draw('rect', { x: -0.56, y: -0.56, width: COLS + 0.12, height: ROWS + 0.12, fill: 'none', stroke: '#f5b70a', 'stroke-width': 0.06 })];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) cells.push(draw('g', { 'data-cell': `${x},${y}` }, square(x, y, 0.96, { fill: GROUND[this.theme] }), ...this.#cell(world, x, y, wrong)));
    }
    this.things.replaceChildren(...cells);
  }

  #cell(world, x, y, wrong) {
    const here = (list) => list.find((thing) => thing.x === x && thing.y === y);
    const parts = [];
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
    const plant = here(world.plants);
    if (plant) parts.push(draw('circle', { cx: x, cy: y, r: 0.36, fill: plant.soil < world.healthy[0] ? '#a08a3c' : '#2f7a2b' }), label(x, y + 0.1, plant.soil, { fill: '#fff' }));
    const box = here(world.boxes);
    if (box) parts.push(square(x, y, 0.4, { fill: PAINT[box.color], stroke: '#fff', 'stroke-width': 0.02 }));
    return parts;
  }

  #place(world, ms) {
    this.cube.style.transition = `transform ${ms}ms ease-in-out`;
    this.cube.style.transform = `translate(${world.x}px, ${world.y}px) rotate(${world.angle}deg)`;
    this.cube.dataset.cell = `${world.x},${world.y}`;
  }
}
