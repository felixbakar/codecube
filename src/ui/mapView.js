import { el, icon, star } from '../app/dom.js';
import { chapters, levels } from '../levels/index.js';

const BOXES_PER_SHELF = 3;

/** Start page: every chapter is a pallet rack, every level a parcel on it. */
export function mapView({ store }) {
  const next = levels.find((level) => !store.stars(level.id).clear);
  const started = levels.some((level) => store.stars(level.id).clear);

  const element = el('main.map', {},
    el('header.hero', {},
      el('h1', {}, 'CodeCube')),
    el('p.tagline', {}, 'Write C++. Drive the cube.'),
    next
      ? el('a.button.go.continue', { href: `#/level/${next.id}` }, started ? `Continue: ${next.number}. ${next.title}` : `Start: ${next.title}`)
      : el('p.all-done', {}, 'You have solved every level. Go for the missing stars, or build your own floor.'),
    chapters.map((chapter) => rack(chapter, store, next)),
    el('nav.more', { 'aria-label': 'More' },
      el('a', { href: '#/free' }, el('strong', {}, 'Free floor'), 'Build your own layout and try any code'),
      el('a', { href: '#/help' }, icon('book'), 'Commands and C++'),
      el('a', { href: '#/settings' }, icon('gear'), 'Settings and backup')));

  return { element, title: null };
}

function rack(chapter, store, next) {
  const own = levels.filter((level) => level.chapter === chapter.id);
  const shelves = [];
  for (let i = 0; i < own.length; i += BOXES_PER_SHELF) shelves.push(own.slice(i, i + BOXES_PER_SHELF));
  return el('section.chapter', { 'aria-labelledby': `chapter-${chapter.id}` },
    el('div.chapter-head', {},
      el('h2', { id: `chapter-${chapter.id}` }, chapter.title),
      el('p', {}, chapter.about),
      el('p.score', {}, star(true), `${store.countStars(own)} of ${own.length * 3}`)),
    el('div.rack', {}, shelves.map((shelf) => el('ol.shelf', { start: String(shelf[0].number) }, shelf.map((level) => el('li', {}, parcel(level, store, level === next)))))));
}

function parcel(level, store, isNext) {
  const stars = Object.values(store.stars(level.id));
  const count = stars.filter(Boolean).length;
  return el(`a.parcel${isNext ? '.next' : ''}${count ? '.open' : ''}`, {
    href: `#/level/${level.id}`,
    'aria-label': `Level ${level.number}: ${level.title}. ${count} of 3 stars.`,
  },
  el('span.label', {},
    el('span.number', {}, String(level.number)),
    el('span.name', {}, level.title),
    el('span.stars', {}, stars.map(star))));
}
