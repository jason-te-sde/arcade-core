/**
 * Pure game logic for 2048.
 *
 * A board is a square array of rows, e.g. a 4x4 `number[][]`.
 * Empty cells are 0. No function here mutates its input or touches the DOM.
 */

/** @typedef {number[][]} Board */
/** @typedef {'up' | 'down' | 'left' | 'right'} Direction */

/** @type {Direction[]} */
export const DIRECTIONS = ['up', 'down', 'left', 'right'];

/**
 * Create an empty board.
 * @param {number} [size=4]
 * @returns {Board}
 */
export function createBoard(size = 4) {
	return Array.from({ length: size }, () => Array(size).fill(0));
}

/**
 * Slide one line toward index 0 and merge equal neighbours once each.
 * @param {number[]} line
 * @returns {{ line: number[], points: number }}
 */
function mergeLine(line) {
	const tiles = line.filter((value) => value !== 0);
	const merged = [];
	let points = 0;

	for (let i = 0; i < tiles.length; i++) {
		if (tiles[i] === tiles[i + 1]) {
			merged.push(tiles[i] * 2);
			points += tiles[i] * 2;
			i++; // the next tile was consumed by this merge
		} else {
			merged.push(tiles[i]);
		}
	}

	while (merged.length < line.length) merged.push(0);
	return { line: merged, points };
}

/**
 * Board coordinates of the j-th cell in the i-th line, where j = 0 is the
 * edge the tiles slide toward.
 * @param {Direction} direction
 * @param {number} size
 * @param {number} i
 * @param {number} j
 * @returns {[number, number]}
 */
function cellAt(direction, size, i, j) {
	switch (direction) {
		case 'left':
			return [i, j];
		case 'right':
			return [i, size - 1 - j];
		case 'up':
			return [j, i];
		case 'down':
			return [size - 1 - j, i];
		default:
			throw new Error(`Unknown direction: ${direction}`);
	}
}

/**
 * Like `move`, but also reports the points earned: the total of every tile
 * created by a merge.
 * @param {Board} board
 * @param {Direction} direction
 * @returns {{ board: Board, points: number }}
 */
export function slide(board, direction) {
	const size = board.length;
	const next = board.map((row) => row.slice());
	let points = 0;

	for (let i = 0; i < size; i++) {
		const cells = Array.from({ length: size }, (_, j) => cellAt(direction, size, i, j));
		const result = mergeLine(cells.map(([r, c]) => board[r][c]));
		points += result.points;
		cells.forEach(([r, c], j) => {
			next[r][c] = result.line[j];
		});
	}

	return { board: next, points };
}

/**
 * Slide every tile as far as it can go and merge equal neighbours once each.
 * @param {Board} board
 * @param {Direction} direction
 * @returns {Board}
 */
export function move(board, direction) {
	return slide(board, direction).board;
}

/**
 * Whether moving in this direction would change the board.
 * @param {Board} board
 * @param {Direction} direction
 * @returns {boolean}
 */
export function canMove(board, direction) {
	const next = move(board, direction);
	return next.some((row, r) => row.some((value, c) => value !== board[r][c]));
}

/**
 * Whether any direction would still change the board. False means game over.
 * @param {Board} board
 * @returns {boolean}
 */
export function hasMoves(board) {
	return DIRECTIONS.some((direction) => canMove(board, direction));
}

/**
 * Create a seeded random number generator (mulberry32) to pass to `spawn`.
 * The same seed always produces the same sequence of spawns.
 * @param {number} seed
 * @returns {() => number} returns a number in [0, 1)
 */
export function createRng(seed) {
	let state = seed >>> 0;
	return function rng() {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Put a new tile in a random empty cell: a 2 (90%) or a 4 (10%).
 * Returns an unchanged copy when the board is full.
 * @param {Board} board
 * @param {() => number} [rng=Math.random] returns a number in [0, 1)
 * @returns {Board}
 */
export function spawn(board, rng = Math.random) {
	const next = board.map((row) => row.slice());
	const empty = [];
	board.forEach((row, r) =>
		row.forEach((value, c) => {
			if (value === 0) empty.push([r, c]);
		})
	);
	if (empty.length === 0) return next;

	const [r, c] = empty[Math.floor(rng() * empty.length)];
	next[r][c] = rng() < 0.9 ? 2 : 4;
	return next;
}
