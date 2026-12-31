import airmail from './airmail.js';
import board from './board.js';
import choices from './choices.js';
import factory from './factory.js';
import farm from './farm.js';
import functions from './functions.js';
import greenhouse from './greenhouse.js';
import groundwork from './groundwork.js';
import loops from './loops.js';
import until from './until.js';
import variables from './variables.js';
import vault from './vault.js';
import zero from './zero.js';

/**
 * Chapters in the order they are played, from the very first line of code. To
 * add one: create a file next to this one and list it here. The map, the
 * numbering and the tests pick it up on their own.
 */
export const chapters = [zero, loops, choices, until, variables, functions, groundwork, airmail, greenhouse, vault, factory, board];

/** Levels with their chapter, stage and number. `isCourse` is true for the parts of the farm. */
const numbered = (list, isCourse) => list
  .flatMap((chapter) => chapter.levels.map((level) => ({ kind: 'write', ...level, chapter: chapter.id, theme: level.theme ?? chapter.theme, isCourse })))
  .map((level, index) => ({ ...level, number: index + 1 }));

export const levels = numbered(chapters, false);

/** The farm has its own numbers. Each part comes after the chapter that teaches what it needs. */
export { farm as courseChapter };
export const course = (() => {
  const chapterBefore = chapters.flatMap((chapter) => Array(chapter.farmParts).fill(chapter.id));
  return numbered([farm], true).map((level, i) => ({ ...level, after: chapterBefore[i] }));
})();

/** Everything in the order it is meant to be played: a chapter, some parts of the farm, the next chapter. */
export const path = chapters.flatMap(({ id }) => [...levels.filter((level) => level.chapter === id), ...course.filter((level) => level.after === id)]);

export const findChapter = (id) => chapters.find((chapter) => chapter.id === id) ?? null;
export const findLevel = (id) => path.find((level) => level.id === id) ?? null;
export const levelAfter = (level) => path[path.findIndex(({ id }) => id === level.id) + 1] ?? null;

/** What the editor starts with. A line with ___ is a gap to fill: { code, gap }, where gap is its line number or null. */
export function startingCode({ code = '' }) {
  const line = code.split('\n').findIndex((text) => text.trim() === '___');
  return { code: code.replace('___', ''), gap: line < 0 ? null : line + 1 };
}

/** What a level asks of the player, easiest first. */
export const KINDS = {
  watch: { name: 'Just watch', text: 'The code is already finished.' },
  change: { name: 'Change one thing', text: 'The rest of the code is right.' },
  fill: { name: 'Fill in what is missing', text: 'It goes on the marked line.' },
  write: { name: 'Write the code', text: '' },
  repair: { name: 'Find the mistake', text: 'Run it first, and see what happens.' },
  exam: { name: 'Exam', text: 'Nothing new here. You know all of it.' },
};
