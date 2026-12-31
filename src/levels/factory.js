import { COLORS } from '../game/colors.js';

const { BROWN, RED, GREEN, BLUE } = COLORS;
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));

/** Parcels arrive here, with a belt to a bin in three directions. */
const STATION = [2, 1];
const AHEAD = { belts: [[3, 1, 0], [4, 1, 0]], bin: [5, 1] };
const RIGHT = { belts: [[2, 2, 1]], bin: [2, 3] };
const BEHIND = { belts: [[1, 1, 2]], bin: [0, 1] };

/** station(parcels, [AHEAD, RED], [RIGHT, BLUE]) builds a layout with one line for each pair. */
const station = (parcels, ...lines) => ({
  start: [...STATION, 0],
  feed: [...STATION, parcels],
  belts: lines.flatMap(([line]) => line.belts),
  bins: lines.map(([line, color]) => [...line.bin, color]),
});
/** A random number of parcels with every color in the list at least once. */
const mixed = (random, colors, min, max) => random.pick([...colors, ...times(random.int(min, max) - colors.length, () => random.pick(colors, 1)[0])], max).map((color) => [color]);
/** Different weights, far enough apart to see. */
const weights = (random, count) => random.pick([3, 8, 14, 19, 25, 30, 36, 42], count);
const row = (list) => ({ boxes: list.map((weight, i) => [i + 1, 1, BROWN, weight]) });
const SWAP = 'if (weigh() > weighAhead()) {';

