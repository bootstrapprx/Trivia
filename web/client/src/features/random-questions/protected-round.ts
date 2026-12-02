export type RoundSummary = {
  answered: number;
  correct: number;
  incorrect: number;
  skipped: number;
  durationSeconds: number;
  score: number;
};

export type LocalRecord = { bestScore: number; bestCorrect: number; rounds: number };

export function protectedRecordKey(userId: number | string | null | undefined): string {
  return `trivia:protected-random-record:${userId == null ? "guest" : `user-${userId}`}`;
}

export function readLocalRecord(userId: number | string | null | undefined, storage?: Pick<Storage, "getItem">): LocalRecord {
  try {
    const raw = (storage ?? (typeof window === "undefined" ? undefined : window.localStorage))?.getItem(protectedRecordKey(userId));
    if (!raw) return { bestScore: 0, bestCorrect: 0, rounds: 0 };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { bestScore: 0, bestCorrect: 0, rounds: 0 };
    const value = parsed as Partial<LocalRecord>;
    return { bestScore: Number(value.bestScore) || 0, bestCorrect: Number(value.bestCorrect) || 0, rounds: Number(value.rounds) || 0 };
  } catch { return { bestScore: 0, bestCorrect: 0, rounds: 0 }; }
}

export function saveLocalRecord(userId: number | string | null | undefined, summary: RoundSummary, storage?: Pick<Storage, "getItem" | "setItem">): LocalRecord {
  const previous = readLocalRecord(userId, storage);
  const next = { bestScore: Math.max(previous.bestScore, summary.score), bestCorrect: Math.max(previous.bestCorrect, summary.correct), rounds: previous.rounds + 1 };
  try { (storage ?? (typeof window === "undefined" ? undefined : window.localStorage))?.setItem(protectedRecordKey(userId), JSON.stringify(next)); } catch { /* Storage may be unavailable; the round still completes. */ }
  return next;
}

export function scoreAnswer(current: number, correct: boolean, frozen: boolean): number {
  return frozen ? current : current + (correct ? 10 : -2);
}
