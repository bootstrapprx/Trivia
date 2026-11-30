import {
  createPool,
  type Pool,
  type PoolConnection,
  type ResultSetHeader,
  type RowDataPacket,
} from "mysql2/promise";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { ENV } from "./_core/env";

export const learningKindSchema = z.enum(["quiz", "mock"]);
export const answerSchema = z.object({
  questionId: z.number().int().positive(),
  selectedIndex: z.number().int().min(0).max(25),
});

export type LearningQuestion = {
  id: number;
  board: string;
  subject: string;
  topic: string;
  difficulty: string;
  prompt: string;
  options: string[];
};
type Answer = z.infer<typeof answerSchema>;
type QuestionRow = RowDataPacket & {
  id: number;
  board: string;
  subject: string | null;
  topic: string;
  difficulty: string;
  prompt: string;
  options: string;
  answerIndex: number;
  explanation: string;
};
type UserRow = RowDataPacket & { id: number };
type ProgressRow = RowDataPacket & {
  attemptCount: number | string;
  correctAnswers: number | string;
  totalAnswers: number | string;
};
type GamificationRow = RowDataPacket & {
  xp: number | string;
  level: number | string;
};

type AttemptSummary = {
  correct: number;
  total: number;
  subjectBreakdown: Record<string, { correct: number; total: number }>;
  incorrectQuestionIds: number[];
};

let pool: Pool | null = null;
function getLearningPool(): Pool {
  if (!ENV.databaseUrl) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message:
        "Mobile learning data is unavailable: DATABASE_URL is not configured.",
    });
  }
  if (!pool) pool = createPool(ENV.databaseUrl);
  return pool;
}

function readOptions(value: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "A Trivia question has invalid answer options.",
    });
  }
  if (
    !Array.isArray(parsed) ||
    parsed.length < 2 ||
    !parsed.every((option) => typeof option === "string")
  ) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "A Trivia question has invalid answer options.",
    });
  }
  return parsed;
}

function toPublicQuestion(row: QuestionRow): LearningQuestion {
  return {
    id: Number(row.id),
    board: row.board,
    subject: row.subject || row.topic,
    topic: row.topic,
    difficulty: row.difficulty,
    prompt: row.prompt,
    options: readOptions(row.options),
  };
}

function databaseError(error: unknown): never {
  if (error instanceof TRPCError) throw error;
  console.error(
    "[Mobile Learning] Shared Trivia learning database query failed",
  );
  throw new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message:
      "Trivia learning data is unavailable. Check that the mobile API DATABASE_URL points to the Trivia database containing imported questions and learner tables.",
  });
}

const questionSelect = `
  SELECT q.id, q.board, s.name AS subject, q.topic, q.difficulty,
         q.prompt, q.options, q.answerIndex, q.explanation
  FROM questions q
  LEFT JOIN subjects s ON s.id = q.subjectId
`;

export async function getQuestionSet(
  kind: "quiz" | "mock",
): Promise<LearningQuestion[]> {
  const limit = kind === "quiz" ? 5 : 20;
  try {
    const [rows] = await getLearningPool().query<QuestionRow[]>(
      `${questionSelect} ORDER BY RAND() LIMIT ?`,
      [limit],
    );
    return rows.map(toPublicQuestion);
  } catch (error) {
    return databaseError(error);
  }
}

export async function getLearningSummary(openId: string) {
  try {
    const db = getLearningPool();
    const [users] = await db.query<UserRow[]>(
      "SELECT id FROM users WHERE openId = ? LIMIT 1",
      [openId],
    );
    const user = users[0];
    if (!user) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message:
          "Your Trivia account is not present in the learning database. The mobile API must use the same Trivia database as the web portal.",
      });
    }
    const [progressRows] = await db.query<ProgressRow[]>(
      `SELECT COUNT(*) AS attemptCount,
              COALESCE(SUM(correct), 0) AS correctAnswers,
              COALESCE(SUM(total), 0) AS totalAnswers
       FROM attempts WHERE userId = ?`,
      [user.id],
    );
    const [gamificationRows] = await db.query<GamificationRow[]>(
      "SELECT xp, level FROM gamification_profiles WHERE userId = ? LIMIT 1",
      [user.id],
    );
    const progress = progressRows[0];
    const totalAnswers = Number(progress?.totalAnswers ?? 0);
    const correctAnswers = Number(progress?.correctAnswers ?? 0);
    return {
      attemptCount: Number(progress?.attemptCount ?? 0),
      correctAnswers,
      totalAnswers,
      accuracyPercent: totalAnswers
        ? Math.round((correctAnswers / totalAnswers) * 100)
        : 0,
      xp: Number(gamificationRows[0]?.xp ?? 0),
      level: Number(gamificationRows[0]?.level ?? 1),
    };
  } catch (error) {
    return databaseError(error);
  }
}

