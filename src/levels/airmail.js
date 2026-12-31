import { COLORS } from '../game/colors.js';

const { RED, GREEN, BLUE } = COLORS;
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const CLIMB = 'while (heightAhead() > height()) {';

export default {
  id: 'air-mail',
  title: 'Air mail',
  about: 'Flying, comparing and combining answers',
  theme: 'town',
  picture: 'stage-4.webp',
  farmParts: 2,
  levels: [
    {
      id: 'take-off',
      title: 'Take-off',
      task: 'Fly over the houses and land on the charging pad.',
      learn: { title: 'up and down', text: 'up() flies one block higher and down() one block lower. The cube can pass over everything that isn\'t higher than itself.', code: 'up();\nforward();\ndown();' },
      layout: { start: [0, 2], blocks: [[1, 2, 1], [2, 2, 1], [4, 2, 1]], pad: [5, 2] },
      buttons: ['for (int i = 0; i < 3; i++) {', 'up();', 'forward();', 'down();'],
      maxCalls: { forward: 1 },
      hints: ['One block up is enough for these houses.', 'up(); then forward(); five times in a loop, and down(); at the end.'],
      target: 4,
      win: 'First flight done!',
    },
    {
      id: 'rooftop',
      title: 'Land on the roof',
      task: 'The charging pad is on the roof of the tower. It is three blocks high.',
      layout: { start: [0, 2], blocks: [[4, 2, 3], [2, 2, 2]], pad: [4, 2] },
      buttons: ['for (int i = 0; i < 3; i++) {', 'up();', 'forward();'],
      maxCalls: { forward: 1, up: 1 },
      hints: ['When the cube is as high as the roof, it just drives onto it.', 'Three times up, then four times forward.'],
      target: 4,
      win: 'No down() needed: the roof came to the cube.',
    },
    {
      id: 'skyline',
      title: 'An unknown skyline',
      task: 'The houses change every time, and the battery only has power to climb as high as the tallest one. Land on the pad.',
      learn: { title: 'Two answers at once', text: 'height() answers how high the cube is. heightAhead() answers how high it is in front of it. Compare the two to know when to climb.', code: 'while (heightAhead() > height()) {\n  up();\n}' },
      layout: (random) => {
        const heights = times(4, () => random.int(0, 4));
        if (!Math.max(...heights)) heights[1] = 2;
        return { start: [0, 2], blocks: heights.map((h, i) => [i + 1, 2, h]), pad: [5, 2], lift: Math.max(...heights) };
      },
      buttons: [CLIMB, 'up();', 'while (height() > 0) {', 'down();'],
      needs: ['while'],
      hints: ['Climb only when the next house is higher than the cube.', 'Five rounds: climb while heightAhead() > height(), then forward. After the loop: down while height() > 0.'],
      target: 6,
      win: 'The cube never climbed more than it had to. Good programs don\'t do more work than needed.',
    },
    {
      id: 'roof-parcels',
      title: 'Parcels on the roofs',
      task: 'There is a parcel on every roof. The cube has to land to pick it up. Finish on the pad.',
      learn: { title: 'landed', text: 'landed() answers true when the cube stands on the ground or on a roof. !landed() is true while it hovers.', code: 'while (!landed()) {\n  down();\n}' },
      layout: (random) => {
        const heights = times(4, () => random.int(1, 4));
        return { start: [0, 2], blocks: heights.map((h, i) => [i + 1, 2, h]), boxes: heights.map((_, i) => [i + 1, 2]), pad: [5, 2] };
      },
      buttons: ['while (!onPad()) {', CLIMB, 'while (!landed()) {', 'if (boxHere()) {'],
      hints: ['Every round is the same: climb if needed, forward, sink until it lands, pick up.', 'while (!onPad()) with everything inside. The pad has no parcel, so check with if (boxHere()).'],
      target: 8,
      win: 'Climb, move, land, work. You built a small autopilot.',
    },
    {
      id: 'deliver',
      title: 'Special delivery',
      task: 'Pick up the blue parcel and drop it on the blue roof.',
      learn: { title: 'drop', text: 'drop() puts the top parcel in the cell in front of the cube. The cube has to be at least as high as the roof. A colored roof only takes a parcel of its own color.', code: 'drop();' },
      layout: { start: [0, 2], boxes: [[1, 2, BLUE]], blocks: [[4, 2, 2, BLUE], [4, 1, 2, RED], [4, 3, 1, GREEN]] },
      buttons: ['forward();', 'pickUp();', 'up();', 'drop();'],
      hints: ['The cube should stop in the cell before the house.', 'forward, pickUp, up twice, forward twice, drop.'],
      target: 7,
      win: 'Delivered! The parcel went down the chute.',
    },
    {
      id: 'find-roof',
      title: 'Whose parcel is this?',
      task: 'The parcel and the roofs change color every time. Find the roof that matches.',
      learn: { title: 'scan and colorAhead', text: 'scan() reads the color of the parcel, and colorAhead() the color of the roof in front. The answers are RED, GREEN, BLUE or BROWN. != means "not equal to".', code: 'while (colorAhead() != scan()) {\n}' },
      layout: (random) => {
        const colors = random.pick([RED, GREEN, BLUE], 3);
        return { start: [0, 2], boxes: [[1, 2, random.pick(colors, 1)[0]]], blocks: colors.map((color, i) => [i + 2, 1, 2, color]) };
      },
      buttons: ['while (colorAhead() != scan()) {', 'up();', 'drop();'],
      hints: ['The houses are to the left of the road. Look at one, and if it is wrong, go on to the next.', 'forward, pickUp, up twice, left. While the colors differ: right, forward, left. Then drop.'],
      target: 10,
      win: 'You compared two sensors with each other instead of with a number.',
    },
    {
      id: 'and',
      title: 'And, or, not',
      task: 'Pick up the parcels on the roofs, but leave the red ones.',
      learn: { title: '&& and ||', text: '&& means "and": both sides have to be true. || means "or": one is enough. If the left side of && is false, C++ never looks at the right side.', code: 'if (boxHere() && scan() != RED) {\n  pickUp();\n}' },
      layout: (random) => {
        const cells = random.pick([1, 2, 3, 4, 5], 4);
        return {
          start: [0, 2], blocks: times(5, (i) => [i + 1, 2, 1]),
          red: [[cells[0], 2]], boxes: [[cells[1], 2, random.pick([GREEN, BLUE], 1)[0]], [cells[2], 2, random.pick([GREEN, BLUE], 1)[0]]],
        };
      },
      buttons: ['if (boxHere() && scan() != RED) {'],
      needs: ['logic'],
      hints: ['scan() fails when there is no parcel, so check boxHere() first.', 'up(); and then five rounds: forward, and the if with pickUp(); inside.'],
      target: 5,
      win: 'The order mattered: boxHere() kept scan() from failing on an empty roof.',
    },
    {
      id: 'tallest',
      title: 'The tallest house',
      task: 'Drive past the houses and report how high the tallest one is.',
      learn: { title: 'Biggest so far', text: 'Remember the biggest value you have seen. Each time you find something bigger, that becomes the new record.', code: 'int best = 0;\nif (heightAhead() > best) {\n  best = heightAhead();\n}' },
      layout: (random) => { const heights = times(5, () => random.int(1, 4)); return { start: [0, 2], blocks: heights.map((h, x) => [x, 1, h]), report: Math.max(...heights) }; },
      buttons: ['int best = 0;', 'if (heightAhead() > best) {'],
      needs: ['variable'],
      hints: ['The cube drives on the ground. Look left at every house.', 'In every round: left, the if with best = heightAhead(); inside, right, forward. Report best after the loop.'],
      target: 8,
      win: 'High scores, warmest days, cheapest prices: they are all found this way.',
    },
    {
      id: 'fix-flight',
      kind: 'repair',
      title: 'Repair: the autopilot',
      task: 'The autopilot crashes. Find three mistakes.',
      layout: { start: [0, 2], blocks: [[1, 2, 1], [2, 2, 4], [3, 2, 2]], pad: [5, 2] },
      code: 'up();\nfor (int i = 0; i < 4; i++) {\n  if (heightAhead() > height()) {\n    up();\n  }\n  forward();\n}\nwhile (landed()) {\n  down();\n}',
      hints: ['One step up isn\'t always enough. Which word repeats until it is?', 'Line 3 should be while. Line 2 needs five rounds. Line 8 should be !landed().'],
      target: 7,
      win: 'if checks once, while keeps checking. Mixing them up is easy, and now you know how it looks.',
    },
    {
      id: 'exam-4',
      kind: 'exam',
      title: 'Exam: the beacon',
      task: 'The cube carries a beacon. Find the tallest house and put the beacon on its roof.',
      layout: (random) => {
        const heights = times(5, () => random.int(1, 3));
        const tallest = random.int(0, 4);
        heights[tallest] = 4;
        return { start: [0, 2], blocks: heights.map((h, x) => [x, 1, h]), carried: [COLORS.BROWN], beacon: [tallest, 1] };
      },
      leaveBoxes: true,
      needs: ['variable'],
      hints: ['Remember two things: how high the record is, and in which round you found it.', 'First pass: save best and place = i. Then back() from 5 down to place, left, climb while height() < best, and drop.'],
      target: 15,
      win: 'The whole town can see the beacon. You searched, remembered and went back, all on your own.',
    },
  ],
};
