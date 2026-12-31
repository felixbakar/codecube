/**
 * Your farm: one long course where everything the cube builds stays. Each level
 * starts with all that was built in the ones before it.
 *
 * `jobs` says what there is to do in each cell. The steps are done in order, one
 * for each command:
 *   { at: [x, y], flat, ready, steps: [build('a wall'), dig('a pond'), …] }
 *     flat   the cube can drive over it afterwards
 *     ready  how many of the steps are done before the program starts
 * Pieces are named after the ones in src/farm/parts.js, and `area` is one of
 * src/farm/areas.js. `vary` changes the jobs a little for every run.
 */
const step = (kind) => (...pieces) => ({ kind, height: 0, pieces });
const build = step('BUILD');
const dig = step('DIG');
const plant = step('PLANT');
const letOut = step('ANIMAL');
/** A step the cube has to fly up to. */
const high = (height, job) => ({ ...job, height });

const HOUSE = [[1, 0], [2, 0]];
const PORCH = [[1, 1], [2, 1], [3, 1]];
const WORK = 'while (workAhead()) {';
const CLIMB = 'while (heightAhead() > height()) {';
const for_ = (n) => `for (int i = 0; i < ${n}; i++) {`;

const plan = [
  {
    id: 'farm-pegs',
    title: 'The first pegs',
    task: 'This meadow is yours. Drive up to the blue mark and build the first thing on your farm.',
    learn: { title: 'build', text: 'build() puts up what the drawing shows in the cell in front of the cube. A blue mark means there is work to do in that cell.', code: 'forward();\nbuild();' },
    area: 'yard', start: [1, 3, 3],
    jobs: [{ at: [1, 0], steps: [build('the first pegs in the ground')] }],
    buttons: ['forward();', 'build();'],
    hints: ['The cube has to stand right in front of the blue mark. Count the cells.', 'forward(); two times, and then build();'],
    target: 3,
    win: 'This is where your house will stand.',
  },
  {
    id: 'farm-floor',
    title: 'The floor',
    task: 'The house needs a foundation and a floor. There are two marks next to each other.',
    area: 'yard', start: [1, 1, 3],
    jobs: [{ at: [1, 0], steps: [build('the foundation')] }, { at: [2, 0], steps: [build('a wooden floor')] }],
    buttons: ['build();', 'forward();', 'left();', 'right();'],
    hints: ['The cube faces the first mark already. To get to the next one it has to turn, drive and turn back.', 'build, right, forward, left, build.'],
    target: 5,
    win: 'Turn, drive, turn back. You will use those three moves a lot.',
  },
  {
    id: 'farm-walls',
    title: 'Four walls',
    task: 'The mark has four pieces of work: one for each wall. build(); may only appear once in the code.',
    learn: { title: 'More than one piece', text: 'The mark stays until all the work in a cell is done, and the dots show how much is left. So build() can be used many times in the same place.', code: 'for (int i = 0; i < 4; i++) {\n  build();\n}' },
    area: 'yard', start: [2, 3, 3],
    jobs: [{ at: [2, 0], steps: [build('the back wall'), build('the left wall'), build('the right wall'), build('the front wall')] }],
    buttons: [for_(4), 'forward();', 'build();'],
    maxCalls: { build: 1 },
    hints: ['Drive up first. Then use a loop for the four walls.', 'forward(); two times. Then a for loop with i < 4 and build(); inside.'],
    target: 4,
    win: 'Four walls, one build(). Loops are made for this.',
  },
  {
    id: 'farm-roof',
    title: 'The roof',
    task: 'The roof is two blocks up, so the cube has to fly. First the beams, then two halves of the roof.',
    learn: { title: 'up', text: 'up() flies one block higher. The cube has to be at least as high as the piece it is building.', code: 'up();\nup();\nbuild();' },
    area: 'yard', start: [1, 1, 3],
    jobs: [{ at: [1, 0], steps: [high(2, build('the roof beams'))] }, { at: [2, 0], steps: [high(2, build('the back half of the roof')), high(2, build('the front half of the roof'))] }],
    buttons: [for_(2), 'up();', 'build();', 'forward();', 'left();', 'right();'],
    hints: ['Fly up two blocks before you build. The cube stays in the air when it moves.', 'up twice, build, then right, forward, left, and build twice.'],
    target: 8,
    win: 'Now it looks like a house!',
  },
  {
    id: 'farm-windows',
    title: 'Doors and windows',
    task: 'Three marks in a row: a door, windows with a chimney, and firewood for the winter. build(); may only appear once.',
    area: 'yard', start: [1, 1, 3],
    jobs: [{ at: [1, 0], steps: [build('a front door')] }, { at: [2, 0], steps: [build('windows', 'a chimney')] }, { at: [3, 0], steps: [build('a stack of firewood')] }],
    buttons: [for_(3), 'build();', 'forward();', 'left();', 'right();'],
    maxCalls: { build: 1 },
    hints: ['Find what repeats: build something, and move to the next mark.', 'A for loop with three rounds: build, right, forward, left.'],
    target: 5,
    win: 'Smoke from the chimney. Someone is home!',
  },
  {
    id: 'farm-porch',
    title: 'What is left to do?',
    task: 'The neighbor has already helped with some of the work in front of the house. Nobody knows which, so check every cell.',
    learn: { title: 'workAhead', text: 'workAhead() answers true when there is something left to do in the cell in front of the cube. Building where nothing is missing is a mistake, so ask first.', code: 'if (workAhead()) {\n  build();\n}' },
    area: 'yard', start: [0, 2, 0], blocked: HOUSE,
    jobs: [{ at: [1, 1], steps: [build('steps to the door')] }, { at: [2, 1], steps: [build('flower beds')] }, { at: [3, 1], steps: [build('a flag')] }],
    vary: (random, jobs) => { for (const job of random.pick(jobs, random.int(1, 2))) job.ready = 1; },
    buttons: [for_(3), 'if (workAhead()) {', 'build();', 'forward();', 'left();', 'right();'],
    needs: ['if'],
    hints: ['In every round: drive one cell, look left, check, and look ahead again.', 'Three rounds: forward, left, if (workAhead()) build, right.'],
    target: 6,
    win: 'The cube only did what was missing. No matter what the neighbor had done.',
  },
  {
    id: 'farm-path',
    title: 'The stone path',
    task: 'Lay the path from the door to the gate. Some stones are already there, but not the same number every time.',
    learn: { title: 'Until the work is done', text: 'When you don\'t know how many times it takes, let the cube go on as long as there is work left.', code: 'while (workAhead()) {\n  build();\n}' },
    area: 'yard', start: [0, 2, 0], blocked: [...HOUSE, ...PORCH],
    jobs: [
      { at: [1, 2], flat: true, steps: [1, 2, 3, 4].map((n) => build(`path stone ${n}`)) },
      { at: [1, 3], flat: true, steps: [5, 6, 7].map((n) => build(`path stone ${n}`)) },
    ],
    vary: (random, jobs) => { jobs[0].ready = random.int(0, 2); jobs[1].ready = random.int(0, 2); },
    buttons: [WORK, 'build();', 'forward();', 'left();', 'right();'],
    needs: ['while'],
    hints: ['There are two marks to the right of the cube. Finish the first one, and then go down to the next.', 'while (workAhead()) build. Then right, forward, left, and the same while again.'],
    target: 7,
    win: 'A path all the way to the gate. There is no gate yet, though.',
  },
  {
    id: 'farm-fence',
    title: 'The fence',
    task: 'Six pieces of fence along the front, one from each cell. The last mark has more work: the other three sides.',
    learn: { title: 'One less than you think', text: 'Between six cells there are only five steps. If you put the last move inside the loop too, the cube crashes at the end. Programmers call this a fencepost error, and here is a real fence.' },
    area: 'front', start: [0, 0, 1],
    jobs: [
      { at: [0, 1], steps: [build('front fence 1')] }, { at: [1, 1], steps: [build('front fence 2')] },
      { at: [2, 1], steps: [build('front fence 3', 'a lamp by the gate')] }, { at: [3, 1], steps: [build('front fence 4', 'a mailbox')] },
      { at: [4, 1], steps: [build('front fence 5', 'a parcel locker')] },
      { at: [5, 1], steps: [build('front fence 6'), build('the left fence'), build('the back fence'), build('the right fence')] },
    ],
    buttons: [for_(5), WORK, 'build();', 'forward();', 'left();', 'right();'],
    maxCalls: { build: 2 },
    hints: ['Five rounds of: build, and move one cell along the fence. The cube faces down, so its left is to the right in the picture.', 'for with i < 5: build, left, forward, right. After the loop: while (workAhead()) build.'],
    target: 7,
    win: 'A fence all the way around, and no fencepost error.',
  },
  {
    id: 'farm-road',
    title: 'The road',
    task: 'Build a road past the farm. The cube needs the road under its wheels, so it has to build and drive. Parts of it are already there.',
    learn: { title: 'Build or drive', text: 'In every round the cube does one thing. If there is work ahead it builds, otherwise it drives. The road is flat, so the cube can drive on it as soon as it is there.', code: 'if (workAhead()) {\n  build();\n} else {\n  forward();\n}' },
    area: 'pasture', start: [0, 0, 0], given: ['road 0'],
    jobs: [1, 2, 3, 4, 5].map((n) => ({ at: [n, 0], flat: true, steps: [build(`road ${n}`)] })),
    vary: (random, jobs) => { for (const job of random.pick(jobs, random.int(1, 3))) job.ready = 1; },
    buttons: ['while (!wallAhead()) {', 'if (workAhead()) {', '} else {', 'build();', 'forward();'],
    needs: ['while', 'else'],
    hints: ['The road ends where the cube can\'t get any further. Which loop goes on until something is in the way?', 'while (!wallAhead()) with an if inside: if (workAhead()) build, else forward.'],
    target: 4,
    win: 'It paved its own way. The same four lines would build a road of any length.',
  },
  {
    id: 'farm-greenhouse',
    title: 'One command, three jobs',
    task: 'The greenhouse is above the cube, a pond is below it, and to the right is a place for a bench. build(); may only appear once.',
    learn: { title: 'Your own command', text: 'When you need the same lines in several places, give them a name. Then one word is enough every time.', code: 'void finish() {\n  while (workAhead()) {\n    build();\n  }\n}' },
    area: 'yard', start: [0, 2, 3], blocked: [...HOUSE, ...PORCH, [0, 0], [1, 3], [2, 3], [3, 3]],
    jobs: [
      { at: [0, 1], steps: [build('a brick base for the greenhouse'), build('the frame of the greenhouse'), build('glass in the greenhouse'), build('plants in the greenhouse')] },
      { at: [0, 3], steps: [build('a pond'), build('two ducks')] },
      { at: [3, 2], steps: [build('a bench', 'an apple tree'), build('a farm cat')] },
    ],
    vary: (random, jobs) => { jobs[0].ready = random.int(0, 2); jobs[1].ready = random.int(0, 1); },
    buttons: ['void finish() {', WORK, 'build();', 'finish();', 'forward();', 'left();', 'right();'],
    needs: ['function'],
    maxCalls: { build: 1 },
    hints: ['Write finish() first, with the while loop inside. Then call it in three places.', 'finish, right twice, finish, left, forward twice, finish.'],
    target: 11,
    win: 'You taught the cube a new word, and it knew what to do in three different places.',
  },
  {
    id: 'farm-well',
    title: 'The well',
    task: 'Build the well, and report how many pieces you put there. Some of the stones are already in place.',
    learn: { title: 'Count while you work', text: 'Make a variable before the loop, and add one to it every time the cube builds something.', code: 'int count = 0;\ncount++;' },
    area: 'yard', start: [2, 2, 2], blocked: [...HOUSE, ...PORCH, [0, 1], [0, 3], [1, 3], [2, 3], [3, 3], [3, 2]],
    jobs: [{ at: [0, 2], steps: [...[1, 2, 3, 4].map((n) => build(`well stones ${n}`)), build('posts for the well'), build('a roof on the well')] }],
    vary: (random, jobs) => { jobs[0].ready = random.int(0, 4); return { report: 6 - jobs[0].ready }; },
    buttons: ['int count = 0;', WORK, 'build();', 'count++;', 'report(count);', 'forward();'],
    needs: ['variable'],
    hints: ['Drive up to the mark. Then build and count at the same time.', 'forward, int count = 0;, while (workAhead()) with build and count++, and report(count); at the end.'],
    target: 6,
    win: 'Fresh water. And you know exactly how much work it was.',
  },
  {
    id: 'farm-lights',
    title: 'Every other post',
    task: 'Hang lights on every other piece of the fence, from the road side. The sensor is broken, so workAhead() can\'t be used.',
    learn: { title: 'Even numbers', text: 'i % 2 is what is left when you divide i by two. For 0, 2 and 4 it is 0, and for 1 and 3 it is 1.', code: 'if (i % 2 == 0) {\n  build();\n}' },
    area: 'front', start: [0, 2, 3], blocked: [[1, 1], [3, 1], [5, 1]],
    jobs: [{ at: [0, 1], steps: [build('fence lights 1')] }, { at: [2, 1], steps: [build('fence lights 2')] }, { at: [4, 1], steps: [build('fence lights 3', 'a fire pit', 'logs to sit on')] }],
    buttons: [for_(5), 'if (i % 2 == 0) {', 'build();', 'forward();', 'left();', 'right();'],
    maxCalls: { workAhead: 0 },
    hints: ['Let i decide. It is 0 at the first piece, 1 at the second, and so on.', 'Five rounds: if (i % 2 == 0) build. Then right, forward, left.'],
    target: 6,
    win: 'Lights along the fence and a fire to sit by. It is getting cozy.',
  },
  {
    id: 'farm-barn',
    title: 'The big barn',
    task: 'Three marks with three pieces each: the silo and two halves of the barn. build(); may only appear once.',
    learn: { title: 'A loop inside a loop', text: 'The outer loop goes from mark to mark. The inner one does all the work at each mark, before the cube moves on.', code: 'for (int i = 0; i < 3; i++) {\n  for (int j = 0; j < 3; j++) {\n    build();\n  }\n}' },
    area: 'barn', start: [4, 2, 3], blocked: [[0, 1], [0, 2], [0, 3], [1, 3]],
    jobs: [
      { at: [4, 1], steps: [build('the first ring of the silo'), build('the second ring of the silo'), build('a dome on the silo')] },
      { at: [3, 1], steps: [build('a foundation for the barn'), build('the frame of the barn'), build('red barn walls')] },
      { at: [2, 1], steps: [build('the barn roof'), build('barn doors'), build('a beacon on the silo')] },
    ],
    buttons: [for_(3), 'for (int j = 0; j < 3; j++) {', 'build();', 'forward();', 'left();', 'right();'],
    maxCalls: { build: 1 },
    needs: ['nested'],
    hints: ['Work from the right to the left. The move to the next mark goes after the inner loop, but inside the outer one.', 'Outer loop, three rounds: the inner loop with build, then left, forward, right.'],
    target: 6,
    win: 'Nine pieces with six lines. The barn is up!',
  },
  {
    id: 'farm-corn',
    title: 'Corn in the field',
    task: 'Dig each part of the field, and then plant it. The list says how many rows of corn each part gets, starting from the right.',
    learn: { title: 'dig and plant', text: 'Some work needs other commands. dig() is for the ground, and plant() for everything that grows. A brown mark means dig, and a green one means plant.', code: 'dig();\nplant();' },
    area: 'barn', start: [4, 2, 1], blocked: [[0, 1], [0, 2], [0, 3], [1, 3], [2, 1], [3, 1], [4, 1]],
    jobs: [[4, 3, 4], [3, 2, 6], [2, 1, 5]].map(([x, part, rows]) => ({
      at: [x, 3],
      steps: [dig(`plowed field ${part}`), ...Array.from({ length: rows }, (_, i) => (part === 1 && i === rows - 1 ? plant(`corn ${part}-${i + 1}`, 'a scarecrow', 'a bird house') : plant(`corn ${part}-${i + 1}`)))],
    })),
    code: 'int rows[3] = {4, 6, 5};\n',
    buttons: [for_(3), 'for (int j = 0; j < rows[i]; j++) {', 'dig();', 'plant();', 'forward();', 'left();', 'right();'],
    needs: ['list'],
    hints: ['One dig for every part, and then as many plant as the list says. rows[i] is the number for this part.', 'Outer loop, three rounds: dig, inner loop with j < rows[i] and plant, then right, forward, left.'],
    target: 8,
    win: 'Fifteen rows of corn, and a scarecrow to look after them.',
  },
  {
    id: 'farm-windmill',
    title: 'The windmill',
    task: 'The windmill gets higher and higher. When it is done, turn right and put solar panels and a weather vane on the barn.',
    learn: { title: 'How high is it?', text: 'heightAhead() answers how high up the next piece sits, and height() how high the cube is. Climb until the cube is high enough.', code: 'while (heightAhead() > height()) {\n  up();\n}' },
    area: 'barn', start: [1, 2, 3], blocked: [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [3, 1], [4, 1], [2, 0]],
    jobs: [
      { at: [1, 0], steps: [build('a base for the windmill'), build('the windmill tower'), high(3, build('a cap on the windmill')), high(4, build('sails on the windmill', 'an orchard', 'beehives'))] },
      { at: [2, 1], steps: [high(2, build('solar panels on the barn')), high(3, build('a weather vane', 'a landing pad for the cube'))] },
    ],
    buttons: [WORK, CLIMB, 'up();', 'build();', 'forward();', 'right();'],
    hints: ['Two loops inside each other: as long as there is work, climb if needed and build.', 'forward. while (workAhead()) { while (heightAhead() > height()) up; build; }. Then right, and while (workAhead()) build.'],
    target: 8,
    win: 'The sails are turning. The farm makes its own power now.',
  },
  {
    id: 'farm-pasture',
    title: 'The pasture',
    task: 'Five marks along the road, with 3, 1, 2, 4 and 1 pieces of work. Build a home for the animals.',
    learn: { title: 'Tell it how many', text: 'A command of your own can take a number. Inside it, the number has a name, and it can be different every time.', code: 'void put(int count) {\n  for (int i = 0; i < count; i++) {\n    build();\n  }\n}\nput(3);' },
    area: 'pasture', start: [0, 0, 1],
    jobs: [
      { at: [0, 1], steps: [build('pasture fence 1'), build('the left side of the pasture'), build('a shelter for the animals')] },
      { at: [1, 1], steps: [build('pasture fence 2')] },
      { at: [2, 1], steps: [build('pasture fence 3'), build('the far side of the pasture')] },
      { at: [3, 1], steps: [build('pasture fence 4'), build('the right side of the pasture'), build('hay bales'), build('a water trough')] },
      { at: [4, 1], steps: [build('a signpost')] },
    ],
    buttons: ['void put(int count) {', 'for (int i = 0; i < count; i++) {', 'build();', 'put(3);', 'forward();', 'left();', 'right();'],
    maxCalls: { build: 1, workAhead: 0 },
    needs: ['parameter'],
    hints: ['Let the command build, and also move on to the next mark.', 'void put(int count): the loop with build, then left, forward, right. Then put(3); put(1); put(2); put(4); put(1);'],
    target: 11,
    win: 'Fence, shelter, hay and water. All that is missing is someone to live here.',
  },
  {
    id: 'farm-animals',
    title: 'The animals move in',
    task: 'Four marks with different kinds of work, in a new order every time. Build, plant, or let an animal out.',
    learn: { title: 'jobAhead', text: 'jobAhead() answers which kind of work comes next: BUILD, DIG, PLANT or ANIMAL. letOut() opens the door for an animal. Let a switch pick the right command.', code: 'switch (jobAhead()) {\n  case PLANT:\n    plant();\n    break;\n  case ANIMAL:\n    letOut();\n    break;\n}' },
    area: 'pasture', start: [0, 0, 1], blocked: [[4, 1]],
    jobs: [
      { at: [0, 1], steps: [plant('clover 1'), letOut('a cow')] },
      { at: [1, 1], steps: [build('a feeder'), letOut('the first sheep')] },
      { at: [2, 1], steps: [plant('clover 2'), letOut('two more sheep')] },
      { at: [3, 1], steps: [plant('clover 3'), letOut('a sheepdog')] },
    ],
    vary: (random, jobs) => { for (const job of jobs) if (random.next() < 0.5) job.steps.reverse(); },
    buttons: [for_(4), WORK, 'switch (jobAhead()) {', 'case BUILD:', 'case PLANT:', 'case ANIMAL:', 'letOut();', 'plant();', 'build();', 'break;'],
    hints: ['At every mark: as long as there is work, look at what kind it is.', 'Four rounds: while (workAhead()) with the switch inside, and then left, forward, right.'],
    target: 12,
    win: 'Moo. The farm is alive.',
  },
  {
    id: 'farm-garage',
    title: 'The garage',
    task: 'Five cells with a trailer, a tractor and a garage. One of them has no work at all, and some pieces are high up. build(); may only appear once.',
    area: 'garage', start: [0, 2, 3],
    jobs: [
      { at: [0, 1], steps: [build('a trailer'), build('pumpkins on the trailer', 'lamps along the road')] },
      { at: [1, 1], steps: [build('a tractor, still without wheels'), build('wheels on the tractor')] },
      { at: [3, 1], steps: [build('a floor for the garage'), build('garage walls'), high(2, build('a roof on the garage'))] },
      { at: [4, 1], steps: [build('a workbench'), high(3, build('a weather station')), high(3, build('a dish that listens to space'))] },
    ],
    blocked: [[2, 1]],
    buttons: [for_(5), WORK, CLIMB, 'up();', 'build();', 'forward();', 'left();', 'right();'],
    maxCalls: { build: 1 },
    hints: ['A while loop does nothing if there is no work, so the empty cell takes care of itself.', 'Five rounds: while (workAhead()) { climb with while, build }, then right, forward, left.'],
    target: 8,
    win: 'Three loops inside each other, and the cube never got lost.',
  },
  {
    id: 'farm-rocket',
    title: 'Something big',
    task: 'Dig a hole, and build what the drawing shows on top of it. Someone has started digging, and the pieces get higher and higher.',
    area: 'rocket', start: [2, 3, 3], blocked: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [1, 2], [1, 3], [3, 2]],
    jobs: [{ at: [2, 1], steps: [
      dig('a hole for the launch pad'), dig('a deeper hole'), dig('an even deeper hole'),
      build('a launch pad'), build('a launch tower'), build('the first stage of a rocket'), build('fins on the rocket'),
      high(2, build('the second stage')), high(3, build('a cabin at the top, ready for launch')),
    ] }],
    vary: (random, jobs) => { jobs[0].ready = random.int(0, 2); },
    needs: ['while'],
    hints: ['Use jobAhead() to choose between dig and build, and climb before you build.', 'forward. while (workAhead()): if (jobAhead() == DIG) dig, else climb with while (heightAhead() > height()) and build.'],
    target: 7,
    win: 'That is a rocket. Behind your barn. Built by your own code.',
  },
  {
    id: 'farm-launch',
    title: 'Countdown',
    task: 'Report the countdown from 5 to 1. Then launch the rocket.',
    learn: { title: 'Counting down', text: 'A for loop can count backwards. Start high, go on as long as i is more than 0, and use i-- to take one away.', code: 'for (int i = 5; i > 0; i--) {\n  report(i);\n}' },
    area: 'rocket', start: [2, 3, 3], blocked: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [1, 2], [1, 3], [3, 2], [2, 1]],
    jobs: [], launch: true, given: ['a basket with sandbags', 'a hot-air balloon'],
    buttons: ['for (int i = 5; i > 0; i--) {', 'report(i);', 'launch();'],
    needs: ['for'],
    hints: ['The loop reports 5, 4, 3, 2 and 1. The launch comes after it.', 'for (int i = 5; i > 0; i--) with report(i); inside, and then launch();'],
    target: 3,
    win: 'Lift-off! You built a whole farm and a rocket, one line of code at a time. It will be back on its pad when you get home, and someone came in a balloon to watch.',
  },
];

const piecesOf = ({ given = [], jobs }) => [...given, ...jobs.flatMap((job) => job.steps.flatMap((s) => s.pieces))];

/** Turns the plan into levels, where each one starts with everything built before it. */
const levels = plan.map(({ area, start, jobs, given = [], blocked = [], vary, launch = false, ...level }, i) => {
  const standing = [...plan.slice(0, i).flatMap(piecesOf), ...given];
  const layout = (random) => {
    const own = jobs.map((job) => ({ ready: 0, flat: false, ...job, steps: [...job.steps] }));
    const extra = vary?.(random, own) ?? {};
    return { start, farm: { area, standing, blocked, jobs: own, launch }, ...extra };
  };
  // A level that never changes gets a fixed layout, so it isn't tested on many worlds.
  return { ...level, builds: piecesOf({ given, jobs }), layout: vary ? layout : layout() };
});

export default {
  id: 'farm',
  title: 'Build your farm',
  about: 'One long course. What you build stays',
  theme: 'farm',
  picture: 'stage-farm.webp',
  levels,
};
