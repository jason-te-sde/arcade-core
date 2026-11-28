import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	BOARD_SIZE,
	FLEET,
	createEmptyBoard,
	createRandomBoard,
	createRng,
	describeSquare,
	hideShips,
	isGameComplete,
	isSunk,
	isValidShot,
	shipSquares,
	updateBoard
} from '../src/index.js';

/** A board with one destroyer at (0,0)-(1,0) and one cruiser at (5,5)-(5,7). */
function smallFleet() {
	return {
		size: 10,
		ships: [
			{ name: 'destroyer', length: 2, x: 0, y: 0, direction: 'horizontal' },
			{ name: 'cruiser', length: 3, x: 5, y: 5, direction: 'vertical' }
		],
		shots: []
	};
}

function fire(board, squares) {
	return squares.reduce((next, [x, y]) => updateBoard(next, x, y), board);
}

test('createRandomBoard places the five ships on a 10x10 board', () => {
	const board = createRandomBoard();
	assert.equal(board.size, BOARD_SIZE);
	assert.deepEqual(
		board.ships.map((ship) => [ship.name, ship.length]),
		FLEET.map((ship) => [ship.name, ship.length])
	);
	assert.deepEqual(board.shots, []);
});

test('createRandomBoard never overlaps ships or runs off the board', () => {
	for (let seed = 0; seed < 300; seed++) {
		const board = createRandomBoard(createRng(seed));
		const seen = new Set();
		for (const ship of board.ships) {
			assert.ok(ship.direction === 'horizontal' || ship.direction === 'vertical');
			const squares = shipSquares(ship);
			assert.equal(squares.length, ship.length);
			for (const { x, y } of squares) {
				assert.ok(x >= 0 && x < 10 && y >= 0 && y < 10, `seed ${seed}: (${x}, ${y}) is off the board`);
				assert.ok(!seen.has(`${x},${y}`), `seed ${seed}: ships overlap at (${x}, ${y})`);
				seen.add(`${x},${y}`);
			}
		}
		assert.equal(seen.size, 17);
	}
});

test('createRandomBoard is repeatable with the same random function', () => {
	assert.deepEqual(createRandomBoard(createRng(7)), createRandomBoard(createRng(7)));
	assert.notDeepEqual(createRandomBoard(createRng(7)), createRandomBoard(createRng(8)));
});

test('createRandomBoard finishes even with a constant random function', () => {
	for (const value of [0, 0.5, 0.999999]) {
		const board = createRandomBoard(() => value);
		assert.equal(board.ships.length, 5);
	}
});

test('createRandomBoard uses both directions', () => {
	const directions = new Set();
	for (let seed = 0; seed < 20; seed++) {
		for (const ship of createRandomBoard(createRng(seed)).ships) directions.add(ship.direction);
	}
	assert.deepEqual([...directions].sort(), ['horizontal', 'vertical']);
});

test('isValidShot accepts untouched squares on the board', () => {
	const board = smallFleet();
	assert.equal(isValidShot(board, 0, 0), true);
	assert.equal(isValidShot(board, 9, 9), true);
});

test('isValidShot rejects squares off the board or not whole numbers', () => {
	const board = smallFleet();
	assert.equal(isValidShot(board, -1, 0), false);
	assert.equal(isValidShot(board, 0, 10), false);
	assert.equal(isValidShot(board, 1.5, 2), false);
	assert.equal(isValidShot(board, '1', 2), false);
	assert.equal(isValidShot(board, NaN, 2), false);
});

test('isValidShot rejects a square that was already fired at', () => {
	const board = fire(smallFleet(), [
		[0, 0],
		[9, 9]
	]);
	assert.equal(isValidShot(board, 0, 0), false);
	assert.equal(isValidShot(board, 9, 9), false);
	assert.equal(isValidShot(board, 1, 0), true);
});

test('updateBoard records hits and misses', () => {
	const board = fire(smallFleet(), [
		[0, 0],
		[3, 3]
	]);
	assert.deepEqual(board.shots, [
		{ x: 0, y: 0, hit: true },
		{ x: 3, y: 3, hit: false }
	]);
});

