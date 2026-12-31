import { el } from './dom.js';
import { FarmScene } from '../farm/farmScene.js';
import { FlatScene } from '../scene/flatScene.js';
import { Scene } from '../scene/scene.js';
import { View } from '../scene/view.js';

/**
 * Owns the one canvas in the game. Phones only allow a few WebGL contexts, so
 * the farm, the levels and the free floor all borrow this one.
 * Without WebGL there is a flat view from above for levels, and no farm picture.
 */
export function createStage(store) {
  const speed = () => store.settings.speed;
  const chosenQuality = () => {
    const { quality, autoQuality } = store.settings;
    return quality === 'auto' ? autoQuality : Number(quality);
  };
  try {
    const canvas = el('canvas.scene', { role: 'img', 'aria-label': 'CodeCube' });
    const view = new View(canvas, {
      quality: chosenQuality(),
      onQuality: (quality) => {
        if (store.settings.quality === 'auto') store.change({ autoQuality: quality });
        else view.quality = chosenQuality();
      },
    });
    return { canvas, scene: new Scene(view, { speed }), farm: new FarmScene(view), stop: () => view.stop(), applyQuality: () => { view.quality = chosenQuality(); } };
  } catch (error) {
    console.info('Using the flat view', error);
    const scene = new FlatScene({ speed });
    return { canvas: scene.canvas, scene, farm: null, stop: () => scene.stop(), applyQuality() {} };
  }
}
