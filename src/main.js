import { el } from './app/dom.js';
import { keepStorage, startOffline } from './app/pwa.js';
import { navigate, startRouter } from './app/router.js';
import { Sound } from './app/sound.js';
import { createStage } from './app/stage.js';
import { openStorage } from './app/storage.js';
import { Store } from './app/store.js';
import { isOpen } from './farm/progress.js';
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
  const app = { store, sound, stage: createStage(store) };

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

  startRouter({
    '': () => show({ ...mapView(app), isMap: true }),
    level: (id) => {
      const level = findLevel(id);
      if (level && isOpen(level, store)) show(levelView({ ...app, level }));
      else navigate('');
    },
    free: () => show(freeView(app)),
    help: () => show(helpView()),
    settings: () => show(settingsView(app)),
  }, () => navigate(''));

  addEventListener('pagehide', () => store.flush());
  document.documentElement.dataset.ready = 'true';
  keepStorage();
  startOffline();
}

start().catch((error) => {
  console.error(error);
  root.replaceChildren(el('main.page', {}, el('h1', {}, 'CodeCube could not start'), el('p', {}, 'Reload the page. Your saved progress is still on this device.')));
});
