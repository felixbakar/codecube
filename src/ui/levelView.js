import { el, icon, star } from '../app/dom.js';
import { farmProgress } from '../farm/progress.js';
import { judge, NEEDS } from '../game/rules.js';
import { createWorld } from '../game/world.js';
import { levelAfter } from '../levels/index.js';
import { solutions } from '../levels/solutions.js';
import { codeBox } from './highlight.js';
import { Workbench } from './workbench.js';

/** One level: the task, the workbench and the stars. */
export function levelView({ level, stage, store, sound }) {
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
    bench.setCode(level.code ?? '');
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
      bench.start({ code: draft?.code ?? level.code ?? '', help: draft?.help });
      bench.say(firstTip(level));
    },
    leave: () => bench.leave(),
  };
}

function firstTip(level) {
  if (level.buttons?.length && level.number <= 2) return 'Tap the commands to build the code, or type it yourself. New lines land under the blue line number.';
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
  if (after.flowers > before.flowers) return `${after.flowers - before.flowers === 1 ? 'A new flower' : 'New flowers'} in the meadow around your farm.`;
  return null;
}

function resultCard(level, { message, stars }, facts, total, news) {
  const next = levelAfter(level);
  const row = (key, text) => el(stars[key] ? 'li.earned' : 'li', {}, star(total[key]), text);
  return el('section.result', { 'aria-label': 'Result' },
    el('p', {}, message),
    news ? el('p.farm-news', {}, icon('house'), el('span', {}, news, ' ', el('a', { href: '#/' }, 'See your farm'))) : null,
    el('ul.goals', {},
      row('clear', 'Solved'),
      row('short', stars.short ? `Short code: ${facts.statements} lines` : `Short code: you used ${facts.statements} lines, the goal is ${level.target}`),
      row('hand', stars.hand ? 'Typed by hand' : 'Type it by hand: start over and skip the command buttons, hints and answers')),
    next
      ? el('a.button.go', { href: `#/level/${next.id}` }, `Next: ${next.title}`)
      : el('a.button.go', { href: level.isCourse ? '#/' : '#/free' }, level.isCourse ? 'Look at your farm' : 'Build your own floor'));
}
