import { el } from './dom.js';
import { Scene } from '../scene/scene.js';

/**
 * Owns the one canvas in the game. Phones only allow a few WebGL contexts, so
 * views borrow this one instead of making their own.
 */
export function createStage(store) {
  const canvas = el('canvas.scene', { role: 'img', 'aria-label': 'Warehouse floor' });
  const chosenQuality = () => {
    const { quality, autoQuality } = store.settings;
    return quality === 'auto' ? autoQuality : Number(quality);
  };
  const scene = new Scene(canvas, {
    quality: chosenQuality(),
    speed: () => store.settings.speed,
    onQuality: (quality) => {
      if (store.settings.quality === 'auto') store.change({ autoQuality: quality });
      else scene.quality = chosenQuality();
    },
  });
  return { canvas, scene, applyQuality: () => { scene.quality = chosenQuality(); } };
}
