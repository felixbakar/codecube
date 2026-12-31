const FORWARD = 'forward();';
const LEFT = 'left();';
const PICK_UP = 'pickUp();';
const IF_BOX = 'if (boxHere()) {';
const UNTIL_WALL = 'while (!wallAhead()) {';

export default {
  id: 'keep-going',
  title: 'Keep going',
  about: 'while: until the job is done',
  theme: 'warehouse',
  picture: 'stage-until.webp',
  farmParts: 3,
  levels: [
    {
      id: 'while-watch',
      kind: 'watch',
      title: 'How far is it?',
      task: 'The rack stands in a new place every time. Still the cube always stops right in front of it. Run it a few times.',
      learn: { title: 'while', text: 'while means "as long as". The cube asks the question before every round, and goes on as long as the answer is yes. Here: as long as nothing is in the way.', code: 'while (!wallAhead()) {\n  forward();\n}' },
      layout: (random) => { const x = random.int(2, 5); return { start: [0, 1], racks: [[x, 1]], pad: [x - 1, 1] }; },
      code: 'while (!wallAhead()) {\n  forward();\n}',
      win: 'No number anywhere. The cube stops when it is time to stop.',
    },
    {
      id: 'while-fill',
      kind: 'fill',
      title: 'As long as it is clear',
      task: 'Drive as long as nothing is in the way. What goes inside the loop?',
      layout: (random) => { const x = random.int(2, 5); return { start: [0, 2], racks: [[x, 2]], pad: [x - 1, 2] }; },
      buttons: [FORWARD, LEFT],
      code: 'while (!wallAhead()) {\n  ___\n}',
      hints: ['What should the cube do in every round?', 'forward();'],
      target: 2,
      win: 'As long as the way is clear, drive.',
    },
    {
      id: 'while',
      kind: 'write',
      title: 'The parcel by the rack',
      task: 'The parcel is right in front of the rack, and the rack moves. Write the loop yourself, and pick up the parcel after it.',
      layout: (random) => { const x = random.int(2, 5); return { start: [0, 2], boxes: [[x - 1, 2]], racks: [[x, 2]] }; },
      buttons: ['while (!wallAhead()) {', FORWARD, PICK_UP],
      needs: ['while'],
      hints: ['You don\'t know how far it is. Let the cube drive as long as nothing is in the way.', 'while (!wallAhead()) { with forward(); inside, and pickUp(); after the }.'],
      target: 3,
      win: 'Use for when you know the number of rounds. Use while when you only know when to stop.',
    },
    {
      id: 'while-corner',
      kind: 'fill',
      title: 'Around the corner again',
      task: 'The cube drives until it has to stop, and turns. Let it drive until it has to stop once more.',
      layout: (random) => { const [x, y] = [random.int(2, 4), random.int(1, 2)]; return { start: [0, 3], racks: [[x + 1, 3], [x, y - 1]], pad: [x, y] }; },
      buttons: [UNTIL_WALL, FORWARD],
      code: 'while (!wallAhead()) {\n  forward();\n}\nleft();\n___',
      hints: ['It is the same loop one more time.', 'while (!wallAhead()) { with forward(); inside.'],
      target: 5,
      win: 'Two distances you didn\'t know, and the code works for all of them.',
    },
    {
      id: 'while-check',
      kind: 'fill',
      title: 'Drive and look',
      task: 'There are parcels on the way to the rack. Let the cube check for one after every step.',
      layout: (random) => {
        const x = random.int(3, 5);
        return { start: [0, 1], racks: [[x, 1]], boxes: random.pick(Array.from({ length: x - 1 }, (_, i) => [i + 1, 1]), random.int(1, 2)) };
      },
      buttons: [IF_BOX, PICK_UP],
      code: 'while (!wallAhead()) {\n  forward();\n  ___\n}',
      hints: ['You did this with a for loop before. The inside is the same.', 'if (boxHere()) { with pickUp(); inside, under forward();'],
      target: 4,
      win: 'You didn\'t know how far it was or where the parcels were. The cube found out.',
    },
    {
      id: 'while-pad',
      kind: 'watch',
      title: 'Until you are home',
      task: 'Now the cube asks something else before every round: am I on the charging pad?',
      learn: { title: 'onPad', text: 'onPad() is yes when the cube stands on the charging pad. With ! in front, the loop goes on as long as it isn\'t there yet.', code: 'while (!onPad()) {\n  forward();\n}' },
      layout: (random) => ({ start: [0, 2], pad: [random.int(2, 5), 2] }),
      code: 'while (!onPad()) {\n  forward();\n}',
      win: 'As long as it isn\'t home, it drives.',
    },
    {
      id: 'while-home',
      kind: 'fill',
      title: 'Almost the whole way home',
      task: 'As long as the cube isn\'t home, it does one thing per round: it turns left if something is in the way, and otherwise … ?',
      layout: (random) => { const x = random.int(2, 5); return { start: [0, 3], racks: [[x, 3]], pad: [x - 1, 0] }; },
      buttons: [FORWARD, LEFT],
      code: 'while (!onPad()) {\n  if (wallAhead()) {\n    left();\n  } else {\n    ___\n  }\n}',
      hints: ['If nothing is in the way, the cube can go on.', 'forward(); between else { and }.'],
      target: 4,
      win: 'Read the code once more from the top. In the next level you write all of it.',
    },
    {
      id: 'find-pad',
      kind: 'write',
      title: 'Find the way home',
      task: 'The same as last time, but now you write all of it. Drive until the cube is home, and turn left when something is in the way.',
      layout: (random) => { const x = random.int(2, 5); return { start: [0, 3], racks: [[x, 3]], pad: [x - 1, 0] }; },
      buttons: ['while (!onPad()) {', 'if (wallAhead()) {', '} else {', LEFT, FORWARD],
      needs: ['while'],
      hints: ['One loop with one question in it. Look at the level before this one if you need to.', 'while (!onPad()) { and inside it an if (wallAhead()) with left(); and an else with forward();'],
      target: 4,
      win: 'One loop, one choice and one sensor. That is how a robot vacuum works at heart.',
    },
    {
      id: 'fix-while',
      kind: 'repair',
      title: 'Round and round',
      task: 'This code never ends. The cube turns the wrong way, and never gets home. Change one word.',
      learn: { title: 'Loops that never end', text: 'A while loop goes on until the answer changes. If it never does, the game stops the code and tells you which line it was.' },
      layout: (random) => { const x = random.int(2, 5); return { start: [0, 3], racks: [[x, 3]], pad: [x - 1, 1] }; },
      code: 'while (!onPad()) {\n  if (wallAhead()) {\n    right();\n  } else {\n    forward();\n  }\n}',
      hints: ['Where is the charging pad, seen from the cube when it stops at the rack?', 'right should be left on line 3.'],
      target: 4,
      win: 'Endless loops happen to everyone. Now you know what to look for.',
    },
    {
      id: 'while-all',
      kind: 'write',
      title: 'Clean up on the way',
      task: 'Drive straight ahead to the charging pad, and pick up everything on the way.',
      layout: (random) => {
        const x = random.int(3, 5);
        return { start: [0, 1], pad: [x, 1], boxes: random.pick(Array.from({ length: x - 1 }, (_, i) => [i + 1, 1]), random.int(1, 2)) };
      },
      buttons: ['while (!onPad()) {', IF_BOX, FORWARD, PICK_UP],
      hints: ['As long as the cube isn\'t home: check for a parcel, and drive one cell.', 'while (!onPad()) { with if (boxHere()) { pickUp(); } and then forward(); inside.'],
      target: 4,
      win: 'You are ready for the exam.',
    },
    {
      id: 'exam-1',
      kind: 'exam',
      title: 'Exam: the night shift',
      task: 'The parcels and the rack move around. Pick up everything on the way to the charging pad. No buttons this time.',
      layout: (random) => {
        const x = random.int(3, 5);
        const route = [[x - 1, 2], [x - 1, 1]];
        for (let column = 1; column < x; column++) route.push([column, 3]);
        return { start: [0, 3], racks: [[x, 3]], boxes: random.pick(route, random.int(2, 3)), pad: [x - 1, 0] };
      },
      needs: ['while'],
      hints: ['Start from the last level. Where in the loop should the cube check for parcels?', 'First in the loop: if (boxHere()) { pickUp(); }. Then if (wallAhead()) left, otherwise forward.'],
      target: 6,
      win: 'You know commands, loops and choices now, and that is enough to solve a lot.',
    },
  ],
};
