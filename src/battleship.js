/**
 * Pure game logic for Battleship.
 *
 * A board is a plain object so it can be saved in MongoDB and sent as JSON:
 *   { size: 10, ships: [{ name, length, x, y, direction }], shots: [{ x, y, hit }] }
 * x is the column and y is the row (0-9). A ship's x/y is its top-left square.
 * After hideShips, ships that are still afloat only have a name and length.
 * Nothing here mutates its input.
 */

/** @typedef {'horizontal' | 'vertical'} Direction */
/** @typedef {{ name: string, length: number, x?: number, y?: number, direction?: Direction }} Ship */
/** @typedef {{ x: number, y: number, hit: boolean }} Shot */
/** @typedef {{ size: number, ships: Ship[], shots: Shot[] }} BattleshipBoard */
/** @typedef {{ x: number, y: number }} Square */

export const BOARD_SIZE = 10;

export const FLEET = Object.freeze([
	Object.freeze({ name: 'carrier', length: 5 }),
	Object.freeze({ name: 'battleship', length: 4 }),
	Object.freeze({ name: 'cruiser', length: 3 }),
	Object.freeze({ name: 'submarine', length: 3 }),
	Object.freeze({ name: 'destroyer', length: 2 })
]);

/**
 * @param {number} [size=BOARD_SIZE]
 * @returns {BattleshipBoard}
 */
export function createEmptyBoard(size = BOARD_SIZE) {
	return { size, ships: [], shots: [] };
}

/**
 * Whether (x, y) is a whole-number square on the board.
 * @param {BattleshipBoard} board
 * @param {number} x
 * @param {number} y
 * @returns {boolean}
 */
export function isOnBoard(board, x, y) {
	return (
		Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < board.size && y < board.size
	);
}

/**
 * The squares a ship covers (none if it has no position).
 * @param {Ship} ship
 * @returns {Square[]}
 */
export function shipSquares(ship) {
	if (!Number.isInteger(ship.x) || !Number.isInteger(ship.y)) return [];
	const dx = ship.direction === 'horizontal' ? 1 : 0;
	const dy = ship.direction === 'vertical' ? 1 : 0;
	return Array.from({ length: ship.length }, (_, i) => ({ x: ship.x + dx * i, y: ship.y + dy * i }));
}

/**
 * @param {BattleshipBoard} board
 * @param {number} x
 * @param {number} y
 * @returns {Ship | undefined}
 */
export function shipAt(board, x, y) {
	return board.ships.find((ship) => shipSquares(ship).some((s) => s.x === x && s.y === y));
}

/**
 * @param {BattleshipBoard} board
 * @param {number} x
 * @param {number} y
 * @returns {Shot | undefined}
 */
export function shotAt(board, x, y) {
	return board.shots.find((shot) => shot.x === x && shot.y === y);
}

/**
 * True if (x, y) is on the board and hasn't been fired at yet.
 * @param {BattleshipBoard} board
 * @param {number} x
 * @param {number} y
 * @returns {boolean}
 */
export function isValidShot(board, x, y) {
	return isOnBoard(board, x, y) && shotAt(board, x, y) === undefined;
}

/**
 * True if every square of the ship has been hit. A hidden ship is never sunk.
 * @param {BattleshipBoard} board
 * @param {Ship} ship
 * @returns {boolean}
 */
export function isSunk(board, ship) {
	const squares = shipSquares(ship);
	return squares.length > 0 && squares.every((s) => shotAt(board, s.x, s.y)?.hit === true);
}

/**
 * Returns a new board with the shot at (x, y) recorded as a hit or a miss.
 * Throws a RangeError for an invalid shot.
 * @param {BattleshipBoard} board
 * @param {number} x
 * @param {number} y
 * @returns {BattleshipBoard}
 */
export function updateBoard(board, x, y) {
	if (!isValidShot(board, x, y)) {
		throw new RangeError(`Invalid shot at (${x}, ${y})`);
	}
	return {
		size: board.size,
		ships: board.ships.map((ship) => ({ ...ship })),
		shots: [...board.shots.map((shot) => ({ ...shot })), { x, y, hit: shipAt(board, x, y) !== undefined }]
	};
}

/**
 * True when no ships remain afloat.
 * @param {BattleshipBoard} board
 * @returns {boolean}
 */
export function isGameComplete(board) {
	return board.ships.length > 0 && board.ships.every((ship) => isSunk(board, ship));
}

/**
 * Whether a ship fits at (x, y) without going off the board or overlapping another ship.
 * @param {BattleshipBoard} board
 * @param {{ length: number }} ship
 * @param {number} x
 * @param {number} y
 * @param {Direction} direction
 * @returns {boolean}
 */
export function canPlaceShip(board, ship, x, y, direction) {
	const squares = shipSquares({ ...ship, name: '', x, y, direction });
	return (
		squares.length === ship.length &&
		squares.every((s) => isOnBoard(board, s.x, s.y) && shipAt(board, s.x, s.y) === undefined)
	);
}

/**
 * A board with all five ships placed randomly. For each ship it lists every legal
 * position and uses `random` to pick one, so it always finishes and the same
 * random sequence gives the same board.
 * @param {() => number} [random=Math.random] returns a number in [0, 1)
 * @param {number} [size=BOARD_SIZE]
 * @returns {BattleshipBoard}
 */
export function createRandomBoard(random = Math.random, size = BOARD_SIZE) {
	const board = createEmptyBoard(size);

	for (const ship of FLEET) {
		/** @type {{ x: number, y: number, direction: Direction }[]} */
		const options = [];
		for (const direction of /** @type {Direction[]} */ (['horizontal', 'vertical'])) {
			for (let y = 0; y < size; y++) {
				for (let x = 0; x < size; x++) {
					if (canPlaceShip(board, ship, x, y, direction)) options.push({ x, y, direction });
				}
			}
		}
		if (options.length === 0) throw new Error(`No room for the ${ship.name}`);

		const index = Math.min(options.length - 1, Math.floor(random() * options.length));
		board.ships.push({ name: ship.name, length: ship.length, ...options[index] });
	}

	return board;
}

/**
 * The board as the opponent sees it: all shots and sunk ships, but ships that
 * are still afloat only keep their name and length.
 * @param {BattleshipBoard} board
 * @returns {BattleshipBoard}
 */
export function hideShips(board) {
	return {
		size: board.size,
		ships: board.ships.map((ship) =>
			isSunk(board, ship) ? { ...ship } : { name: ship.name, length: ship.length }
		),
		shots: board.shots.map((shot) => ({ ...shot }))
	};
}

/**
 * What one square shows, for drawing the board.
 * @param {BattleshipBoard} board
 * @param {number} x
 * @param {number} y
 * @returns {{ x: number, y: number, ship: string | null, shot: 'hit' | 'miss' | null, sunk: boolean }}
 */
export function describeSquare(board, x, y) {
	const ship = shipAt(board, x, y);
	const shot = shotAt(board, x, y);
	return {
		x,
		y,
		ship: ship ? ship.name : null,
		shot: shot ? (shot.hit ? 'hit' : 'miss') : null,
		sunk: ship ? isSunk(board, ship) : false
	};
}
