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
