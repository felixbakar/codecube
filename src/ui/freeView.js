import { el, icon } from '../app/dom.js';
import { createWorld } from '../game/world.js';
import { Workbench } from './workbench.js';

const TOOLS = [
  { id: 'boxes', label: 'Parcel' },
  { id: 'red', label: 'Red parcel' },
  { id: 'racks', label: 'Rack' },
  { id: 'low', label: 'Pallet' },
  { id: 'pad', label: 'Charging pad' },
  { id: 'start', label: 'Cube' },
];
const LISTS = ['boxes', 'red', 'racks', 'low'];
const DEFAULT = {
  layout: { start: [0, 3, 0], boxes: [[2, 3], [5, 1]], red: [], racks: [[3, 1], [3, 0]], low: [[1, 1]], pad: [5, 0] },
  code: '// Your floor, your rules.\nwhile (!onPad()) {\n  if (boxHere()) {\n    pickUp();\n  }\n  if (wallAhead()) {\n    left();\n  } else {\n    forward();\n  }\n}',
};
const at = (x, y) => (cell) => cell && cell[0] === x && cell[1] === y;

/** Free floor: build a layout by tapping cells, then drive in it. */
export function freeView({ stage, store, sound }) {
  const free = structuredClone(store.free ?? DEFAULT);
  let tool = 'boxes';

  const bench = new Workbench({
    stage, store, sound,
    makeWorld: () => createWorld(free.layout),
    onChange: ({ code }) => { free.code = code; store.saveFree(free); },
    onFinish: () => { bench.say('The program is done.'); bench.react('cheer'); },
  });
  bench.onReset = () => {
    Object.assign(free, structuredClone(DEFAULT));
    bench.setCode(free.code);
    redraw();
    bench.say('The floor is back to how it started.');
  };

  function redraw() {
    bench.stop();
    bench.showWorld(createWorld(free.layout));
    store.saveFree(free);
  }

  function tapCell(x, y) {
    const { layout } = free;
    const here = at(x, y);
    if (tool === 'start') {
      // Tapping the cube again turns it.
      const [sx, sy, dir = 0] = layout.start;
      if (sx === x && sy === y) layout.start = [x, y, (dir + 1) % 4];
      else { clear(x, y); layout.start = [x, y, dir]; }
    } else if (here(layout.start)) {
      bench.say('The cube is in that cell. Pick Cube to move it.', 'warning');
      return;
    } else if (tool === 'pad') {
      layout.pad = here(layout.pad) ? null : [x, y];
      for (const list of LISTS) layout[list] = layout[list].filter((cell) => !here(cell));
    } else {
      const had = layout[tool].some(here);
      clear(x, y);
      if (!had) layout[tool].push([x, y]);
    }
    redraw();
  }

  function clear(x, y) {
    const { layout } = free;
    for (const list of LISTS) layout[list] = layout[list].filter((cell) => !at(x, y)(cell));
    if (at(x, y)(layout.pad)) layout.pad = null;
  }

  const toolButtons = TOOLS.map(({ id, label }) => el('button', {
    type: 'button', 'aria-pressed': String(id === tool),
    onclick() { tool = id; toolButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(TOOLS[i].id === tool))); },
  }, label));

  const element = el('main.level', {},
    el('header.bar', {},
      el('a.icon-link', { href: '#/', 'aria-label': 'All levels' }, icon('back')),
      el('h1', {}, 'Free floor')),
    el('p.task', {}, 'Pick something and tap a cell to place it. Tap again to remove it. Tap the cube to turn it.'),
    el('div.palette', { role: 'group', 'aria-label': 'What to place' }, toolButtons),
    bench.element);

  return {
    element,
    title: 'Free floor',
    enter() {
      bench.start({ code: free.code });
      bench.say('');
      stage.scene.onTapCell = tapCell;
    },
    leave() {
      stage.scene.onTapCell = null;
      bench.leave();
    },
  };
}
