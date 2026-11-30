import { and, asc, desc, eq, inArray } from "drizzle-orm";
import {
  type Question,
  questionComments,
  questions,
  subjects,
  users,
} from "../../../drizzle/schema";
import { getDb } from "../../_core/db";

export async function listQuestions(subjectId?: number): Promise<Question[]> {
  const db = await getDb();
  if (!db) return [];
  const query = db.select().from(questions);
  return subjectId
    ? query.where(eq(questions.subjectId, subjectId)).orderBy(asc(questions.id))
    : query.orderBy(asc(questions.id));
}

export async function generateExamQuestions(
  board: string,
  subjectNames: string[],
  difficulty?: "Básica" | "Intermediária" | "Avançada"
) {
  const db = await getDb();
  if (!db) return [];
  const subjectRows = subjectNames.length
    ? await db
        .select()
        .from(subjects)
        .where(inArray(subjects.name, subjectNames))
    : [];
  if (subjectNames.length && subjectRows.length === 0) return [];
  const filters = [eq(questions.board, board)];
  if (subjectRows.length) {
    filters.push(
      inArray(
        questions.subjectId,
        subjectRows.map(row => row.id)
      )
    );
  }
  if (difficulty) filters.push(eq(questions.difficulty, difficulty));
  return db
    .select()
    .from(questions)
    .where(and(...filters))
    .orderBy(asc(questions.id))
    .limit(50);
}

export async function listComments(questionId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: questionComments.id,
      userId: questionComments.userId,
      questionId: questionComments.questionId,
      body: questionComments.body,
      isPinned: questionComments.isPinned,
      createdAt: questionComments.createdAt,
      author: users.name,
      authorRole: users.role,
    })
    .from(questionComments)
    .leftJoin(users, eq(users.id, questionComments.userId))
    .where(eq(questionComments.questionId, questionId))
    .orderBy(desc(questionComments.isPinned), asc(questionComments.createdAt));
}

export async function addComment(
  userId: number,
  questionId: number,
  body: string
) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .insert(questionComments)
    .values({ userId, questionId, body });
  const rows = await db
    .select()
    .from(questionComments)
    .where(eq(questionComments.id, Number(result[0].insertId)))
    .limit(1);
  return rows[0];
}

export async function setQuestionCommentPinned(
  commentId: number,
  pinned: boolean
) {
  const db = await getDb();
  if (!db) return { success: false };
  await db
    .update(questionComments)
    .set({ isPinned: pinned ? 1 : 0 })
    .where(eq(questionComments.id, commentId));
  return { success: true, commentId, isPinned: pinned };
}
