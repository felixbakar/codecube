import { el, icon, star } from '../app/dom.js';
import { farmProgress } from '../farm/progress.js';
import { chapters, levels } from '../levels/index.js';

const BOXES_PER_SHELF = 3;
const MAX_REPLAY = 3; // parts to watch being built after a longer break

/** Start page: the player's farm, and one shelf of levels for every chapter. */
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
    chapters.map((chapter) => shelves(chapter, store, next)),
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

function shelves(chapter, store, next) {
  const own = levels.filter((level) => level.chapter === chapter.id);
  const rows = [];
  for (let i = 0; i < own.length; i += BOXES_PER_SHELF) rows.push(own.slice(i, i + BOXES_PER_SHELF));
  return el('section.chapter', { 'aria-labelledby': `chapter-${chapter.id}`, 'data-theme': chapter.theme },
    el('div.chapter-head', {},
      el('h2', { id: `chapter-${chapter.id}` }, chapter.title),
      el('p', {}, chapter.about),
      el('p.score', {}, star(true), `${store.countStars(own)} of ${own.length * 3}`)),
    el('div.rack', {},
      chapter.picture ? el('img.stage-picture', { src: `./assets/${chapter.picture}`, alt: '', width: 1000, height: 425, loading: 'lazy', decoding: 'async' }) : null,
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
