import { describe, expect, it } from "vitest";
import { protectedRecordKey, readLocalRecord, saveLocalRecord, scoreAnswer, type RoundSummary } from "./protected-round";

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: key => { values.delete(key); }, clear: () => values.clear(), key: index => [...values.keys()][index] ?? null, get length() { return values.size; } } as Storage;
}
const summary: RoundSummary = { answered: 3, correct: 2, incorrect: 1, skipped: 1, durationSeconds: 90, score: 18 };

describe("protected random round local records", () => {
  it("isolates guests and signed-in users in separate browser-local keys", () => {
    expect(protectedRecordKey(null)).not.toBe(protectedRecordKey(42));
    expect(protectedRecordKey(42)).not.toBe(protectedRecordKey(43));
  });
  it("stores only aggregate bests and round count locally", () => {
    const storage = memoryStorage();
    expect(saveLocalRecord(42, summary, storage)).toEqual({ bestScore: 18, bestCorrect: 2, rounds: 1 });
    expect(saveLocalRecord(42, { ...summary, score: 8, correct: 1 }, storage)).toEqual({ bestScore: 18, bestCorrect: 2, rounds: 2 });
    expect(readLocalRecord(42, storage)).toEqual({ bestScore: 18, bestCorrect: 2, rounds: 2 });
    expect(readLocalRecord(43, storage)).toEqual({ bestScore: 0, bestCorrect: 0, rounds: 0 });
  });
  it("scores correct and incorrect answers unless the next answer is frozen", () => {
    expect(scoreAnswer(0, true, false)).toBe(10);
    expect(scoreAnswer(10, false, false)).toBe(8);
    expect(scoreAnswer(10, false, true)).toBe(10);
  });
});
