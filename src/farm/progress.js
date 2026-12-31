import { course, levels } from '../levels/index.js';

const MOST_FLOWERS = 180; // there is only so much room in the meadow

/**
 * How far the farm has come. Everything follows from the stars, so there is
 * nothing extra to save. The parts are built on the farm course, and the stars
 * from all other levels grow flowers in the meadow.
 */
export function farmProgress(store) {
  const done = course.filter((level) => store.stars(level.id).clear);
  return {
    built: done.length,
    total: course.length,
    next: course.find((level) => !store.stars(level.id).clear) ?? null,
    pieces: done.flatMap((level) => level.builds),
    flowers: Math.min(store.countStars(levels), MOST_FLOWERS),
  };
}

/** The farm is built in order. Every other level is always open. */
export const isOpen = (level, store) => !level.isCourse || course.slice(0, level.number - 1).every((before) => store.stars(before.id).clear);
