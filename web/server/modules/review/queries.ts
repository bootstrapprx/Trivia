import { and, asc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { questions, reviewItems } from "../../../drizzle/schema";
import { getDb } from "../../_core/db";

async function requireReviewDb() {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message:
        "Review storage is unavailable because the database is not configured.",
    });
  }
  return db;
}

export function deduplicateReviewItems<T extends { questionId: number }>(
  rows: T[]
) {
  const seen = new Set<number>();
  return rows.filter(row => {
    if (seen.has(row.questionId)) return false;
    seen.add(row.questionId);
    return true;
  });
}

export async function addReviewItem(userId: number, questionId: number) {
  const db = await requireReviewDb();
  const question = await db
    .select({ id: questions.id })
    .from(questions)
    .where(eq(questions.id, questionId))
    .limit(1);
  if (!question[0]) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Question not found." });
  }

  const existing = await db
    .select({ id: reviewItems.id })
    .from(reviewItems)
    .where(
      and(
        eq(reviewItems.userId, userId),
        eq(reviewItems.questionId, questionId),
        eq(reviewItems.status, "open")
      )
    )
    .limit(1);
  if (!existing[0]) {
    await db.insert(reviewItems).values({ userId, questionId, status: "open" });
  }
  return { questionId };
}

export async function listReviewItems(userId: number) {
  const db = await requireReviewDb();
  const rows = await db
    .select({
      id: reviewItems.id,
      questionId: reviewItems.questionId,
      status: reviewItems.status,
      topic: questions.topic,
      difficulty: questions.difficulty,
      explanation: questions.explanation,
      prompt: questions.prompt,
      options: questions.options,
      board: questions.board,
      subjectId: questions.subjectId,
    })
    .from(reviewItems)
    .innerJoin(questions, eq(questions.id, reviewItems.questionId))
    .where(and(eq(reviewItems.userId, userId), eq(reviewItems.status, "open")))
    .orderBy(asc(reviewItems.createdAt));

  return deduplicateReviewItems(rows);
}

export async function completeReviewItems(userId: number, questionId: number) {
  const db = await requireReviewDb();
  await db
    .update(reviewItems)
    .set({ status: "done" })
    .where(
      and(
        eq(reviewItems.userId, userId),
        eq(reviewItems.questionId, questionId),
        eq(reviewItems.status, "open")
      )
    );
  return { questionId, status: "done" as const };
}
