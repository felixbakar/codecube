import { el } from './dom.js';
import { FlatScene } from '../scene/flatScene.js';
import { Scene } from '../scene/scene.js';

/**
 * Owns the one canvas in the game. Phones only allow a few WebGL contexts, so
 * views borrow this one instead of making their own. Without WebGL the game
 * falls back to a flat view from above.
 */
export function createStage(store) {
  const canvas = el('canvas.scene', { role: 'img', 'aria-label': 'Warehouse floor' });
  const chosenQuality = () => {
    const { quality, autoQuality } = store.settings;
    return quality === 'auto' ? autoQuality : Number(quality);
  };
  const speed = () => store.settings.speed;
  let scene;
  const options = {
    quality: chosenQuality(),
    speed,
    onQuality: (quality) => {
      if (store.settings.quality === 'auto') store.change({ autoQuality: quality });
      else scene.quality = chosenQuality();
    },
  };
  try {
    scene = new Scene(canvas, options);
  } catch (error) {
    console.info('Using the flat view', error);
    scene = new FlatScene({ speed });
  }
  return { canvas: scene.canvas, scene, applyQuality: () => { scene.quality = chosenQuality(); } };
}
