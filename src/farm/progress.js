import { course, levels, path } from '../levels/index.js';

const MOST_FLOWERS = 180; // there is only so much room in the meadow

/**
 * How far the farm has come. Everything follows from the stars, so there is
 * nothing extra to save. The parts are built on the farm course, and the stars
 * from all other levels grow flowers in the meadow.
 */
export function farmProgress(store) {
  const isClear = ({ id }) => store.stars(id).clear;
  const done = course.filter(isClear);
  const next = course.find((level) => !isClear(level)) ?? null;
  return {
    built: done.length,
    total: course.length,
    next,
    isReady: Boolean(next) && levels.filter((level) => level.chapter === next.after).every(isClear), // the chapter before it is done
    pieces: done.flatMap((level) => level.builds),
    flowers: Math.min(store.countStars(levels), MOST_FLOWERS),
  };
}

/** The next thing to do, on the way from the first line of code to the last part of the farm. */
export const nextOnPath = (store) => path.find((level) => !store.stars(level.id).clear && isOpen(level, store)) ?? null;

/** The farm is built in order. Every other level is always open. */
export const isOpen = (level, store) => !level.isCourse || course.slice(0, level.number - 1).every((before) => store.stars(before.id).clear);
