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
    red: [],                    // parcels that must stay
    racks: [[1, 1]],            // tall obstacles
    low: [[1, 2]],              // low obstacles, for cells with something to see behind them
    pad: [5, 0],                // charging pad to finish on
    report: 3,                  // number that report() must send
  },
  buttons: ['forward();'],      // command buttons, leave out for none
  code: '',                     // code the editor starts with
  hints: ['A small nudge.', 'Almost the whole answer.'],
  maxCalls: { forward: 1 },     // optional
  needs: ['for'],               // optional, see NEEDS in src/game/rules.js
  leaveBoxes: true,             // optional, parcels may stay (counting levels)
  target: 4,                    // statements for the "short code" star
  win: 'What the player just learned.',
}
```

The grid is 6 columns by 4 rows, `[0, 0]` is the back left corner.

Then add a solution with the same `id` to `test/solutions.js`. The tests check that it
clears the level, reaches the target and that the starting code does not already win.
