import assert from "node:assert/strict";
import test from "node:test";
import { PUZZLE } from "../js/config.js";
import { Puzzle } from "../js/puzzle.js";

test("new boards start without matches and have a legal move", () => {
  const puzzle = new Puzzle(() => {});

  assert.deepEqual(puzzle.findMatches(), []);
  assert.equal(puzzle.hasPossibleMove(), true);
});

test("cellAt maps board coordinates and excludes the outer edge", () => {
  const puzzle = new Puzzle(() => {});

  assert.deepEqual(puzzle.cellAt(PUZZLE.x, PUZZLE.y), { row: 0, col: 0 });
  assert.deepEqual(
    puzzle.cellAt(PUZZLE.x + PUZZLE.cell, PUZZLE.y + PUZZLE.cell),
    { row: 1, col: 1 }
  );
  assert.equal(puzzle.cellAt(PUZZLE.x - 1, PUZZLE.y), null);
  assert.equal(
    puzzle.cellAt(PUZZLE.x + PUZZLE.columns * PUZZLE.cell, PUZZLE.y),
    null
  );
});

test("findMatches includes horizontal and vertical runs without duplicates", () => {
  const puzzle = new Puzzle(() => {});
  puzzle.grid = [
    ["sword", "sword", "sword", "bow", "shield", "cog"],
    ["bow", "bow", "sword", "bow", "shield", "cog"],
    ["shield", "cog", "sword", "shield", "bow", "sword"],
    ["cog", "shield", "bow", "cog", "sword", "bow"],
    ["sword", "bow", "shield", "sword", "cog", "shield"],
    ["bow", "shield", "cog", "bow", "shield", "cog"]
  ];

  const matches = puzzle.findMatches();

  assert.equal(matches.length, 5);
  assert.deepEqual(
    matches.map(({ row, col }) => `${row},${col}`).sort(),
    ["0,0", "0,1", "0,2", "1,2", "2,2"]
  );
});

test("valid swaps resolve a match and report its tile type", () => {
  const reportedMatches = [];
  const puzzle = new Puzzle((match) => reportedMatches.push(match));
  puzzle.grid = [
    ["sword", "sword", "bow", "shield", "cog", "bow"],
    ["bow", "sword", "sword", "cog", "shield", "sword"],
    ["shield", "bow", "cog", "bow", "sword", "shield"],
    ["cog", "shield", "bow", "sword", "cog", "bow"],
    ["sword", "cog", "shield", "bow", "shield", "cog"],
    ["bow", "shield", "cog", "cog", "bow", "sword"]
  ];

  puzzle.trySwap({ row: 0, col: 2 }, { row: 1, col: 2 });

  assert.equal(puzzle.resolving, true);
  assert.deepEqual(reportedMatches, [{ type: "sword", count: 3, veteran: false }]);
});

test("swaps that create no match are reverted", () => {
  const puzzle = new Puzzle(() => {});
  puzzle.grid = [
    ["sword", "bow", "shield", "cog", "sword", "bow"],
    ["bow", "shield", "cog", "sword", "bow", "shield"],
    ["shield", "cog", "sword", "bow", "shield", "cog"],
    ["cog", "sword", "bow", "shield", "cog", "sword"],
    ["sword", "bow", "shield", "cog", "sword", "bow"],
    ["bow", "shield", "cog", "sword", "bow", "shield"]
  ];
  const original = puzzle.grid.map((row) => [...row]);

  puzzle.trySwap({ row: 0, col: 0 }, { row: 0, col: 1 });

  assert.deepEqual(puzzle.grid, original);
  assert.equal(puzzle.resolving, false);
  assert.ok(puzzle.invalidSwap > 0);
});

test("keyboard selection stays inside the board", () => {
  const puzzle = new Puzzle(() => {});

  puzzle.moveSelection(-1, -1);
  assert.deepEqual(puzzle.selected, { row: 0, col: 0 });
  puzzle.moveSelection(PUZZLE.rows, PUZZLE.columns);
  assert.deepEqual(puzzle.selected, {
    row: PUZZLE.rows - 1,
    col: PUZZLE.columns - 1
  });
});

test("keyboard activation swaps adjacent tiles through normal match resolution", () => {
  const puzzle = new Puzzle(() => {});
  puzzle.grid = [
    ["sword", "sword", "bow", "shield", "cog", "bow"],
    ["bow", "sword", "sword", "cog", "shield", "sword"],
    ["shield", "bow", "cog", "bow", "sword", "shield"],
    ["cog", "shield", "bow", "sword", "cog", "bow"],
    ["sword", "cog", "shield", "bow", "shield", "cog"],
    ["bow", "shield", "cog", "cog", "bow", "sword"]
  ];

  puzzle.moveSelection(0, 2);
  puzzle.activateSelection();
  puzzle.moveSelection(1, 0);
  puzzle.activateSelection();

  assert.equal(puzzle.resolving, true);
  assert.equal(puzzle.grid[0][2], "sword");
});
