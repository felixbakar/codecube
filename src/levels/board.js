const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const EMPTY = 'void setup() {\n  \n}\n\nvoid loop() {\n  \n}';
/** A program with some lines already in setup(). */
const withSetup = (...lines) => `void setup() {\n${lines.map((line) => `  ${line}`).join('\n')}\n}\n\nvoid loop() {\n  \n}`;

const ON = 255;
const OFF = 0;
const lamp = (pin, x, y, color = 'red') => ({ kind: 'led', pin, at: [x, y], color });
const CUBE = [0, 3, 0];

/** Button presses at random moments: [[from, to], …]. */
function presses(random, count) {
  let t = 300;
  return times(count, () => {
    const from = t + random.int(300, 700);
    t = from + random.int(400, 700);
    return [from, t];
  });
}
/** A sensor that stays at each value for a while, and glides to the next one: [[ms, value], …]. */
function plateaus(values, hold = 900, glide = 200) {
  return values.flatMap((value, i) => [[i * (hold + glide), value], [i * (hold + glide) + hold, value]]);
}
/** Values for a sensor that swings between bright and dark, starting with either. */
const swinging = (random, count, dark, bright) => { const first = random.int(0, 1); return times(count, (i) => random.int(...((i + first) % 2 ? dark : bright))); };