export async function checkAnswer(questionId: number, selectedIndex: number) {
  try {
    const [rows] = await getLearningPool().query<QuestionRow[]>(
      `${questionSelect} WHERE q.id = ? LIMIT 1`,
      [questionId],
    );
    const question = rows[0];
    if (!question) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "This Trivia question is no longer available.",
      });
    }
    const options = readOptions(question.options);
    if (selectedIndex >= options.length) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "The selected option is not valid for this question.",
      });
    }
    return {
      questionId: Number(question.id),
      selectedIndex,
      correct: selectedIndex === Number(question.answerIndex),
      correctIndex: Number(question.answerIndex),
      explanation: question.explanation,
    };
  } catch (error) {
    return databaseError(error);
  }
}

export function summarizeVerifiedAnswers(
  rows: Array<Pick<QuestionRow, "id" | "subject" | "topic" | "answerIndex">>,
  answers: Answer[],
): AttemptSummary {
  const subjectBreakdown: AttemptSummary["subjectBreakdown"] = {};
  const incorrectQuestionIds: number[] = [];
  let correct = 0;
  for (const answer of answers) {
    const question = rows.find((row) => Number(row.id) === answer.questionId);
    if (!question) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "One or more questions are no longer available.",
      });
    }
    const subject = question.subject || question.topic;
    const bucket = subjectBreakdown[subject] ?? { correct: 0, total: 0 };
    bucket.total += 1;
    if (answer.selectedIndex === Number(question.answerIndex)) {
      bucket.correct += 1;
      correct += 1;
    } else {
      incorrectQuestionIds.push(Number(question.id));
    }
    subjectBreakdown[subject] = bucket;
  }
  return {
    correct,
    total: answers.length,
    subjectBreakdown,
    incorrectQuestionIds,
  };
}

export async function submitAttempt(
  openId: string,
  kind: "quiz" | "mock",
  answers: Answer[],
) {
  const questionIds = answers.map((answer) => answer.questionId);
  if (new Set(questionIds).size !== questionIds.length) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "The submitted attempt contains duplicate questions.",
    });
  }
  const db = getLearningPool();
  let connection: PoolConnection | null = null;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [userRows] = await connection.execute<UserRow[]>(
      "SELECT id FROM users WHERE openId = ? LIMIT 1",
      [openId],
    );
    const user = userRows[0];
    if (!user) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message:
          "Your Trivia account is not present in the learning database. The mobile API must use the same Trivia database as the web portal.",
      });
    }
    const [questionRows] = await connection.query<QuestionRow[]>(
      `${questionSelect} WHERE q.id IN (?)`,
      [questionIds],
    );
    const summary = summarizeVerifiedAnswers(questionRows, answers);
    const title = kind === "quiz" ? "Quiz rápido" : "Simulado de prática";
    const [inserted] = await connection.execute<ResultSetHeader>(
      `INSERT INTO attempts
        (userId, title, layer, correct, total, minutes, subjectBreakdown, incorrectQuestionIds)
       VALUES (?, ?, 'trivia', ?, ?, 0, ?, ?)`,
      [
        user.id,
        title,
        summary.correct,
        summary.total,
        JSON.stringify(summary.subjectBreakdown),
        summary.incorrectQuestionIds.length
          ? JSON.stringify(summary.incorrectQuestionIds)
          : null,
      ],
    );
    if (summary.incorrectQuestionIds.length) {
      const [existingRows] = await connection.query<RowDataPacket[]>(
        `SELECT questionId FROM review_items
         WHERE userId = ? AND status = 'open' AND questionId IN (?)`,
        [user.id, summary.incorrectQuestionIds],
      );
      const existingIds = new Set(
        existingRows.map((row) => Number(row.questionId)),
      );
      const missingIds = summary.incorrectQuestionIds.filter(
        (id) => !existingIds.has(id),
      );
      if (missingIds.length) {
        const placeholders = missingIds.map(() => "(?, ?, 'open')").join(", ");
        await connection.execute(
          `INSERT INTO review_items (userId, questionId, status) VALUES ${placeholders}`,
          missingIds.flatMap((id) => [user.id, id]),
        );
      }
    }
    await connection.commit();
    return {
      id: Number(inserted.insertId),
      title,
      layer: "trivia" as const,
      ...summary,
      minutes: 0,
    };
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch {
        // Preserve the original connection or transaction error.
      }
    }
    return databaseError(error);
  } finally {
    connection?.release();
  }
}
