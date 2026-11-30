import { and, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { attempts, reviewItems } from "../../../drizzle/schema";
import { getDb, type LearningLayer } from "../../_core/db";

export function aggregateSubjectBreakdown(
  rows: Array<{ subjectBreakdown: string | null }>
) {
  const result: Record<string, { correct: number; total: number }> = {};
  for (const row of rows) {
    if (!row.subjectBreakdown) continue;
    try {
      const breakdown = JSON.parse(row.subjectBreakdown) as Record<
        string,
        { correct: number; total: number }
      >;
      for (const [subject, value] of Object.entries(breakdown)) {
        result[subject] = {
          correct: (result[subject]?.correct || 0) + value.correct,
          total: (result[subject]?.total || 0) + value.total,
        };
      }
    } catch {
      /* ignore malformed legacy metadata */
    }
  }
  return result;
}

export async function recordAttempt(
  userId: number,
  title: string,
  correct: number,
  total: number,
  minutes: number,
  subjectBreakdown?: Record<string, { correct: number; total: number }>,
  incorrectQuestionIds: number[] = [],
  layer: LearningLayer = "trivia"
) {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message:
        "Trivia attempt history is unavailable because the database is not configured.",
    });
  }
  const result = await db.insert(attempts).values({
    userId,
    title,
    layer,
    correct,
    total,
    minutes,
    subjectBreakdown: subjectBreakdown
      ? JSON.stringify(subjectBreakdown)
      : null,
    incorrectQuestionIds: incorrectQuestionIds.length
      ? JSON.stringify(incorrectQuestionIds)
      : null,
  });
  if (incorrectQuestionIds.length) {
    for (const questionId of incorrectQuestionIds) {
      await db
        .insert(reviewItems)
        .values({ userId, questionId, status: "open" });
    }
  }
  const rows = await db
    .select()
    .from(attempts)
    .where(eq(attempts.id, Number(result[0].insertId)))
    .limit(1);
  return rows[0];
}

export async function listAttempts(userId: number, layer?: LearningLayer) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(attempts)
    .where(
      layer
        ? and(eq(attempts.userId, userId), eq(attempts.layer, layer))
        : eq(attempts.userId, userId)
    )
    .orderBy(desc(attempts.createdAt));
}
