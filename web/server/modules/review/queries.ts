import { and, asc, eq } from "drizzle-orm";
import { questions, reviewItems } from "../../../drizzle/schema";
import { getDb } from "../../_core/db";

export async function addReviewItem(userId: number, questionId: number) {
  const db = await getDb();
  if (!db) return;
  await db.insert(reviewItems).values({ userId, questionId, status: "open" });
}

export async function listReviewItems(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: reviewItems.id,
      questionId: reviewItems.questionId,
      status: reviewItems.status,
      topic: questions.topic,
      difficulty: questions.difficulty,
      explanation: questions.explanation,
    })
    .from(reviewItems)
    .innerJoin(questions, eq(questions.id, reviewItems.questionId))
    .where(and(eq(reviewItems.userId, userId), eq(reviewItems.status, "open")))
    .orderBy(asc(reviewItems.createdAt));
}
