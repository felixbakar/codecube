import chapter1 from './chapter1.js';
import chapter2 from './chapter2.js';
import chapter3 from './chapter3.js';
import chapter4 from './chapter4.js';
import chapter5 from './chapter5.js';
import chapter6 from './chapter6.js';
import chapter7 from './chapter7.js';
import chapter8 from './chapter8.js';
import farm from './farm.js';

/**
 * To add a chapter: create chapterN.js next to this file and list it here.
 * The map, the numbering and the tests pick it up on their own.
 */
export const chapters = [chapter1, chapter2, chapter3, chapter4, chapter5, chapter6, chapter7, chapter8];

/** Levels with their chapter, stage and number. `isCourse` is true for the parts of the farm. */
const numbered = (list, isCourse) => list
  .flatMap((chapter) => chapter.levels.map((level) => ({ ...level, chapter: chapter.id, theme: chapter.theme, isCourse })))
  .map((level, index) => ({ ...level, number: index + 1 }));

export const levels = numbered(chapters, false);

/** The farm is a course of its own, played in order, with its own numbers. */
export { farm as courseChapter };
export const course = numbered([farm], true);

export const findLevel = (id) => [...levels, ...course].find((level) => level.id === id) ?? null;
export const levelAfter = (level) => (level.isCourse ? course : levels)[level.number] ?? null;
