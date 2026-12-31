import chapter1 from './chapter1.js';
import chapter2 from './chapter2.js';

/**
 * To add a chapter: create chapterN.js next to this file and list it here.
 * The map, the numbering and the tests pick it up on their own.
 */
export const chapters = [chapter1, chapter2];

export const levels = chapters.flatMap((chapter) => chapter.levels.map((level) => ({ ...level, chapter: chapter.id })))
  .map((level, index) => ({ ...level, number: index + 1 }));

export const findLevel = (id) => levels.find((level) => level.id === id) ?? null;
export const levelAfter = (level) => levels[level.number] ?? null;
