# Changelog

## 1.2.0

- Added Battleship logic: `isValidShot`, `updateBoard`, `createRandomBoard` and `isGameComplete`, plus the helpers `hideShips`, `isSunk`, `describeSquare`, `shipAt`, `shotAt`, `shipSquares`, `canPlaceShip`, `createEmptyBoard`, `FLEET` and `BOARD_SIZE`.
- `createRandomBoard(random)` takes a random function, so `createRng(seed)` makes boards repeatable in tests.
- Moved the 2048 code into `src/game2048.js`; everything is still exported from the package root, so there are no breaking changes.
- `npm publish` now runs the tests first (`prepublishOnly`).

## 1.1.0

- Added `createRng(seed)`, a seeded random number generator to pass to `spawn`. The same seed always produces the same spawns, so a game can be replayed.
- No breaking changes: `spawn(board)` still defaults to `Math.random`.

## 1.0.0

- First release: `move`, `spawn`, `hasMoves`, `canMove`, `slide`, `createBoard` and `DIRECTIONS`.
