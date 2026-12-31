# Changelog

All notable changes to CodeCube. Newest first.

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
