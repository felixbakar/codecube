# Adding a level

Add one object to the `levels` list in a chapter file. Order in the list is order in the game.

```js
{
  id: 'staircase',              // stable key for saved progress, never change it
  title: 'The staircase',
  task: 'Climb the staircase to the charging pad.',
  learn: { title: 'while', text: 'A short explanation.', code: 'while (…) {\n}' }, // optional, for new concepts
  layout: {                     // or (random) => ({ … }) for a level that changes
    start: [0, 3, 0],           // x, y, direction (0 right, 1 down, 2 left, 3 up)
    boxes: [[3, 1]],            // parcels to pick up
    racks: [[1, 1]],            // tall obstacles
    pad: [5, 0],                // charging pad to finish on
    report: 3,                  // number that report() must send
  },
  buttons: ['forward();'],      // command buttons, leave out for none
  code: '',                     // code the editor starts with
  hints: ['A small nudge.', 'Almost the whole answer.'],
  maxCalls: { forward: 1 },     // optional, 0 means the command can't be used
  needs: ['for'],               // optional, see NEEDS in src/game/rules.js
  leaveBoxes: true,             // optional, parcels may stay (counting levels)
  target: 4,                    // statements for the "short code" star
  win: 'What the player just learned.',
}
```

The grid is 6 columns by 4 rows, `[0, 0]` is the back left corner. A level uses the stage of its chapter (`theme`).

## What can be in a layout

`createWorld` in `src/game/world.js` has the full list. The most useful ones:

| Kind of level | Fields |
| --- | --- |
| Parcels | `boxes: [[x, y, color]]`, `red: [[x, y]]` for parcels that must stay, `carried: [color]` for parcels the cube starts with |
| Building and digging | `blueprint: [[x, y, height]]` is the goal, `blocks: [[x, y, height]]` is what stands there from the start. Below 0 is a hole |
| Flying | `blocks` as houses. With a color, `[x, y, height, color]`, the roof wants a parcel of that color. `lift` limits up(), `beacon: [x, y]` is where a parcel has to end up |
| Plants | `plants: [[x, y, soil, care]]`, `healthy: [min, max]`, `tank` limits water() |
| Vault | `lasers: [[x, y, on, off, phase]]`, `doors: [[x, y, id, code]]`, `plates: [[x, y, id]]` open the door with the same id, `screens: [[x, y, number]]`, `patient: true` allows wrong codes |
| Factory | `feed: [x, y, [[color, weight]]]` is where parcels arrive one at a time, `belts: [[x, y, direction]]`, `bins: [[x, y, color]]` (a list of colors, or none for any) |
| Circuit board | `board: { duration, parts, goal }`, see `src/game/board.js`. Programs run in Arduino style, with setup() and loop() |
| Sorting | `boxes: [[x, y, color, weight]]` with `order: 'sorted'` or `'heaviest last'` |

Colors are in `src/game/colors.js`. `low` is an obstacle for cells with something to see behind them.

Then add a solution with the same `id` to `src/levels/solutions.js`. Players who are stuck can see it. The tests check that it
clears the level, reaches the target and that the starting code does not already win.

A new level also needs a new part of the farm in `src/farm/parts.js`. Add it at the end of the list.

## Adding a chapter

`{ id, title, about, theme, picture, levels }`. `theme` is a stage from `src/scene/stages/index.js` and `picture`
is an optional image in `assets/` (1000 × 425) that is shown on top of the shelf.
