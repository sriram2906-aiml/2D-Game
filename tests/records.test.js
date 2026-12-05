import assert from "node:assert/strict";
import test from "node:test";
import { loadBestScore, saveBestScore } from "../js/records.js";

function createStorage(initialValue = null) {
  const values = new Map();
  if (initialValue !== null) values.set("g0090-best-score", initialValue);
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  };
}

test("best score defaults to zero and ignores invalid stored values", () => {
  assert.equal(loadBestScore(createStorage()), 0);
  assert.equal(loadBestScore(createStorage("not-a-score")), 0);
  assert.equal(loadBestScore(createStorage("-2")), 0);
});

test("saving a score keeps the highest non-negative integer", () => {
  const storage = createStorage("120");

  assert.equal(saveBestScore(90, storage), 120);
  assert.equal(saveBestScore(150.8, storage), 150);
  assert.equal(loadBestScore(storage), 150);
  assert.throws(() => saveBestScore(-1, storage), RangeError);
});
