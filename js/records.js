const BEST_SCORE_KEY = "g0090-best-score";

export function loadBestScore(storage = globalThis.localStorage) {
  const score = Number(storage.getItem(BEST_SCORE_KEY));
  return Number.isFinite(score) && score >= 0 ? Math.floor(score) : 0;
}

export function saveBestScore(score, storage = globalThis.localStorage) {
  if (!Number.isFinite(score) || score < 0) {
    throw new RangeError("Best score must be a non-negative finite number.");
  }
  const best = Math.max(loadBestScore(storage), Math.floor(score));
  storage.setItem(BEST_SCORE_KEY, String(best));
  return best;
}