test('updateBoard returns a new board and leaves the old one alone', () => {
	const board = smallFleet();
	const copy = structuredClone(board);
	const next = updateBoard(board, 0, 0);
	assert.notEqual(next, board);
	assert.notEqual(next.ships, board.ships);
	assert.notEqual(next.shots, board.shots);
	assert.deepEqual(board, copy);
});

test('updateBoard refuses an invalid shot', () => {
	const board = updateBoard(smallFleet(), 4, 4);
	assert.throws(() => updateBoard(board, 4, 4), RangeError);
	assert.throws(() => updateBoard(board, 10, 0), RangeError);
});

test('a ship is sunk once every square of it is hit', () => {
	let board = updateBoard(smallFleet(), 0, 0);
	const destroyer = board.ships[0];
	assert.equal(isSunk(board, destroyer), false);
	board = updateBoard(board, 1, 0);
	assert.equal(isSunk(board, destroyer), true);
	assert.equal(isSunk(board, board.ships[1]), false);
});

test('isGameComplete is true only when every ship is sunk', () => {
	let board = smallFleet();
	assert.equal(isGameComplete(board), false);
	board = fire(board, [
		[0, 0],
		[1, 0],
		[5, 5],
		[5, 6]
	]);
	assert.equal(isGameComplete(board), false);
	board = updateBoard(board, 5, 7);
	assert.equal(isGameComplete(board), true);
});

test('isGameComplete is false for an empty board', () => {
	assert.equal(isGameComplete(createEmptyBoard()), false);
});

test('a full random game ends after exactly 17 hits', () => {
	let board = createRandomBoard(createRng(3));
	let hits = 0;
	for (let y = 0; y < 10 && !isGameComplete(board); y++) {
		for (let x = 0; x < 10 && !isGameComplete(board); x++) {
			board = updateBoard(board, x, y);
			if (board.shots.at(-1).hit) hits++;
		}
	}
	assert.equal(isGameComplete(board), true);
	assert.equal(hits, 17);
});

test('hideShips removes the position of ships still afloat', () => {
	const board = fire(smallFleet(), [
		[0, 0],
		[1, 0],
		[5, 5]
	]);
	const hidden = hideShips(board);
	assert.deepEqual(hidden.ships, [
		{ name: 'destroyer', length: 2, x: 0, y: 0, direction: 'horizontal' },
		{ name: 'cruiser', length: 3 }
	]);
	assert.deepEqual(hidden.shots, board.shots);
	assert.equal(JSON.stringify(hidden).includes('"y":5,"direction"'), false);
});

test('a hidden board still works with isValidShot and isGameComplete', () => {
	let board = fire(smallFleet(), [
		[0, 0],
		[1, 0],
		[5, 5],
		[5, 6]
	]);
	const hidden = hideShips(board);
	assert.equal(isValidShot(hidden, 0, 0), false);
	assert.equal(isValidShot(hidden, 5, 7), true);
	assert.equal(isGameComplete(hidden), false);

	board = updateBoard(board, 5, 7);
	assert.equal(isGameComplete(hideShips(board)), true);
});

test('describeSquare reports ship, shot and sunk state', () => {
	const board = fire(smallFleet(), [
		[0, 0],
		[1, 0],
		[5, 5],
		[9, 9]
	]);
	assert.deepEqual(describeSquare(board, 0, 0), { x: 0, y: 0, ship: 'destroyer', shot: 'hit', sunk: true });
	assert.deepEqual(describeSquare(board, 5, 5), { x: 5, y: 5, ship: 'cruiser', shot: 'hit', sunk: false });
	assert.deepEqual(describeSquare(board, 5, 6), { x: 5, y: 6, ship: 'cruiser', shot: null, sunk: false });
	assert.deepEqual(describeSquare(board, 9, 9), { x: 9, y: 9, ship: null, shot: 'miss', sunk: false });
	assert.deepEqual(describeSquare(board, 2, 2), { x: 2, y: 2, ship: null, shot: null, sunk: false });
});
