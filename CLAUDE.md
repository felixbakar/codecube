# CodeCube

Game that teaches C++, on GitHub Pages at https://felixbakar.github.io/codecube/. Read README.md for the module map.

- Static files only. No backend, no bundler, no dependencies.
- Everything in the game, the code comments and the changelog is in English.
- Keep modules separate: `src/cpp` knows nothing about the game, `src/levels` is plain data, only `src/ui` ties things together.
- Never lose saved progress. Do not rename level ids. When the save format changes, raise `SAVE_VERSION` and add a step to `migrate` in `src/app/store.js`.
- Every level needs a solution in `src/levels/solutions.js`. The tests play them and the help on each level shows them.
- Run `npm run check` before pushing. Update CHANGELOG.md, `package.json` and `src/version.js` together.
- After publishing, open the live page and check it.
