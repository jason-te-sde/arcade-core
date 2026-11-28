import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, createRng, move, slide, spawn, canMove, hasMoves } from '../src/game2048.js';

const row = (values) => [values, [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];

test('merges each tile at most once per move', () => {
	assert.deepEqual(move(row([2, 2, 2, 2]), 'left')[0], [4, 4, 0, 0]);
	assert.deepEqual(move(row([4, 4, 8, 0]), 'left')[0], [8, 8, 0, 0]);
	assert.deepEqual(move(row([2, 0, 2, 4]), 'left')[0], [4, 4, 0, 0]);
	assert.deepEqual(move(row([2, 2, 2, 0]), 'left')[0], [4, 2, 0, 0]);
});

test('slides toward the chosen edge', () => {
	assert.deepEqual(move(row([2, 2, 2, 2]), 'right')[0], [0, 0, 4, 4]);
	assert.deepEqual(move(row([2, 2, 2, 0]), 'right')[0], [0, 0, 2, 4]);

	const column = [
		[2, 0, 0, 0],
		[0, 0, 0, 0],
		[2, 0, 0, 0],
		[4, 0, 0, 0]
	];
	assert.deepEqual(
		move(column, 'up').map((r) => r[0]),
		[4, 4, 0, 0]
	);
	assert.deepEqual(
		move(column, 'down').map((r) => r[0]),
		[0, 0, 4, 4]
	);
});

test('slide reports points from merged tiles', () => {
	assert.equal(slide(row([2, 2, 4, 4]), 'left').points, 12);
	assert.equal(slide(row([2, 4, 8, 16]), 'left').points, 0);
});

test('does not mutate the input board', () => {
	const board = row([2, 2, 0, 0]);
	const copy = structuredClone(board);
	move(board, 'left');
	spawn(board, () => 0);
	assert.deepEqual(board, copy);
});

test('canMove is false when nothing would change', () => {
	const board = row([2, 4, 0, 0]);
	assert.equal(canMove(board, 'left'), false);
	assert.equal(canMove(board, 'up'), false);
	assert.equal(canMove(board, 'right'), true);
	assert.equal(canMove(board, 'down'), true);
});

test('hasMoves is false only when the game is over', () => {
	const stuck = [
		[2, 4, 2, 4],
		[4, 2, 4, 2],
		[2, 4, 2, 4],
		[4, 2, 4, 2]
	];
	assert.equal(hasMoves(stuck), false);

	const mergeable = structuredClone(stuck);
	mergeable[3][3] = 4;
	assert.equal(hasMoves(mergeable), true);
	assert.equal(hasMoves(createBoard()), false);
	assert.equal(hasMoves(row([2, 0, 0, 0])), true);
});

test('spawn fills exactly one empty cell with a 2 or a 4', () => {
	const two = spawn(createBoard(), () => 0);
	assert.equal(two[0][0], 2);
	assert.equal(two.flat().filter((v) => v !== 0).length, 1);

	const four = spawn(createBoard(), () => 0.95);
	assert.equal(four.flat().filter((v) => v === 4).length, 1);
});

test('createRng gives the same spawns for the same seed', () => {
	const play = (seed) => {
		const rng = createRng(seed);
		let board = createBoard();
		for (let i = 0; i < 6; i++) board = spawn(board, rng);
		return board;
	};
	assert.deepEqual(play(42), play(42));
	assert.notDeepEqual(play(42), play(7));

	const rng = createRng(1);
	for (let i = 0; i < 1000; i++) {
		const n = rng();
		assert.ok(n >= 0 && n < 1);
	}
});

test('spawn leaves a full board unchanged', () => {
	const full = Array.from({ length: 4 }, () => [2, 4, 2, 4]);
	assert.deepEqual(spawn(full), full);
});
