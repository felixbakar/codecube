import { el } from './app/dom.js';
import { keepStorage, startOffline } from './app/pwa.js';
import { navigate, startRouter } from './app/router.js';
import { Sound } from './app/sound.js';
import { createStage } from './app/stage.js';
import { openStorage } from './app/storage.js';
import { Store } from './app/store.js';
import { findLevel } from './levels/index.js';
import { freeView } from './ui/freeView.js';
import { helpView } from './ui/helpView.js';
import { levelView } from './ui/levelView.js';
import { mapView } from './ui/mapView.js';
import { settingsView } from './ui/settingsView.js';

const root = document.getElementById('app');

async function start() {
  const store = await new Store(await openStorage()).load();
  const sound = new Sound(() => store.settings.sound);
  let stage = null;
  try { stage = createStage(store); } catch (error) { console.error(error); }
  const app = { store, sound, stage };

  let current = null;
  let mapScroll = 0;
  const show = (view) => {
    if (current?.isMap) mapScroll = scrollY;
    current?.leave?.();
    current = view;
    root.replaceChildren(view.element);
    document.title = view.title ? `${view.title} – CodeCube` : 'CodeCube';
    scrollTo(0, view.isMap ? mapScroll : 0);
    view.enter?.();
  };
  const needsStage = (make) => stage ? make() : noGraphics();

  startRouter({
    '': () => show({ ...mapView(app), isMap: true }),
    level: (id) => {
      const level = findLevel(id);
      if (level) show(needsStage(() => levelView({ ...app, level })));
      else navigate('');
    },
    free: () => show(needsStage(() => freeView(app))),
    help: () => show(helpView()),
    settings: () => show(settingsView({ ...app, stage: stage ?? { applyQuality() {} } })),
  }, () => navigate(''));

  addEventListener('pagehide', () => store.flush());
  document.documentElement.dataset.ready = 'true';
  keepStorage();
  startOffline();
}

function noGraphics() {
  return {
    element: el('main.page', {}, el('h1', {}, 'The 3D view can\'t start'),
      el('p', {}, 'CodeCube needs WebGL, and this browser has it turned off. Try another browser, or close other tabs and reload.'),
      el('a.button', { href: '#/' }, 'All levels')),
    title: 'No 3D view',
  };
}

start().catch((error) => {
  console.error(error);
  root.replaceChildren(el('main.page', {}, el('h1', {}, 'CodeCube could not start'), el('p', {}, 'Reload the page. Your saved progress is still on this device.')));
});
