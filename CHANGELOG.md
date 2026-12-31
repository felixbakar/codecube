# Changelog

All notable changes to CodeCube. Newest first.

## 0.7.0 (2026-12-31)

### Added
- A new start, from zero. The first two chapters are now six, with 66 new levels and much smaller steps: From zero, Again and again, Look first, Keep going, Boxes for numbers, and Your own commands.
- Every new idea begins with code that is already finished, so all you do is press Run and watch. Then you change one thing, fill in what is missing, and only after that write it yourself.
- Each level says what kind it is, from "Just watch" to "Exam". The line where your code goes is marked.
- One path through the whole game. The big button always takes you to the next step, and the parts of the farm come after the chapters that teach what they need.

### Changed
- Levels have new numbers, since there are more of them. Stars and code are kept. What was level 12 is now level 56.
- A few of the first levels are easier than before, and explain one thing at a time.

### Fixed
- Chapters on the start page stayed open after they were done.
- Without 3D, the sails on the windmill were drawn in the wrong place.

## 0.6.0 (2026-12-31)

### Added
- Build your farm: a course with 20 parts, on a grid like the other levels. Your code tells the cube what to build, and everything stays when you go on to the next part: the house, a fence, a road, a greenhouse, a barn, a windmill, a pasture with animals, and a rocket.
- The next piece is shown as a see-through drawing right where it goes. Tags above each cell show how much work is left, and what kind.
- New commands for the farm: `workAhead()`, `jobAhead()`, `plant()`, `letOut()` and `launch()`. `build()`, `dig()` and `heightAhead()` work there too.
- Without 3D, the farm is drawn from above from the same models.

### Changed
- The farm on the start page is now the one you build on the course. Before, it grew by itself with every solved level.
- Stars from all other levels grow flowers in the meadow.
- The start page has one button for the next part of the farm, and one for the next level.

## 0.5.1 (2026-12-31)

### Fixed
- The code in the editor could be invisible. The colors now lie on top of the text, and the plain text is only hidden when the colors are in place.
- A browser can no longer mix files from two versions. Every file has the version in its address, and the styles are part of the page.

## 0.5.0 (2026-12-31)

### Added
- Help on every level, with a button next to the code and one in every error message. Open as much as you need: hints, the commands and patterns that fit the level, or the whole answer.
- The answer is explained line by line in plain words. The cube can play it in the picture while the running line is marked, and it can be put in the editor with one tap.
- Explain the code I have: the same explanation for your own code, on any level.
- Colors in the code: keywords, commands, numbers and constants each have their own.

### Changed
- When a program never ends, the message says which condition is the reason and what the cube was doing, for example "The cube goes round and round in the same 4 cells."
- Level 12 has buttons for all the commands it needs.

## 0.4.0 (2026-12-31)

### Added
- A new chapter with 12 levels: The circuit board. You write the same Arduino code as for a real ESP32, with `setup()` and `loop()`, and see it run on a workbench in real time. Blinking lamps, a traffic light, buttons, light sensors, a dimmer and a smart plant pot.
- 7 new commands with the same names as on a real board: `pinMode()`, `digitalWrite()`, `digitalRead()`, `analogWrite()`, `analogRead()`, `delay()` and `millis()`.
- When something is wrong, the game tells you what the board did and when, for example "After 2.3 seconds, the lamp on pin 5 should be on, but it was off."
- 12 new parts for the farm: a fire pit, lights along the fence, a weather station, and a rocket that is built piece by piece.
- The workbench as a place on the free floor.

### Changed
- The help page shows what each value of a command means.
- The flat view shows the parcels that wait on the belt.

## 0.3.0 (2026-12-31)

### Added
- Two new chapters with 22 levels, each in a place of its own:
  - The vault: lasers that go on and off, doors with codes, screens and pressure plates. Teaches waiting, `bool`, `break`, and splitting numbers with `/` and `%`.
  - The sorting line: conveyor belts, bins, and parcels that arrive one at a time. Teaches `switch`, counting with a list, and sorting. You write a real bubble sort, and the cube carries it out.
- 7 new commands: `wait()`, `laserAhead()`, `readScreen()`, `enterCode()`, `weigh()`, `weighAhead()` and `swap()`. `colorAhead()` reads parcels and bins too.
- `switch`, `case` and `default` in C++, with explanations for the usual mistakes.
- 22 new parts for the farm, on the other side of a new road: a pasture with animals, a garage, a tractor and a hot-air balloon. The camera steps back when the farm gets there.
- The free floor has two new places, and lasers, belts and bins.
- More symbols above the code: `[]`, `:`, `&&` and `||`. Swipe the row to see them.

### Changed
- Parcels are drawn bigger or smaller depending on their weight.

### Fixed
- What is under the floor no longer shows up in its reflection.

## 0.2.1 (2026-12-31)

### Fixed
- Updating right after a new version was published could save a mix of old and new files, which broke the start page. Every file is now checked before the update is offered, and an update is saved whole or not at all.
- Level names are no longer split in the middle of a word.

### Changed
- The chapters on the start page open and close. The one you are playing is open, the others show a picture and how many stars you have.

## 0.2.0 (2026-12-31)

### Added
- Your own farm on the start page. Every solved level builds the next of 54 parts, from the first pegs in the ground to a house, a barn, a windmill and a greenhouse. Every extra star grows a flower. Drag to look around.
- Three new chapters with 29 levels, each in a place of its own:
  - Groundwork: dig foundations and build walls from a blueprint. Teaches loops inside loops and lists.
  - Air mail: fly between the roofs of a town and deliver parcels by color. Teaches comparing, `&&`, `||` and finding the largest value.
  - The greenhouse: read how dry the soil is and water just enough. Teaches `else if`, calculating, and averages.
- 15 new commands for the cube, such as `build()`, `dig()`, `up()`, `drop()`, `scan()` and `water()`. The help page groups them by kind.
- Lists, `const` and the colors `BROWN`, `RED`, `GREEN` and `BLUE` in C++.
- The free floor can be set in any of the four places, with blocks, holes, plants and colored parcels.
- A picture for every chapter.

### Changed
- The map shows a different kind of shelf for each place.
- Save format 2. Older progress and backups still work.

## 0.1.2 (2026-12-31)

### Added
- A flat view from above for browsers without WebGL, so the game can always be played.

## 0.1.1 (2026-12-31)

### Changed
- New picture on the start page, with the whole cube in view.
- Publishing no longer stops halfway when two changes are pushed close together.

## 0.1.0 (2026-12-31)

First version on GitHub Pages.

### Added
- 25 levels in two chapters: commands, loops and choices, then variables and functions. They include four repair levels, where you fix broken code, and two exams.
- A C++ interpreter that checks the whole program before the cube moves, and explains mistakes with the line number.
- Three stars per level: solved, short code, and typed by hand.
- Step mode, pause and three speeds. The running line and all variables are shown while the code runs.
- Levels that change every time. Solutions are also tried on 30 hidden layouts.
- Free floor: build your own layout and drive in it.
- 3D warehouse with sun, shadows and a polished floor, drawn with WebGL. Graphics quality adapts to the phone.
- Progress, code and settings saved on the device, with backup and restore.
- Works offline and can be installed on the home screen.
- Tests for every level, run before each publish.
