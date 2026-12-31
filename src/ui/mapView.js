import { el, icon, star } from '../app/dom.js';
import { farmProgress } from '../farm/progress.js';
import { chapters, levels } from '../levels/index.js';

const BOXES_PER_SHELF = 3;
const MAX_REPLAY = 3; // parts to watch being built after a longer break

/** Chapters the player has opened or closed since the game started: { [id]: boolean }. */
const opened = new Map();

/** Start page: the player's farm, and the levels of every chapter. */
export function mapView({ store, stage, sound }) {
  const next = levels.find((level) => !store.stars(level.id).clear);
  const started = levels.some((level) => store.stars(level.id).clear);
  const farm = farmProgress(store);
  const news = el('p.farm-status', { 'aria-live': 'polite' }, describe(farm));
  const picture = el('div.farm-picture');

  const element = el('main.map', {},
    el('header.hero', {}, picture, el('h1', {}, 'CodeCube')),
    news,
    next
      ? el('a.button.go.continue', { href: `#/level/${next.id}` }, started ? `Continue: ${next.number}. ${next.title}` : `Start: ${next.title}`)
      : el('p.all-done', {}, 'You have solved every level. Go for the missing stars, or build something on the free floor.'),
    el('section.chapters', { 'aria-label': 'Chapters' }, chapters.map((chapter) => chapterRow(chapter, store, next))),
    el('nav.more', { 'aria-label': 'More' },
      el('a', { href: '#/free' }, el('strong', {}, 'Free floor'), 'Build your own layout and try any code'),
      el('a', { href: '#/help' }, icon('book'), 'Commands and C++'),
      el('a', { href: '#/settings' }, icon('gear'), 'Settings and backup')));

  return {
    element,
    title: null,
    enter() {
      if (!stage.farm) {
        picture.classList.add('still');
        news.textContent = `This browser can't draw in 3D, so here is a picture of the finished farm. ${farm.built} of ${farm.total} parts built.`;
        store.sawFarm(farm.built);
        return;
      }
      picture.append(stage.canvas);
      stage.canvas.setAttribute('aria-label', `Your farm. ${describe(farm)}`);
      const from = Math.max(Math.min(store.farmSeen, farm.built), farm.built - MAX_REPLAY);
      stage.farm.show(from, farm.flowers);
      store.sawFarm(farm.built);
      stage.farm.raise(farm.built - from, (part) => {
        news.textContent = `New on your farm: ${part.name}.`;
        sound.play('build');
      }, () => { if (farm.built > from) sound.play('cheer'); });
    },
    leave: () => stage.stop(),
  };
}

function describe({ built, total, next }) {
  if (!built) return 'This meadow is yours. Every level you solve builds a part of your farm.';
  if (!next || built >= total) return 'Your farm is complete. Every star still adds a flower.';
  return `${built} of ${total} parts built. Next: ${next.name}.`;
}

/** One chapter: a row with its picture and stars, that opens to shelves with a parcel for each level. */
function chapterRow(chapter, store, next) {
  const own = levels.filter((level) => level.chapter === chapter.id);
  const rows = [];
  for (let i = 0; i < own.length; i += BOXES_PER_SHELF) rows.push(own.slice(i, i + BOXES_PER_SHELF));
  const picture = (look, loading) => (chapter.picture ? el(`img.${look}`, { src: `./assets/${chapter.picture}`, alt: '', width: 1000, height: 425, loading, decoding: 'async' }) : null);
  const earned = store.countStars(own);
  const isOpen = opened.get(chapter.id) ?? own.includes(next);
  return el('details.chapter', { 'data-theme': chapter.theme, open: isOpen, ontoggle: (event) => opened.set(chapter.id, event.currentTarget.open) },
    el('summary', {},
      picture('thumb', 'eager'),
      el('div.chapter-name', {}, el('h2', {}, chapter.title), el('p', {}, chapter.about)),
      el('p.score', { 'aria-label': `${earned} of ${own.length * 3} stars` }, star(earned > 0), `${earned}/${own.length * 3}`),
      icon('chevron')),
    el('div.rack', {},
      picture('stage-picture', 'lazy'),
      rows.map((shelf) => el('ol.shelf', { start: String(shelf[0].number) }, shelf.map((level) => el('li', {}, parcel(level, store, level === next)))))));
}

function parcel(level, store, isNext) {
  const { clear, short, hand } = store.stars(level.id);
  const stars = [clear, short, hand];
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
