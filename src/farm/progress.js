import { levels } from '../levels/index.js';
import { parts } from './parts.js';

/** How far the farm has come. Everything follows from the stars, so there is nothing extra to save. */
export function farmProgress(store) {
  let solved = 0;
  let extra = 0;
  for (const level of levels) {
    const { clear, short, hand } = store.stars(level.id);
    solved += Number(clear);
    extra += Number(short) + Number(hand);
  }
  const built = Math.min(solved, parts.length);
  return { built, total: Math.min(parts.length, levels.length), flowers: extra, next: parts[built] ?? null };
}
