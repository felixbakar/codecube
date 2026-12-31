import { el, icon, star } from '../app/dom.js';
import { farmProgress } from '../farm/progress.js';
import { judge, NEEDS } from '../game/rules.js';
import { createWorld } from '../game/world.js';
import { findChapter, KINDS, levelAfter, levels, startingCode } from '../levels/index.js';
import { solutions } from '../levels/solutions.js';
import { codeBox } from './highlight.js';
import { Workbench } from './workbench.js';

/** One level: the task, the workbench and the stars. */
export function levelView({ level, stage, store, sound }) {
  const first = startingCode(level);
  const bench = new Workbench({
    stage, store, sound,
    theme: level.theme,
    buttons: level.buttons,
    level,
    solution: solutions[level.id],
    makeWorld: () => createWorld(level.layout),
    onChange: (draft) => store.saveDraft(level.id, draft),
    onFinish: finish,
  });
  bench.onReset = () => {
    bench.stop();
    store.saveDraft(level.id, null);
    bench.setCode(first.code, false, first.gap);
    bench.after.replaceChildren();
    bench.showWorld(createWorld(level.layout));
    bench.say('Started over.');
  };

  function finish(run) {
    const verdict = judge({ ...run, level });
    if (!verdict.cleared) {
      bench.say(verdict.message, 'warning');
      bench.react('puzzled');
      return;
    }
    const before = farmProgress(store);
    const total = store.addStars(level.id, verdict.stars);
    const after = farmProgress(store);
    bench.say('');
    bench.closeHelp();
    bench.after.replaceChildren(resultCard(level, verdict, run.facts, total, farmNews(level, before, after)));
    bench.react('cheer');
  }

  const element = el('main.level', {},
    el('header.bar', {},
      el('a.icon-link', { href: '#/', 'aria-label': 'All levels' }, icon('back')),
      el('h1', {}, el('span.number', {}, String(level.number)), level.title)),
    kindLine(level),
    lessonBefore(level, store),
    el('p.task', {}, level.task),
    ruleList(level),
    level.learn ? learnCard(level, store) : null,
    bench.element,
  );

  return {
    element,
    title: level.title,
    enter() {
      const draft = store.draft(level.id);
      const code = draft?.code ?? first.code;
      bench.start({ code, help: draft?.help, gap: code === first.code ? first.gap : null });
      bench.say(firstTip(level));
    },
    leave: () => bench.leave(),
  };
}

/** What kind of level it is, so the player knows how much there is to do. */
function kindLine({ kind }) {
  const { name, text } = KINDS[kind];
  return el('p.kind', {}, el('strong', {}, name), text ? ` ${text}` : '');
}

/** The farm can be built at any time, but a part is easier after the chapter that teaches what it needs. */
function lessonBefore(level, store) {
  if (!level.isCourse || store.stars(level.id).clear) return null;
  const lesson = levels.find(({ id, chapter }) => chapter === level.after && !store.stars(id).clear);
  if (!lesson) return null;
  return el('p.lesson', {}, icon('book'), el('span', {}, 'This part is easier after the chapter ', el('a', { href: `#/level/${lesson.id}` }, findChapter(level.after).title), '.'));
}

function firstTip(level) {
  if (level.id === 'forward' || level.id === 'farm-pegs') return 'Tap the commands to build the code, or type it yourself. New lines land under the blue line number.';
  return '';
}

function ruleList(level) {
  const rules = [
    ...Object.entries(level.maxCalls ?? {}).map(([name, max]) => [el('code', {}, `${name}()`), max === 0 ? ' can\'t be used' : ` at most ${max === 1 ? 'once' : max === 2 ? 'twice' : `${max} times`}`]),
    ...(level.needs ?? []).map((need) => [`Use ${NEEDS[need]}`]),
  ];
  return rules.length ? el('ul.rules', {}, rules.map((rule) => el('li', {}, rule))) : null;
}

function learnCard(level, store) {
  const { title, text, code } = level.learn;
  return el('details.learn', { open: !store.stars(level.id).clear },
    el('summary', {}, title),
    el('p', {}, text),
    code ? codeBox(code) : null);
}

/** What this run did for the farm, as a sentence. */
function farmNews(level, before, after) {
  if (after.built > before.built) return `${level.builds.length === 1 ? 'One new piece' : `${level.builds.length} new pieces`} on your farm. ${after.next ? '' : 'It is complete!'}`.trim();
  if (level.kind === 'exam' && after.flowers > before.flowers) return `${after.flowers - before.flowers === 1 ? 'A new flower' : 'New flowers'} in the meadow around your farm.`;
  return null;
}

function resultCard(level, { message, stars }, facts, total, news) {
  const next = levelAfter(level);
  const isWatching = level.kind === 'watch';
  const row = (key, text) => el(stars[key] ? 'li.earned' : 'li', {}, star(total[key]), text);
  return el('section.result', { 'aria-label': 'Result' },
    el('p', {}, message),
    news ? el('p.farm-news', {}, icon('house'), el('span', {}, news, ' ', el('a', { href: '#/' }, 'See your farm'))) : null,
    isWatching ? null : el('ul.goals', {},
      row('clear', 'Solved'),
      row('short', stars.short ? `Short code: ${facts.statements} lines` : `Short code: you used ${facts.statements} lines, the goal is ${level.target}`),
      row('hand', stars.hand ? 'Typed by hand' : 'Type it by hand: start over and skip the command buttons, hints and answers')),
    next
      ? el('a.button.go', { href: `#/level/${next.id}` }, next.isCourse && !level.isCourse ? `Now build part ${next.number} of your farm` : `Next: ${next.title}`)
      : el('a.button.go', { href: '#/' }, 'Look at your farm'));
}
