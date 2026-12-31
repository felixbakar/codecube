# CodeCube

A game that teaches C++, starting from zero. You write code, and the cube drives, digs, builds, flies, waters plants, opens vaults, sorts parcels and programs an ESP32 in 3D.
On the farm course, everything your code builds stays, from the first pegs in the ground to a rocket behind the barn.

**Play: https://felixbakar.github.io/codecube/**

No framework, no bundler and no dependencies. The browser loads the modules in `src/` as they are.

## Where things live

| Folder | What it does | Knows about |
| --- | --- | --- |
| `src/cpp/` | Reads and runs C++: lexer → parser → analyzer → interpreter | Nothing else |
| `src/game/` | The world, the cube's commands, rules and stars | `cpp` |
| `src/levels/` | Chapters and levels, plain data | Nothing else |
| `src/scene/` | The 3D view of a level. `view.js` owns the canvas, `scene.js` shows a world, `stages/` are the places, `models/` the things. `flatScene.js` is the 2D backup for browsers without WebGL | `game` (cell sizes and random numbers), and the pieces in `farm` |
| `src/farm/` | The player's farm: what every piece looks like (`parts.js`), which part of it a level shows (`areas.js`), how far it has come (`progress.js`), and the start page's picture | `scene`, `levels` |
| `src/ui/` | The screens: map, level, free floor, help, settings | All of the above |
| `src/app/` | Storage, sound, routing, offline | Nothing else |
| `styles/` | One file per area. Colors and fonts are in `tokens.css` | |
| `test/` | Tests | |

## How to change things

| I want to… | Do this |
| --- | --- |
| Add a level | Add an object in the chapter's file in `src/levels/` and a solution in `src/levels/solutions.js`. See [the level guide](src/levels/README.md) |
| Add a chapter | Create a file in `src/levels/` and list it in `src/levels/index.js`, where it belongs in the order |
| Change the order | `path` in `src/levels/index.js` is everything in the order it is played. `farmParts` in a chapter says how many parts of the farm come after it |
| Add a command for the cube | Add an entry in `src/game/commands.js`. The help page and the interpreter pick it up |
| Add a part to the circuit board | Behavior in `src/game/board.js`, model in `src/scene/models/electronics.js`, and draw it in `#addElectronics` in `src/scene/scene.js` |
| Add an animation | Add a function in `src/scene/animations.js` and return its name from the command. `flatScene.js` needs nothing, it draws the world again after each step |
| Add a stage | Copy a file in `src/scene/stages/`, list it in `stages/index.js` and pick it with `theme` in a chapter |
| Add a piece to the farm | Draw it in `src/farm/parts.js`, and let a level in `src/levels/farm.js` build it. The tests check that every piece is built once |
| Add a part to the farm course | Add it to the plan in `src/levels/farm.js` and a solution in `src/levels/solutions.js`. Everything built in earlier parts is there from the start |
| Add a kind of work on the farm | `WORK` in `src/game/farmwork.js`, a command in `src/game/commands.js`, and a color and a tag in `src/scene/models/marks.js` |
| Add a 3D model | Create a file in `src/scene/models/`. Use it in a stage, a part of the farm, or as a mesh in `src/scene/scene.js` |
| Change how code is explained | Edit `src/cpp/explain.js`. Words for a sensor are next to it in `src/game/commands.js` |
| Change the help on a level | `hints` in the level, the answer in `src/levels/solutions.js`, and the panel itself in `src/ui/helpPanel.js` |
| Change an error message | Edit `src/cpp/messages.js` |
| Change colors or fonts | Edit `styles/tokens.css` for the page, `src/scene/materials.js` for the 3D view |
| Add something to C++ | Token in `lexer.js`, syntax in `parser.js`, checks in `analyzer.js`, behavior in `interpreter.js`, then a case in `test/cpp.test.js` |

## Run it

```sh
npm test          # tests, no installation needed
npm run build     # puts the site in dist/
npx serve .       # or any static file server
```

## Publishing

Every push to `main` runs the tests and then publishes to GitHub Pages. If a test fails, the old version stays online.

For a new version: raise the number in `package.json` and `src/version.js`, and add a section at the top of `CHANGELOG.md`.
