import { el, icon } from '../app/dom.js';
import { COLORS } from '../game/colors.js';
import { createWorld, MAX_BLOCKS } from '../game/world.js';
import { Workbench } from './workbench.js';

const { RED, GREEN, BLUE } = COLORS;
const same = (x, y) => (cell) => Boolean(cell) && cell[0] === x && cell[1] === y;

/**
 * What can be placed. `list` is where it goes in the layout. `next(cell)` gives
 * the new cell each time it is tapped, or null to take it away.
 */
const toggle = (...extra) => (cell, x, y) => (cell ? null : [x, y, ...extra]);
const TOOLS = [
  { id: 'parcel', label: 'Parcel', list: 'boxes', next: toggle() },
  { id: 'green', label: 'Green parcel', list: 'boxes', next: toggle(GREEN) },
  { id: 'blue', label: 'Blue parcel', list: 'boxes', next: toggle(BLUE) },
  { id: 'red', label: 'Red parcel', list: 'boxes', next: toggle(RED) },
  { id: 'block', label: 'Block', list: 'blocks', next: (cell, x, y) => (cell?.[2] >= MAX_BLOCKS ? null : [x, y, Math.max(cell?.[2] ?? 0, 0) + 1]) },
  { id: 'hole', label: 'Hole', list: 'blocks', next: (cell, x, y) => (cell?.[2] === -1 ? null : [x, y, -1]) },
  { id: 'plant', label: 'Plant', list: 'plants', next: (cell, x, y) => (cell ? null : [x, y, 10 + ((x * 37 + y * 23) % 60)]) },
  { id: 'laser', label: 'Laser', list: 'lasers', next: (cell, x, y) => (cell ? null : [x, y, 2, 2, (x + y) % 4]) },
  { id: 'belt', label: 'Belt', list: 'belts', next: (cell, x, y) => (cell?.[2] === 3 ? null : [x, y, (cell?.[2] ?? -1) + 1]) },
  { id: 'bin', label: 'Bin', list: 'bins', next: toggle() },
  { id: 'rack', label: 'Tall obstacle', list: 'racks', next: toggle() },
  { id: 'low', label: 'Low obstacle', list: 'low', next: toggle() },
  { id: 'pad', label: 'Charging pad' },
  { id: 'cube', label: 'Cube' },
];
const LISTS = ['boxes', 'red', 'racks', 'low', 'blocks', 'plants', 'lasers', 'belts', 'bins'];
const PLACES = [['site', 'Building site'], ['warehouse', 'Warehouse'], ['town', 'Town'], ['greenhouse', 'Greenhouse'], ['vault', 'Vault'], ['factory', 'Factory'], ['bench', 'Workbench']];
const DEFAULT = {
  theme: 'site',
  layout: { start: [0, 2, 0], boxes: [], red: [], racks: [], low: [], blocks: [], plants: [], lasers: [], belts: [], bins: [], pad: null },
  code: '// Your floor, your rules.\nfor (int i = 0; i < 5; i++) {\n  left();\n  for (int j = 0; j <= i; j++) {\n    if (heightAhead() < 4) {\n      build();\n    }\n  }\n  right();\n  forward();\n}',
};

/** Free floor: build a layout by tapping cells, then drive in it. */
export function freeView({ stage, store, sound }) {
  const saved = structuredClone(store.free ?? DEFAULT);
  // Layouts from older versions miss the newer lists.
  const free = { ...saved, layout: { ...structuredClone(DEFAULT.layout), ...saved.layout } };
  let tool = TOOLS[0];

  const bench = new Workbench({
    stage, store, sound,
    theme: free.theme,
    makeWorld: () => createWorld(free.layout),
    onChange: ({ code }) => { free.code = code; store.saveFree(free); },
    onFinish: () => { bench.say('The program is done.'); bench.react('cheer'); },
  });
  bench.onReset = () => {
    Object.assign(free, structuredClone(DEFAULT));
    places.value = free.theme;
    bench.setCode(free.code);
    redraw();
    bench.say('The floor is empty again.');
  };

  function redraw() {
    bench.stop();
    bench.theme = free.theme;
    bench.showWorld(createWorld(free.layout));
    store.saveFree(free);
  }

  function tapCell(x, y) {
    const { layout } = free;
    const here = same(x, y);
    if (tool.id === 'cube') {
      // Tapping the cube again turns it.
      const [, , dir = 0] = layout.start;
      if (here(layout.start)) layout.start = [x, y, (dir + 1) % 4];
      else { clear(x, y, ['blocks']); layout.start = [x, y, dir]; }
    } else if (here(layout.start) && tool.list !== 'blocks') {
      bench.say('The cube is in that cell. Pick Cube to move it.', 'warning');
      return;
    } else if (tool.id === 'pad') {
      const had = here(layout.pad);
      clear(x, y, ['blocks']);
      layout.pad = had ? null : [x, y];
    } else {
      const now = layout[tool.list].find(here);
      const next = tool.next(now, x, y);
      // Parcels may stand on blocks, everything else needs the cell for itself.
      clear(x, y, tool.list === 'boxes' ? ['blocks'] : tool.list === 'blocks' ? ['boxes'] : []);
      layout[tool.list] = layout[tool.list].filter((cell) => !here(cell));
      if (next) layout[tool.list].push(next);
    }
    bench.say('');
    redraw();
  }

  function clear(x, y, keep = []) {
    const { layout } = free;
    const here = same(x, y);
    for (const list of LISTS) if (!keep.includes(list)) layout[list] = layout[list].filter((cell) => !here(cell));
    if (here(layout.pad) && !keep.includes('blocks')) layout.pad = null;
  }

  const toolButtons = TOOLS.map((item) => el('button', {
    type: 'button', 'aria-pressed': String(item === tool),
    onclick() { tool = item; toolButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(TOOLS[i] === tool))); },
  }, item.label));
  const places = el('select', { onchange: () => { free.theme = places.value; redraw(); } },
    PLACES.map(([value, text]) => el('option', { value, selected: value === free.theme }, text)));

  const element = el('main.level', {},
    el('header.bar', {},
      el('a.icon-link', { href: '#/', 'aria-label': 'All levels' }, icon('back')),
      el('h1', {}, 'Free floor')),
    el('p.task', {}, 'Pick something and tap a cell to place it. Tap again to change or remove it. Tap the cube to turn it.'),
    el('label.setting', {}, el('span', {}, 'Place'), places),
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
