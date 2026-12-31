import { COLS, ROWS } from '../game/world.js';

const SVG = 'http://www.w3.org/2000/svg';
const MS = { forward: 420, turn: 340, pickUp: 520, report: 700 };
const FACE = { calm: '#40f2ff', cheer: '#59ff73', crash: '#ff3826', puzzled: '#ffbf33' };

function draw(name, attributes, ...children) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

/**
 * Top-down 2D view, used when a browser has no WebGL.
 * It has the same methods as Scene, so the rest of the game can't tell.
 */
export class FlatScene {
  constructor({ speed = () => 1 } = {}) {
    this.speed = speed;
    this.canvas = draw('svg', { viewBox: `-0.75 -0.75 ${COLS + 0.5} ${ROWS + 0.8}`, class: 'scene flat' });
    this.onTapCell = null;
    this.canvas.addEventListener('click', (event) => {
      const cell = event.target.closest('[data-cell]')?.dataset.cell.split(',').map(Number);
      if (cell && this.onTapCell) this.onTapCell(...cell);
    });
  }

  show(world) {
    this.stop();
    const cells = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = draw('g', { 'data-cell': `${x},${y}` }, draw('rect', { x: x - 0.48, y: y - 0.48, width: 0.96, height: 0.96, rx: 0.05, fill: '#b9bfc3' }));
        const wall = world.walls.find((w) => w.x === x && w.y === y);
        if (wall) cell.append(draw('rect', { x: x - 0.44, y: y - 0.4, width: 0.88, height: 0.8, rx: 0.04, fill: wall.low ? '#a37245' : '#1747a6' }), draw('path', { d: `M${x - 0.44} ${y - 0.12}h.88M${x - 0.44} ${y + 0.16}h.88`, stroke: '#e2601a', 'stroke-width': 0.07 }));
        if (world.pad && world.pad.x === x && world.pad.y === y) cell.append(draw('circle', { cx: x, cy: y, r: 0.34, fill: '#333940', stroke: '#33ff8c', 'stroke-width': 0.05 }));
        cells.push(cell);
      }
    }
    this.boxes = new Map(world.boxes.map((box) => [`${box.x},${box.y}`, draw('g', { 'data-cell': `${box.x},${box.y}` },
      draw('rect', { x: box.x - 0.2, y: box.y - 0.2, width: 0.4, height: 0.4, rx: 0.03, fill: box.red ? '#bd1f1a' : '#c08a56' }),
      draw('rect', { x: box.x - 0.03, y: box.y - 0.2, width: 0.06, height: 0.4, fill: '#ecdcc0' }))]));
    this.eyes = draw('path', { d: 'M.12-.12v.08M.12.12v-.08', stroke: FACE.calm, 'stroke-width': 0.09 });
    this.number = draw('text', { 'text-anchor': 'middle', 'font-size': 0.36, 'font-weight': 700, fill: '#15202a' });
    this.cube = draw('g', { 'data-cell': `${world.x},${world.y}` },
      draw('rect', { x: -0.3, y: -0.3, width: 0.6, height: 0.6, rx: 0.12, fill: '#fafbfb', stroke: '#0e8c74', 'stroke-width': 0.05 }),
      draw('rect', { x: 0.03, y: -0.2, width: 0.19, height: 0.4, rx: 0.05, fill: '#0b1016' }),
      this.eyes,
      draw('path', { d: 'M.36-.1l.1.1-.1.1', fill: 'none', stroke: '#1747a6', 'stroke-width': 0.05 }));
    this.canvas.replaceChildren(draw('rect', { x: -0.56, y: -0.56, width: COLS + 0.12, height: ROWS + 0.12, fill: 'none', stroke: '#f5b70a', 'stroke-width': 0.06 }), ...cells, ...this.boxes.values(), this.cube, this.number);
    this.#place(world, 0);
  }

  perform(action, world, done) {
    const { name, value } = typeof action === 'string' ? { name: action } : action;
    const ms = (MS[name] ?? 300) / this.speed();
    this.#place(world, ms);
    if (name === 'pickUp') this.boxes.get(`${world.x},${world.y}`)?.remove();
    if (name === 'report') {
      this.number.textContent = value;
      this.number.setAttribute('x', world.x);
      this.number.setAttribute('y', world.y - 0.38);
    }
    this.timer = setTimeout(done, ms);
  }

  react(name) { this.eyes?.setAttribute('stroke', FACE[name]); }
  stop() { clearTimeout(this.timer); }
  draw() {}
  destroy() { this.stop(); }

  #place(world, ms) {
    this.cube.style.transition = `transform ${ms}ms ease-in-out`;
    this.cube.style.transform = `translate(${world.x}px, ${world.y}px) rotate(${world.angle}deg)`;
    this.cube.dataset.cell = `${world.x},${world.y}`;
  }
}
