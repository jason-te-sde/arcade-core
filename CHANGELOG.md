# Changelog

## 1.1.0

- Added `createRng(seed)`, a seeded random number generator to pass to `spawn`. The same seed always produces the same spawns, so a game can be replayed.
- No breaking changes: `spawn(board)` still defaults to `Math.random`.

## 1.0.0

- First release: `move`, `spawn`, `hasMoves`, `canMove`, `slide`, `createBoard` and `DIRECTIONS`.