export default {
  id: 'circuit-board',
  title: 'The circuit board',
  about: 'Arduino code for an ESP32',
  theme: 'bench',
  picture: 'stage-8.webp',
  farmParts: 2,
  levels: [
    {
      id: 'lights-on',
      title: 'Lights on',
      task: 'Turn on the lamp on pin 5.',
      learn: { title: 'setup and loop', text: 'Programs for a board like the ESP32 have two functions. setup() runs once when the power comes on, and loop() runs again and again after that. First tell the board that the pin is an OUTPUT. Then HIGH turns it on.', code: 'void setup() {\n  pinMode(5, OUTPUT);\n  digitalWrite(5, HIGH);\n}' },
      layout: { start: CUBE, board: { duration: 1500, parts: [lamp(5, 3, 2)], goal: { pins: [5], steps: [[[ON], 1500]] } } },
      code: EMPTY,
      buttons: ['pinMode(5, OUTPUT);', 'digitalWrite(5, HIGH);'],
      hints: ['Both lines go inside setup(). loop() can stay empty.', 'pinMode(5, OUTPUT); and then digitalWrite(5, HIGH);'],
      target: 4,
      win: 'This exact code works on a real ESP32 with a lamp on pin 5.',
    },
    {
      id: 'blink',
      title: 'Blink',
      task: 'Make the lamp blink: on for 500 milliseconds and off for 500, again and again.',
      learn: { title: 'delay', text: 'delay(500) waits for 500 milliseconds, which is half a second. Since loop() starts over by itself, one blink is enough code.', code: 'digitalWrite(5, HIGH);\ndelay(500);' },
      layout: { start: CUBE, board: { duration: 4000, parts: [lamp(5, 3, 2)], goal: { pins: [5], steps: [[[ON], 500], [[OFF], 500]] } } },
      code: withSetup('pinMode(5, OUTPUT);'),
      buttons: ['digitalWrite(5, HIGH);', 'digitalWrite(5, LOW);', 'delay(500);'],
      hints: ['On, wait, off, wait. All four go inside loop().', 'If you forget the last delay, the lamp turns on again so fast that you never see it go off.'],
      target: 7,
      win: 'Blink is the first program almost everyone runs on a new board. Now you have too.',
    },
    {
      id: 'traffic',
      title: 'Traffic light',
      task: 'Green for 1000 ms, then yellow for 300 ms, then red for 1000 ms. Only one lamp at a time.',
      learn: { title: 'Name your pins', text: 'Numbers are easy to mix up. Give every pin a name with const int at the top, and the rest of the code explains itself.', code: 'const int GREEN_LAMP = 4;\npinMode(GREEN_LAMP, OUTPUT);' },
      layout: {
        start: CUBE,
        board: {
          duration: 5200, parts: [lamp(6, 2, 2, 'red'), lamp(5, 3, 2, 'yellow'), lamp(4, 4, 2, 'green')],
          goal: { pins: [4, 5, 6], steps: [[[ON, OFF, OFF], 1000], [[OFF, ON, OFF], 300], [[OFF, OFF, ON], 1000]] },
        },
      },
      code: 'const int GREEN_LAMP = 4;\nconst int YELLOW_LAMP = 5;\nconst int RED_LAMP = 6;\n\nvoid setup() {\n  pinMode(GREEN_LAMP, OUTPUT);\n  pinMode(YELLOW_LAMP, OUTPUT);\n  pinMode(RED_LAMP, OUTPUT);\n}\n\nvoid loop() {\n  \n}',
      buttons: ['digitalWrite(GREEN_LAMP, HIGH);', 'digitalWrite(GREEN_LAMP, LOW);', 'delay(1000);'],
      hints: ['Turn one lamp off right before you turn the next one on.', 'Green on, delay(1000), green off. Yellow on, delay(300), yellow off. Red on, delay(1000), red off.'],
      target: 17,
      win: 'Three pins working together. Machines that go through steps like this are called state machines.',
    },
    {
      id: 'button',
      title: 'The button',
      task: 'The lamp on pin 5 should be on as long as the button on pin 9 is pressed.',
      learn: { title: 'digitalRead', text: 'With INPUT_PULLUP the pin reads HIGH by itself. When the button is pressed it connects the pin to ground, and it reads LOW. So LOW means pressed. It is backwards, but almost all boards work this way.', code: 'if (digitalRead(9) == LOW) {\n  digitalWrite(5, HIGH);\n}' },
      layout: (random) => ({
        start: CUBE,
        board: {
          duration: 4500, parts: [{ kind: 'button', pin: 9, at: [1, 2], pressed: presses(random, 3) }, lamp(5, 4, 2, 'green')],
          goal: { pins: [5], follow: (read) => [read(9) === 0 ? ON : OFF] },
        },
      }),
      code: withSetup('pinMode(5, OUTPUT);', 'pinMode(9, INPUT_PULLUP);'),
      buttons: ['if (digitalRead(9) == LOW) {', '} else {', 'digitalWrite(5, HIGH);', 'digitalWrite(5, LOW);'],
      hints: ['The lamp also has to go off again when nobody presses.', 'if (digitalRead(9) == LOW) turn it on, else turn it off. No delay needed.'],
      target: 7,
      win: 'loop() checks the button many times every second, so it feels instant.',
    },
    {
      id: 'night-light',
      title: 'Night light',
      task: 'Turn the lamp on when it gets dark: when the light sensor on pin 0 reads less than 1000.',
      learn: { title: 'analogRead', text: 'A sensor doesn\'t just say on or off. analogRead() answers with a number from 0 to 4095. A bright room gives a high number here, and a dark room a low one.', code: 'int light = analogRead(0);' },
      layout: (random) => ({
        start: CUBE,
        board: {
          duration: 5000, parts: [{ kind: 'light', pin: 0, at: [1, 2], values: plateaus(swinging(random, 5, [100, 800], [1400, 3900])) }, lamp(5, 4, 2, 'yellow')],
          goal: { pins: [5], follow: (read) => [read(0) < 1000 ? ON : OFF] },
        },
      }),
      code: withSetup('pinMode(5, OUTPUT);'),
      buttons: ['int light = analogRead(0);', 'if (light < 1000) {', '} else {'],
      hints: ['Read the sensor in every round of loop(), and compare the value with 1000.', 'if (light < 1000) turn it on, else turn it off.'],
      target: 7,
      win: 'Street lights, garden lamps and phone screens all work like this.',
    },
    {
      id: 'dimmer',
      title: 'The dimmer',
      task: 'The knob on pin 1 gives 0 to 4095. Let the lamp shine from 0 to 255 to match.',
      learn: { title: 'analogWrite', text: 'analogWrite() sets how strong the lamp shines, from 0 to 255. The knob gives values up to 4095, which is 16 times more. So divide by 16.', code: 'analogWrite(5, 128);' },
      layout: (random) => ({
        start: CUBE,
        board: {
          duration: 5000, parts: [{ kind: 'knob', pin: 1, at: [1, 2], values: plateaus(times(5, () => random.int(300, 4000))) }, lamp(5, 4, 2, 'blue')],
          goal: { pins: [5], follow: (read) => [Math.trunc(read(1) / 16)] },
        },
      }),
      code: withSetup('pinMode(5, OUTPUT);'),
      buttons: ['int knob = analogRead(1);', 'analogWrite(5, 128);'],
      hints: ['One line reads the knob, and one line sets the lamp.', 'analogWrite(5, knob / 16);'],
      target: 5,
      win: 'Changing one scale into another is something you do all the time with sensors.',
    },
    {
      id: 'fade',
      title: 'Breathing light',
      task: 'Let the lamp get brighter step by step until it is at full strength, and then fade out again.',
      layout: { start: CUBE, board: { duration: 5000, parts: [lamp(5, 3, 2, 'blue')], goal: { pins: [5], fade: true } } },
      code: withSetup('pinMode(5, OUTPUT);'),
      buttons: ['for (int i = 0; i <= 255; i += 5) {', 'for (int i = 255; i >= 0; i -= 5) {', 'analogWrite(5, i);', 'delay(20);'],
      needs: ['for'],
      hints: ['One loop counts up and another one counts down. Wait a little in every step.', 'Up: for (int i = 0; i <= 255; i += 5). Down: for (int i = 255; i >= 0; i -= 5). Both with analogWrite(5, i); and delay(20);'],
      target: 9,
      win: 'The lamp breathes, like the one on a sleeping computer.',
    },
    {
      id: 'toggle',
      title: 'On and off again',
      task: 'Press the button once to turn the lamp on. Press it again to turn it off.',
      learn: { title: 'Notice the change', text: 'loop() sees the same press hundreds of times. Remember how the button was last time, and only react when it goes from HIGH to LOW. ! turns true into false and back.', code: 'int now = digitalRead(9);\nif (now == LOW && before == HIGH) {\n  on = !on;\n}\nbefore = now;' },
      layout: (random) => ({
        start: CUBE,
        board: {
          duration: 5500, parts: [{ kind: 'button', pin: 9, at: [1, 2], pressed: presses(random, 4) }, lamp(5, 4, 2, 'green')],
          goal: { pins: [5], follow(read, memory) { const now = read(9); if (now === 0 && memory.before !== 0) memory.on = !memory.on; memory.before = now; return [memory.on ? ON : OFF]; } },
        },
      }),
      code: `bool on = false;\nint before = HIGH;\n\n${withSetup('pinMode(5, OUTPUT);', 'pinMode(9, INPUT_PULLUP);')}`,
      buttons: ['int now = digitalRead(9);', 'if (now == LOW && before == HIGH) {', 'on = !on;', 'before = now;', 'digitalWrite(5, on);'],
      needs: ['logic'],
      hints: ['The variables above setup() keep their values between the rounds of loop().', 'Read now. If it just went down, on = !on. Write on to the lamp, and save before = now last.'],
      target: 11,
      win: 'You found the edge, the moment when something changes. Every light switch app needs this.',
    },
    {
      id: 'flicker',
      title: 'The flickering lamp',
      task: 'At dusk the sensor trembles around 1000, and the lamp flickers. Turn it on below 900 and off above 1300. In between, leave it as it is.',
      learn: { title: 'Two limits', text: 'With one limit, a shaky value turns the lamp on and off all the time. With two limits there is a gap where nothing happens, and the lamp stays calm. It is called hysteresis.', code: 'if (light < 900) {\n  digitalWrite(5, HIGH);\n}\nif (light > 1300) {\n  digitalWrite(5, LOW);\n}' },
      layout: (random) => {
        const shaky = (ms, from, to) => times(10, (i) => [ms + i * 90, random.int(from, to)]);
        const values = [[0, 2200], [600, 2000], ...shaky(900, 950, 1250), [1900, 600], [2400, 500], ...shaky(2700, 950, 1250), [3700, 1900], [4300, 2300], ...shaky(4600, 950, 1250)];
        return {
          start: CUBE,
          board: {
            duration: 5500, parts: [{ kind: 'light', pin: 0, at: [1, 2], values }, lamp(5, 4, 2, 'yellow')],
            goal: { pins: [5], follow(read, memory) { const light = read(0); if (light < 900) memory.on = true; if (light > 1300) memory.on = false; return [memory.on ? ON : OFF]; } },
          },
        };
      },
      code: 'void setup() {\n  pinMode(5, OUTPUT);\n}\n\nvoid loop() {\n  int light = analogRead(0);\n  if (light < 1000) {\n    digitalWrite(5, HIGH);\n  } else {\n    digitalWrite(5, LOW);\n  }\n}',
      buttons: ['if (light < 900) {', 'if (light > 1300) {'],
      hints: ['Two separate ifs, and no else.', 'if (light < 900) turn it on. if (light > 1300) turn it off.'],
      target: 8,
      win: 'Thermostats and fridges do the same, or they would switch on and off all night.',
    },
    {
      id: 'millis',
      title: 'Two at once',
      task: 'The red lamp blinks every 300 ms and the green one every 500 ms, at the same time.',
      learn: { title: 'millis', text: 'delay() stops everything, so it can\'t blink two lamps with different timing. millis() answers how long the board has been running. Divide by 300 and you know which blink it is. If that number is even, the lamp is on.', code: 'if (millis() / 300 % 2 == 0) {\n  digitalWrite(6, HIGH);\n}' },
      layout: {
        start: CUBE,
        board: {
          duration: 5000, parts: [lamp(6, 2, 2, 'red'), lamp(4, 4, 2, 'green')],
          goal: { pins: [6, 4], follow(read, memory) { const t = (memory.t = (memory.t ?? -20) + 20); return [Math.floor(t / 300) % 2 ? OFF : ON, Math.floor(t / 500) % 2 ? OFF : ON]; } },
        },
      },
      code: withSetup('pinMode(6, OUTPUT);', 'pinMode(4, OUTPUT);'),
      buttons: ['if (millis() / 300 % 2 == 0) {', '} else {', 'digitalWrite(6, HIGH);', 'digitalWrite(6, LOW);'],
      maxCalls: { delay: 0 },
      hints: ['Two separate if and else, one for each lamp. No delay.', 'Red: millis() / 300 % 2 == 0. Green: millis() / 500 % 2 == 0.'],
      target: 11,
      win: 'No waiting anywhere, and still perfect timing. This is how boards do many things at once.',
    },
    {
      id: 'fix-board',
      kind: 'repair',
      title: 'Repair: the warning lamp',
      task: 'The lamp should blink quickly, 200 ms on and 200 ms off, while the button on pin 9 is pressed. Otherwise it should be off. Find three mistakes.',
      layout: (random) => ({
        start: CUBE,
        board: {
          duration: 5000, parts: [{ kind: 'button', pin: 9, at: [1, 2], pressed: [[600, 600 + random.int(6, 9) * 200], [3000, 3000 + random.int(4, 8) * 200]] }, lamp(5, 4, 2, 'red')],
          goal: {
            pins: [5],
            follow(read, memory) {
              const t = (memory.t = (memory.t ?? -20) + 20);
              if (read(9) !== 0) { memory.from = null; return [OFF]; }
              memory.from ??= t;
              return [Math.floor((t - memory.from) / 200) % 2 ? OFF : ON];
            },
          },
        },
      }),
      code: 'void setup() {\n  pinMode(5, OUTPUT);\n  pinMode(9, INPUT);\n}\n\nvoid loop() {\n  if (digitalRead(9) == HIGH) {\n    digitalWrite(5, HIGH);\n    delay(200);\n    digitalWrite(5, LOW);\n  }\n}',
      hints: ['How should a button pin be set up? What does a pressed button read? And what happens right after the lamp goes off?', 'Line 3: INPUT_PULLUP. Line 7: LOW. After line 10: delay(200);'],
      target: 9,
      win: 'Three classic mistakes. Everyone who builds with electronics makes them at least once.',
    },
    {
      id: 'exam-8',
      kind: 'exam',
      title: 'Exam: the smart plant pot',
      task: 'The plant lamp on pin 5 should be on when the light on pin 0 is below 1200. The pump on pin 6 should run when the soil on pin 1 is below 1500.',
      layout: (random) => ({
        start: CUBE,
        board: {
          duration: 5500,
          parts: [
            { kind: 'light', pin: 0, at: [1, 1], values: plateaus(swinging(random, 5, [100, 1000], [1600, 3900])) },
            { kind: 'soil', pin: 1, at: [1, 3], values: plateaus(swinging(random, 4, [300, 1300], [1900, 3500]), 1200) },
            lamp(5, 4, 1, 'yellow'), { kind: 'pump', pin: 6, at: [4, 3] },
          ],
          goal: { pins: [5, 6], follow: (read) => [read(0) < 1200 ? ON : OFF, read(1) < 1500 ? ON : OFF] },
        },
      }),
      hints: ['Start with setup() and loop(). Both outputs need pinMode in setup().', 'In loop(): one if and else for the lamp, and another one for the pump. digitalWrite(5, analogRead(0) < 1200); also works.'],
      target: 12,
      win: 'You have written the program for a real smart plant pot. The same code runs on an ESP32 on your desk.',
    },
  ],
};
