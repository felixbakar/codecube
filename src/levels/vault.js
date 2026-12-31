import { COLORS } from '../game/colors.js';

const { BROWN, RED, GREEN, BLUE } = COLORS;
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));

/** Walls from the back to the front with one opening in row 2. The ones in front are low, so they hide nothing. */
const barriers = (...columns) => ({ racks: columns.flatMap((x) => [[x, 0], [x, 1]]), low: columns.map((x) => [x, 3]) });
const PATIENTLY = 'while (laserAhead()) {';

/** A laser that is on for 3 moves and off for 2, starting anywhere in that rhythm. */
const laser = (random, x, y) => [x, y, 3, 2, random.int(0, 4)];

export default {
  id: 'vault',
  title: 'The vault',
  about: 'Waiting, codes, true or false',
  theme: 'vault',
  picture: 'stage-6.webp',
  farmParts: 0,
  levels: [
    {
      id: 'plate',
      title: 'Step on it',
      task: 'The plate on the floor opens the door. Then drive to the charging pad.',
      learn: { title: 'Pressure plates', text: 'A door without a keypad opens when the cube drives onto the plate. It stays open after that.', code: 'forward();' },
      layout: { start: [0, 2], plates: [[1, 0, 1]], doors: [[3, 2, 1]], ...barriers(3), pad: [5, 2] },
      buttons: ['for (int i = 0; i < 2; i++) {', 'forward();', 'back();', 'left();', 'right();'],
      hints: ['The plate is two cells to the left of the road.', 'forward, left, twice forward onto the plate, twice back, right, and then four times forward.'],
      target: 9,
      win: 'The door is open. This vault has more of them.',
    },
    {
      id: 'laser',
      title: 'Red light',
      task: 'Get past the laser and drive to the charging pad.',
      learn: { title: 'wait and laserAhead', text: 'Lasers go on and off. laserAhead() answers true while the one in front of the cube is on, and wait() lets one move go by. Lasers are safe: they stay off while the cube is in them.', code: 'while (laserAhead()) {\n  wait();\n}' },
      layout: (random) => ({ start: [0, 2], lasers: [laser(random, 2, 2)], ...barriers(2), pad: [4, 2] }),
      buttons: ['for (int i = 0; i < 4; i++) {', PATIENTLY, 'wait();', 'forward();'],
      needs: ['while'],
      hints: ['Before every step, wait as long as there is a laser ahead.', 'Four rounds: while (laserAhead()) with wait(); inside, and then forward();'],
      target: 4,
      win: 'The program waited exactly as long as it had to. Real machines wait for sensors the same way.',
    },
    {
      id: 'laser-hall',
      title: 'The laser hall',
      task: 'Fetch the gold behind the three lasers. wait(); may only appear once in the code.',
      layout: (random) => {
        const walls = barriers(1, 3);
        return { start: [0, 2], lasers: [laser(random, 1, 2), laser(random, 3, 2), laser(random, 4, 1)], racks: [...walls.racks, [5, 1]], low: walls.low, boxes: [[4, 0]] };
      },
      buttons: ['void step() {', PATIENTLY, 'wait();', 'step();'],
      needs: ['function'],
      maxCalls: { wait: 1 },
      hints: ['Make a command called step that waits for the laser and then drives forward.', 'step() four times, left(), step() twice, pickUp().'],
      target: 10,
      win: 'step() is a safer forward(). You improved a command by wrapping it in your own.',
    },
    {
      id: 'code',
      title: 'Read the code',
      task: 'The screen shows the code for the door. It is new every time.',
      learn: { title: 'readScreen and enterCode', text: 'readScreen() reads the number on the screen in front of the cube. enterCode(number) types it at the door in front. Save the number in a variable on the way there.', code: 'int code = readScreen();\nenterCode(code);' },
      layout: (random) => { const code = random.int(10, 99); return { start: [0, 2], screens: [[1, 1, code]], doors: [[3, 2, 1, code]], ...barriers(3), pad: [5, 2] }; },
      buttons: ['int code = readScreen();', 'enterCode(code);'],
      hints: ['The cube has to look at the screen to read it, and at the door to type.', 'forward, left, read the code, right, forward, enter the code, three times forward.'],
      target: 8,
      win: 'The variable carried the code from the screen to the door.',
    },
    {
      id: 'code-sum',
      title: 'Four screens',
      task: 'The code is the sum of the numbers on all four screens. The charging pad is behind the door.',
      layout: (random) => {
        const numbers = times(4, () => random.int(1, 20));
        return { start: [0, 2], screens: numbers.map((n, x) => [x, 1, n]), doors: [[5, 2, 1, numbers.reduce((a, b) => a + b)]], racks: [[5, 0], [5, 1]], low: [[5, 3]], pad: [5, 2] };
      },
      buttons: ['int sum = 0;', 'sum += readScreen();', 'enterCode(sum);'],
      needs: ['loop', 'variable'],
      hints: ['You did this in the greenhouse: add one number in every round.', 'Four rounds: left, sum += readScreen(), right, forward. Then enter the sum and drive in.'],
      target: 8,
      win: 'Four numbers became one code.',
    },
    {
      id: 'digits',
      title: 'Split the number',
      task: 'The screen shows two digits. The first one opens the first door, and the second one the second door.',
      learn: { title: 'Taking digits apart', text: 'With whole numbers, 47 / 10 is 4, because the decimals disappear. 47 % 10 is 7, because that is what is left over. Together they split a number into its digits.', code: 'enterCode(47 / 10);\nenterCode(47 % 10);' },
      layout: (random) => {
        const [first, second] = [random.int(1, 9), random.int(0, 9)];
        return { start: [0, 2], screens: [[1, 1, first * 10 + second]], doors: [[3, 2, 1, first], [4, 2, 2, second]], ...barriers(3, 4), pad: [5, 2] };
      },
      buttons: ['int number = readScreen();', 'enterCode(number / 10);', 'enterCode(number % 10);'],
      hints: ['Read the number into a variable. / 10 gives the first digit, and % 10 the last.', 'After the screen: right, forward, enterCode(number / 10), forward, enterCode(number % 10), and forward twice.'],
      target: 10,
      win: 'Clocks, prices and displays are split into digits just like this.',
    },
    {
      id: 'bool',
      title: 'Seen anything red?',
      task: 'Look at the boxes along the wall. If any of them is red, the exit is to the left. Otherwise it is to the right.',
      learn: { title: 'bool', text: 'A bool is a variable that is either true or false. Start with false, and change it when you find what you are looking for. Then the program remembers it for later.', code: 'bool found = false;\nif (colorAhead() == RED) {\n  found = true;\n}' },
      layout: (random) => {
        const colors = times(5, () => random.pick([BROWN, GREEN, BLUE], 1)[0]);
        const red = random.next() < 0.5;
        if (red) colors[random.int(0, 4)] = RED;
        return { start: [0, 2], boxes: colors.map((color, x) => [x, 1, color]), pad: [5, red ? 1 : 3] };
      },
      leaveBoxes: true,
      buttons: ['bool red = false;', 'if (colorAhead() == RED) {', 'red = true;', 'if (red) {', '} else {'],
      needs: ['bool'],
      hints: ['colorAhead() reads boxes too. Look left in every round and remember if one was red.', 'Never set it back to false. After the loop: if (red) left(); else right(); and then forward();'],
      target: 11,
      win: 'One little true or false was enough to remember the whole wall.',
    },
    {
      id: 'crack',
      title: 'The forgotten code',
      task: 'The guard has forgotten the code. It is a single digit, and this door doesn\'t mind wrong answers. Try them all.',
      learn: { title: 'break', text: 'break leaves the loop right away. Use it when you have found what you were looking for.', code: 'for (int code = 0; code < 10; code++) {\n  enterCode(code);\n  if (!wallAhead()) {\n    break;\n  }\n}' },
      layout: (random) => ({ start: [0, 2], doors: [[3, 2, 1, random.int(3, 9)]], patient: true, ...barriers(3), pad: [4, 2] }),
      buttons: ['for (int code = 0; code < 10; code++) {', 'enterCode(code);', 'if (!wallAhead()) {', 'break;'],
      needs: ['break'],
      hints: ['Drive up to the door first. A closed door counts as a wall.', 'In the loop: enter the code, and if (!wallAhead()) break; After the loop, drive in.'],
      target: 8,
      win: 'Ten tries at most. That is why real codes are long, and why real locks stop you after a few wrong ones.',
    },
    {
      id: 'fix-vault',
      kind: 'repair',
      title: 'Repair: the night guard',
      task: 'The code for the door is the number on the screen plus 7. Find the three mistakes in the guard\'s program.',
      layout: (random) => {
        const number = random.int(10, 80);
        const walls = barriers(1, 2, 4);
        return { start: [0, 2], lasers: [laser(random, 1, 2), laser(random, 2, 2)], screens: [[3, 1, number]], doors: [[4, 2, 1, number + 7]], ...walls, pad: [5, 2] };
      },
      code: 'for (int i = 0; i < 2; i++) {\n  if (laserAhead()) {\n    wait();\n  }\n  forward();\n}\nleft();\nint code = readScreen() + 7;\nenterCode(code);\nforward();\nforward();',
      hints: ['One wait isn\'t always enough, the screen is three cells away, and the door isn\'t where the screen is.', 'Line 1: i < 3. Line 2: while instead of if. Between line 8 and 9: right();'],
      target: 10,
      win: 'The night guard says thanks.',
    },
    {
      id: 'exam-6',
      kind: 'exam',
      title: 'Exam: the gold',
      task: 'The code is the two digits on the screen added together. Get past the lasers and fetch both gold stacks.',
      layout: (random) => {
        const number = random.int(11, 98);
        const walls = barriers(1, 3, 4);
        return {
          start: [0, 2], lasers: [laser(random, 1, 2), laser(random, 4, 2)], screens: [[2, 1, number]],
          doors: [[3, 2, 1, Math.floor(number / 10) + (number % 10)]], ...walls, boxes: [[5, 2], [5, 1]],
        };
      },
      hints: ['You need step() from the laser hall, and / and % for the digits.', 'step twice, left, read, right, enterCode(number / 10 + number % 10), step three times, pick up, left, forward, pick up.'],
      target: 16,
      win: 'Lasers, codes and digits. The vault has no secrets left.',
    },
  ],
};
