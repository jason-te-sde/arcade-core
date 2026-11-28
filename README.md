# @jason-te-sde/arcade-core

Pure game logic for [2048](https://play2048.co/) and Battleship. No framework, no DOM, no browser or Node APIs: it runs anywhere plain JavaScript runs, so the same functions are used by the SvelteKit frontend and the Hono backend of my arcade.

Every function takes a board and returns a **new** board. Inputs are never mutated.

## Install

```bash
npm install @jason-te-sde/arcade-core
```

## Battleship

```js
import {
	createRandomBoard,
	isValidShot,
	updateBoard,
	isGameComplete,
	hideShips
} from '@jason-te-sde/arcade-core';

let board = createRandomBoard(); // five ships, placed randomly

if (isValidShot(board, 3, 7)) {
	board = updateBoard(board, 3, 7); // the shot is recorded as a hit or a miss
}

if (isGameComplete(board)) {
	console.log('Every ship is sunk');
}

const forOpponent = hideShips(board); // ships still afloat lose their position
```

For a repeatable board (in tests, for example), pass a seeded generator, just like `spawn` in 2048:

```js
import { createRandomBoard, createRng } from '@jason-te-sde/arcade-core';

createRandomBoard(createRng(42)); // same seed, same board every time
```

A board is a plain object, so it can be saved in a database and sent as JSON. `x` is the column and `y` is the row, both from 0 to 9. A ship's `x` and `y` are its top-left square.

```js
{
	size: 10,
	ships: [
		{ name: 'carrier', length: 5, x: 2, y: 4, direction: 'horizontal' },
		{ name: 'destroyer', length: 2, x: 9, y: 0, direction: 'vertical' }
		// ...battleship (4), cruiser (3), submarine (3)
	],
	shots: [
		{ x: 3, y: 4, hit: true },
		{ x: 0, y: 0, hit: false }
	]
}
```

| Function | Returns |
| --- | --- |
| `isValidShot(board, x, y)` | `true` if (x, y) is a whole-number square on the board that hasn't been fired at yet. |
| `updateBoard(board, x, y)` | A new board with the shot recorded as a hit or a miss. Throws a `RangeError` for an invalid shot, so check `isValidShot` first. |
| `createRandomBoard(random?, size?)` | A new board with the five ships (carrier 5, battleship 4, cruiser 3, submarine 3, destroyer 2) placed horizontally or vertically, with no overlaps and nothing off the board. `random` defaults to `Math.random`. |
| `isGameComplete(board)` | `true` when no ships remain afloat. |
| `hideShips(board)` | The board as the opponent may see it: every shot and every sunk ship, but only the name and length of ships still afloat. `isValidShot` and `isGameComplete` still work on it. |
| `isSunk(board, ship)` | `true` if every square of the ship has been hit. A hidden ship is never sunk. |
| `describeSquare(board, x, y)` | `{ x, y, ship, shot, sunk }` for drawing one square: the ship's name or `null`, `'hit'`, `'miss'` or `null`, and whether that ship is sunk. |
| `shipAt(board, x, y)` / `shotAt(board, x, y)` | The ship covering a square, or the shot fired at it, or `undefined`. |
| `shipSquares(ship)` | Every `{ x, y }` a ship covers (none for a hidden ship). |
| `canPlaceShip(board, ship, x, y, direction)` | `true` if the ship fits there without leaving the board or overlapping another ship. |
| `createEmptyBoard(size?)` | A board with no ships and no shots. |
| `FLEET`, `BOARD_SIZE` | The five ships and their lengths, and `10`. |

`createRandomBoard` lists every legal position for each ship and lets `random` pick one, so it always finishes, even with a `random` that returns the same number every time.

## 2048

```js
import { createBoard, move, spawn, hasMoves, canMove } from '@jason-te-sde/arcade-core';

let board = spawn(spawn(createBoard()));

if (canMove(board, 'left')) {
	board = spawn(move(board, 'left'));
}

if (!hasMoves(board)) {
	console.log('Game over');
}
```

For a replayable game, pass a seeded generator to `spawn`:

```js
import { createRng } from '@jason-te-sde/arcade-core';

const rng = createRng(42);
board = spawn(board, rng); // same seed, same tiles every time
```

A 2048 board is a square array of rows. Empty cells are `0`. Each tile merges at most once per move, so `2 2 2 2` becomes `4 4`, not `8`.

Directions are `'up'`, `'down'`, `'left'` and `'right'`.

| Function | Returns |
| --- | --- |
| `move(board, direction)` | A new board with every tile slid as far as it can go and equal neighbours merged once each. |
| `spawn(board, rng?)` | A new board with a `2` (90%) or `4` (10%) in a random empty cell. `rng` is any function returning a number in `[0, 1)` and defaults to `Math.random`. A full board comes back unchanged. |
| `hasMoves(board)` | `true` if any direction would still change the board, `false` when the game is over. |
| `canMove(board, direction)` | `true` if moving in that direction would change the board. |
| `slide(board, direction)` | `{ board, points }`: the same board as `move`, plus the points earned (the total of every tile created by a merge). |
| `createRng(seed)` | A seeded random number generator (mulberry32) for `spawn` and `createRandomBoard`. |
| `createBoard(size?)` | An empty `size × size` board (default 4). |
| `DIRECTIONS` | `['up', 'down', 'left', 'right']` |

## Development

```bash
npm test
```

Tests use Node's built-in test runner, so there are no dependencies. `npm publish` runs the tests first.
