# @jason-te-sde/arcade-core

Pure game logic for [2048](https://play2048.co/). No framework, no DOM, no browser APIs: it runs anywhere plain JavaScript runs, including Node.

Every function takes a board and returns a **new** board. Inputs are never mutated.

## Install

```bash
npm install @jason-te-sde/arcade-core
```

## Usage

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

A board is a square array of rows. Empty cells are `0`:

```js
[
	[2, 2, 2, 2],
	[0, 0, 0, 0],
	[4, 4, 8, 0],
	[0, 0, 0, 0]
];
// move(board, 'left') →
[
	[4, 4, 0, 0],
	[0, 0, 0, 0],
	[8, 8, 0, 0],
	[0, 0, 0, 0]
];
```

Each tile merges at most once per move, so `2 2 2 2` becomes `4 4`, not `8`.

## API

Directions are `'up'`, `'down'`, `'left'` and `'right'`.

| Function | Returns |
| --- | --- |
| `move(board, direction)` | A new board with every tile slid as far as it can go and equal neighbours merged once each. |
| `spawn(board, rng?)` | A new board with a `2` (90%) or `4` (10%) in a random empty cell. `rng` is any function returning a number in `[0, 1)` and defaults to `Math.random`. A full board comes back unchanged. |
| `hasMoves(board)` | `true` if any direction would still change the board, `false` when the game is over. |
| `canMove(board, direction)` | `true` if moving in that direction would change the board. |
| `slide(board, direction)` | `{ board, points }`: the same board as `move`, plus the points earned (the total of every tile created by a merge). |
| `createRng(seed)` | A seeded random number generator to pass to `spawn`. The same seed always gives the same spawns. |
| `createBoard(size?)` | An empty `size × size` board (default 4). |
| `DIRECTIONS` | `['up', 'down', 'left', 'right']` |

Internally, each row or column is handled by `mergeLine`, which slides one line toward its start and merges equal neighbours.

## Development

```bash
npm test
```

Tests use Node's built-in test runner, so there are no dependencies.
