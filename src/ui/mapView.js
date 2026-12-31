import { el, icon, star } from '../app/dom.js';
import { flowers } from '../farm/parts.js';
import { farmProgress, isOpen, nextOnPath } from '../farm/progress.js';
import { TopView } from '../farm/topView.js';
import { chapters, course, courseChapter, findChapter, levels } from '../levels/index.js';

const BOXES_PER_SHELF = 3;

/** Chapters the player has opened or closed since the game started: { [id]: boolean }. */
const opened = new Map();

/** Start page: the player's farm, the next thing to do, and every level. */
export function mapView({ store, stage }) {
  const next = nextOnPath(store);
  const farm = farmProgress(store);
  const picture = el('div.farm-picture');

  const element = el('main.map', {},
    el('header.hero', {}, picture, el('h1', {}, 'CodeCube')),
    el('p.farm-status', {}, describe(farm)),
    next
      ? el('a.button.go.continue', { href: `#/level/${next.id}` }, next.isCourse ? `Build part ${next.number}: ${next.title}` : `${next.number}. ${next.title}`)
      : el('p.all-done', {}, 'You have solved every level. Go for the missing stars, or build something on the free floor.'),
    el('section.chapters', { 'aria-label': 'Chapters' },
      chapterRow(courseChapter, course, store, farm.next, Boolean(next?.isCourse)),
      chapters.map((chapter) => {
        const own = levels.filter((level) => level.chapter === chapter.id);
        return chapterRow(chapter, own, store, next, own.includes(next));
      })),
    el('nav.more', { 'aria-label': 'More' },
      el('a', { href: '#/free' }, el('strong', {}, 'Free floor'), 'Build your own layout and try any code'),
      el('a', { href: '#/help' }, icon('book'), 'Commands and C++'),
      el('a', { href: '#/settings' }, icon('gear'), 'Settings and backup')));

  return {
    element,
    title: null,
    enter() {
      if (!stage.farm) { picture.append(farmFromAbove(farm)); return; }
      picture.append(stage.canvas);
      stage.canvas.setAttribute('aria-label', `Your farm. ${describe(farm)}`);
      stage.farm.show(farm.pieces, farm.flowers);
      stage.farm.rest();
    },
    leave: () => stage.stop(),
  };
}

function describe({ built, total, next, isReady }) {
  if (!next) return 'Your farm is complete. Stars from the other levels still grow flowers.';
  const when = isReady ? 'You are ready for the next one.' : `The next one comes after “${findChapter(next.after).title}”.`;
  if (!built) return isReady ? 'This meadow is yours, and now you know enough to build on it.' : `This meadow is yours. Learn to write code first, and then build a farm on it. It starts after “${findChapter(next.after).title}”.`;
  return `${built} of ${total} parts of your farm are built. ${when}`;
}

/** The same farm without 3D, for browsers that have no WebGL. */
function farmFromAbove(farm) {
  const view = new TopView({ left: -3.6, top: -2.6, width: 12, height: 10, scale: 80 });
  view.add(farm.pieces);
  view.paint(flowers(farm.flowers));
  view.canvas.setAttribute('role', 'img');
  view.canvas.setAttribute('aria-label', `Your farm from above. ${describe(farm)}`);
  return view.canvas;
}

/** One chapter: a row with its picture and stars, that opens to shelves with a parcel for each level. */
function chapterRow(chapter, own, store, next, startsOpen) {
  const rows = [];
  for (let i = 0; i < own.length; i += BOXES_PER_SHELF) rows.push(own.slice(i, i + BOXES_PER_SHELF));
  const picture = (look, loading) => (chapter.picture ? el(`img.${look}`, { src: `./assets/${chapter.picture}`, alt: '', width: 1000, height: 425, loading, decoding: 'async' }) : null);
  const earned = store.countStars(own);
  return el('details.chapter', { 'data-theme': chapter.theme, open: opened.get(chapter.id) ?? startsOpen },
    el('summary', { onclick: (event) => opened.set(chapter.id, !event.currentTarget.parentElement.open) },
      picture('thumb', 'eager'),
      el('div.chapter-name', {}, el('h2', {}, chapter.title), el('p', {}, chapter.about)),
      el('p.score', { 'aria-label': `${earned} of ${own.length * 3} stars` }, star(earned > 0), `${earned}/${own.length * 3}`),
      icon('chevron')),
    el('div.rack', {},
      picture('stage-picture', 'lazy'),
      rows.map((shelf) => el('ol.shelf', { start: String(shelf[0].number) }, shelf.map((level) => el('li', {}, isOpen(level, store) ? parcel(level, store, level === next) : lockedParcel(level)))))));
}

/** A part of the farm that has to wait for the ones before it. */
function lockedParcel({ number, title }) {
  return el('div.parcel.locked', {},
    el('span.label', {},
      el('span.number', {}, String(number)),
      el('span.name', {}, title),
      el('span.wait', {}, icon('lock'), 'Locked')));
}

function parcel(level, store, isNext) {
  const { clear, short, hand } = store.stars(level.id);
  const stars = [clear, short, hand];
  const count = stars.filter(Boolean).length;
  return el(`a.parcel${isNext ? '.next' : ''}${count ? '.open' : ''}`, {
    href: `#/level/${level.id}`,
    'aria-label': `${level.isCourse ? 'Part' : 'Level'} ${level.number}: ${level.title}. ${count} of 3 stars.`,
  },
  el('span.label', {},
    el('span.number', {}, String(level.number)),
    el('span.name', {}, level.title),
    el('span.stars', {}, stars.map(star))));
}