export default {
  id: 'sorting-line',
  title: 'The sorting line',
  about: 'switch, counting and sorting',
  theme: 'factory',
  picture: 'stage-7.webp',
  farmParts: 2,
  levels: [
    {
      id: 'bin',
      title: 'Into the bin',
      task: 'Four parcels are coming. Send them all to the bin.',
      learn: { title: 'Belts and bins', text: 'drop() on a belt sends the parcel along, all the way to the bin. As soon as the cube has picked up a parcel, the next one rolls in.', code: 'pickUp();\ndrop();' },
      layout: station(times(4, () => [BROWN]), [AHEAD, BROWN]),
      buttons: ['for (int i = 0; i < 4; i++) {', 'pickUp();', 'drop();'],
      maxCalls: { pickUp: 1 },
      hints: ['The cube never has to move.', 'A loop with four rounds: pickUp(); and drop();'],
      target: 3,
      win: 'The line is running.',
    },
    {
      id: 'feed',
      title: 'Until the line is empty',
      task: 'Now nobody knows how many parcels are coming. Send them all to the bin.',
      layout: (random) => station(times(random.int(2, 8), () => [BROWN]), [AHEAD, BROWN]),
      buttons: ['while (boxHere()) {', 'pickUp();', 'drop();'],
      needs: ['while'],
      hints: ['When no more parcels come, the cell under the cube stays empty.', 'while (boxHere()) with pickUp(); and drop(); inside.'],
      target: 3,
      win: 'Programs that handle "however many there are" are the most useful ones.',
    },
    {
      id: 'ride',
      title: 'Ride the belts',
      task: 'Belts carry the cube too. Get to the charging pad with forward(); in the code three times at most.',
      layout: {
        start: [0, 3], belts: [[1, 3, 0], [2, 3, 0], [3, 3, 3], [3, 2, 3], [2, 1, 2], [1, 1, 2]],
        low: [[0, 2], [1, 2], [2, 2], [4, 3], [4, 2]], pad: [0, 0],
      },
      buttons: ['forward();', 'left();', 'right();'],
      maxCalls: { forward: 3 },
      hints: ['One forward takes the cube around the corner to the end of the belt. It keeps facing the same way.', 'forward, left twice, forward, right, forward.'],
      target: 6,
      win: 'Three steps for ten cells.',
    },
    {
      id: 'two-bins',
      title: 'Red or blue',
      task: 'Red parcels go straight ahead and blue ones to the right.',
      learn: { title: 'Save it before it changes', text: 'When the cube takes a parcel, the next one rolls in, and scan() reads that one instead. So save the color before you pick up.', code: 'int color = scan();\npickUp();' },
      layout: (random) => station(mixed(random, [RED, BLUE], 3, 7), [AHEAD, RED], [RIGHT, BLUE]),
      buttons: ['while (boxHere()) {', 'int color = scan();', 'if (color == RED) {', '} else {'],
      hints: ['Save the color, pick up, and then choose.', 'Red: drop(). Otherwise: right(), drop(), left(), so the cube looks ahead again.'],
      target: 8,
      win: 'You saved the value before it was gone. Sensors change, variables don\'t.',
    },
    {
      id: 'switch',
      title: 'Three ways',
      task: 'Red goes straight ahead, green to the right and blue behind the cube.',
      learn: { title: 'switch', text: 'switch compares one value with several cases and jumps to the one that fits. End every case with break, or the program runs on into the next one.', code: 'switch (color) {\n  case RED:\n    drop();\n    break;\n  case GREEN:\n    right();\n    drop();\n    left();\n    break;\n}' },
      layout: (random) => station(mixed(random, [RED, GREEN, BLUE], 4, 7), [AHEAD, RED], [RIGHT, GREEN], [BEHIND, BLUE]),
      buttons: ['while (boxHere()) {', 'int color = scan();', 'switch (color) {', 'case RED:', 'case GREEN:', 'case BLUE:', 'break;'],
      needs: ['switch'],
      hints: ['Start from the last level, and let a switch replace the if.', 'BLUE: left twice, drop, left twice, break. The cube should always end up looking straight ahead.'],
      target: 17,
      win: 'switch is made for exactly this: one value, many ways.',
    },
    {
      id: 'default',
      title: 'Everything else',
      task: 'Red and green share the bin ahead. Blue goes to the right. Everything else goes behind the cube.',
      learn: { title: 'Shared cases and default', text: 'Two cases in a row share the same code. default takes care of everything that didn\'t fit any case.', code: 'switch (color) {\n  case RED:\n  case GREEN:\n    drop();\n    break;\n  default:\n    left();\n}' },
      layout: (random) => station(mixed(random, [RED, GREEN, BLUE, BROWN], 5, 8), [AHEAD, [RED, GREEN]], [RIGHT, BLUE], [BEHIND, BROWN]),
      buttons: ['switch (color) {', 'case RED:', 'case GREEN:', 'case BLUE:', 'default:', 'break;'],
      needs: ['switch'],
      hints: ['Write case RED: and case GREEN: right after each other, with one drop(); under them.', 'The last case doesn\'t need a break, since there is nothing after it.'],
      target: 15,
      win: 'default is the safety net. Good programs have an answer for the unexpected.',
    },
    {
      id: 'tally',
      title: 'Counting colors',
      task: 'Send everything to the bin, and report how many parcels there were of the most common color.',
      learn: { title: 'A list of counters', text: 'BROWN, RED, GREEN and BLUE are really the numbers 0 to 3. So a list with four places has room for one counter per color.', code: 'int count[4] = {0, 0, 0, 0};\ncount[scan()]++;' },
      layout: (random) => {
        const parcels = mixed(random, [BROWN, RED, GREEN, BLUE], 6, 10);
        const count = [0, 0, 0, 0];
        for (const [color] of parcels) count[color]++;
        return { ...station(parcels, [AHEAD]), report: Math.max(...count) };
      },
      buttons: ['int count[4] = {0, 0, 0, 0};', 'count[scan()]++;'],
      needs: ['list'],
      hints: ['First the line: count, pick up and drop until it is empty. Then find the biggest number in the list.', 'int best = 0; and a loop with four rounds: if (count[i] > best) best = count[i]; Report best.'],
      target: 10,
      win: 'No if for every color. The color itself pointed to the right counter.',
    },
    {
      id: 'swap',
      title: 'Lighter to the left',
      task: 'Two parcels stand next to each other. The lighter one should be on the left.',
      learn: { title: 'weigh and swap', text: 'weigh() weighs the parcel under the cube and weighAhead() the one in front. swap() lets them change places. The cube has to hover to reach both, so begin with up();', code: 'up();\nif (weigh() > weighAhead()) {\n  swap();\n}' },
      layout: (random) => ({ start: [0, 1], ...row(weights(random, 2)), order: 'sorted' }),
      buttons: ['up();', 'forward();', SWAP, 'swap();'],
      needs: ['if'],
      hints: ['Hover above the first parcel. Only swap when it is heavier than the next one.', 'up(); forward(); and the if with swap(); inside.'],
      target: 4,
      win: 'Two parcels in order. Every sorting program starts with this one comparison.',
    },
    {
      id: 'bubble-pass',
      title: 'The heavy one goes last',
      task: 'Five parcels. Drive over the row once, so that the heaviest one ends up last.',
      layout: (random) => {
        const list = weights(random, 5);
        if (list.at(-1) === Math.max(...list)) [list[0], list[4]] = [list[4], list[0]];
        return { start: [0, 1], ...row(list), order: 'heaviest last' };
      },
      buttons: ['for (int i = 0; i < 4; i++) {', SWAP, 'swap();', 'forward();'],
      needs: ['loop'],
      hints: ['Five parcels have four neighbors to compare.', 'up, forward, then four rounds: compare and swap, forward.'],
      target: 6,
      win: 'The heaviest parcel came along all the way, like a bubble that rises to the top.',
    },
    {
      id: 'bubble-sort',
      title: 'Bubble sort',
      task: 'Sort the whole row, with the lightest parcel to the left.',
      learn: { title: 'Bubble sort', text: 'One pass puts the heaviest parcel last. Do the pass again, and the second heaviest is in place too. After four passes, all five are in order. This is a famous algorithm.', code: 'for (int pass = 0; pass < 4; pass++) {\n  for (int i = 0; i < 4; i++) {\n  }\n}' },
      layout: (random) => { const list = weights(random, 5); return { start: [0, 1], ...row(list.sort((a, b) => b - a).map((w, i, all) => all[(i + 1) % 5])), order: 'sorted' }; },
      buttons: ['for (int pass = 0; pass < 4; pass++) {', 'for (int i = 0; i < 4; i++) {', SWAP, 'swap();', 'back();'],
      needs: ['for'],
      hints: ['Put the pass from the last level inside another loop. After each pass, the cube has to go back to the first parcel.', 'Inside the outer loop: the pass, and then a small loop with four back();'],
      target: 9,
      win: 'You wrote a real sorting algorithm, the same one computer science students begin with.',
    },
    {
      id: 'fix-sort',
      kind: 'repair',
      title: 'Repair: the sorter',
      task: 'The sorting robot got its program mixed up. Find three mistakes, so the lightest parcel ends up to the left.',
      layout: (random) => { const list = weights(random, 5); return { start: [0, 1], ...row(list.sort((a, b) => b - a)), order: 'sorted' }; },
      code: 'up();\nforward();\nfor (int pass = 0; pass < 2; pass++) {\n  for (int i = 0; i < 4; i++) {\n    if (weigh() < weighAhead()) {\n      swap();\n    }\n    forward();\n  }\n  for (int i = 0; i < 3; i++) {\n    back();\n  }\n}',
      hints: ['Which way does it compare? How far back does it go? And how many passes does it take for five parcels?', 'Line 3: pass < 4. Line 5: > instead of <. Line 10: i < 4.'],
      target: 9,
      win: 'You read someone else\'s algorithm, understood it and repaired it.',
    },
    {
      id: 'exam-7',
      kind: 'exam',
      title: 'Exam: the whole line',
      task: 'Red ahead, green to the right, blue behind. When the line is empty, report the average weight of the parcels.',
      layout: (random) => {
        const parcels = mixed(random, [RED, GREEN, BLUE], 4, 7).map(([color]) => [color, random.int(3, 40)]);
        const sum = parcels.reduce((total, [, weight]) => total + weight, 0);
        return { ...station(parcels, [AHEAD, RED], [RIGHT, GREEN], [BEHIND, BLUE]), report: Math.trunc(sum / parcels.length) };
      },
      needs: ['switch'],
      hints: ['Keep a sum and a count next to the switch. Weigh the parcel before you pick it up.', 'In every round: save the color, sum += weigh(), count++, pickUp(), and the switch. At the end: report(sum / count).'],
      target: 22,
      win: 'You run the whole factory now. Sorting, counting and calculating at the same time.',
    },
  ],
};
