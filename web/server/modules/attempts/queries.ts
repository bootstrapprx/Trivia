import { and, desc, eq, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import {
  attempts,
  questions,
  reviewItems,
  subjects,
} from "../../../drizzle/schema";
import { getDb, type LearningLayer } from "../../_core/db";
import {
  layerDifficulty,
  layerMinQuestions,
} from "../../../shared/learningLayers";
import { requireUnlockedLayer } from "../layers/queries";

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
  layer: LearningLayer = "trivia",
  layerAssessment = false
) {
  await requireUnlockedLayer(layer, userId);
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message:
        "Trivia attempt history is unavailable because the database is not configured.",
    });
  }
  return db.transaction(async tx => {
    const [result] = await tx.insert(attempts).values({
      userId,
      title,
      layer,
      layerAssessment: Number(layerAssessment),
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
      await tx
        .insert(reviewItems)
        .values(
          incorrectQuestionIds.map(questionId => ({
            userId,
            questionId,
            status: "open" as const,
          }))
        );
    }
    const [row] = await tx
      .select()
      .from(attempts)
      .where(eq(attempts.id, Number(result.insertId)))
      .limit(1);
    return row;
  });
}

type ExamAnswer = { questionId: number; option: number | null };
type ExamQuestion = {
  id: number;
  options: string;
  answerIndex: number;
  difficulty: string;
  subject: string | null;
};

export function gradeExam(
  layer: LearningLayer,
  answers: ExamAnswer[],
  rows: ExamQuestion[]
) {
  const byId = new Map(rows.map(row => [row.id, row]));
  const questionIds = new Set(answers.map(answer => answer.questionId));
  if (
    questionIds.size !== answers.length ||
    answers.some(answer => !byId.has(answer.questionId))
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "O simulado precisa usar questões distintas e disponíveis no banco.",
    });
  }

  let correct = 0;
  const incorrectQuestionIds: number[] = [];
  const subjectBreakdown: Record<string, { correct: number; total: number }> =
    Object.create(null);
  for (const { questionId, option } of answers) {
    const question = byId.get(questionId)!;
    let options: unknown;
    try {
      options = JSON.parse(question.options);
    } catch {
      /* Invalid bank entry. */
    }
    if (
      !Array.isArray(options) ||
      options.length < 2 ||
      question.answerIndex < 0 ||
      question.answerIndex >= options.length ||
      (option !== null && (option < 0 || option >= options.length))
    ) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message:
          "Há uma questão ou alternativa inválida neste simulado. Inicie um novo simulado.",
      });
    }
    const subject = (subjectBreakdown[
      question.subject ?? "Conhecimentos gerais"
    ] ??= { correct: 0, total: 0 });
    subject.total++;
    if (option === question.answerIndex) {
      correct++;
      subject.correct++;
    } else {
      incorrectQuestionIds.push(questionId);
    }
  }
  const layerAssessment =
    answers.length >= layerMinQuestions &&
    answers.every(
      answer =>
        answer.option !== null &&
        byId.get(answer.questionId)?.difficulty === layerDifficulty[layer]
    );
  return {
    correct,
    total: answers.length,
    subjectBreakdown,
    incorrectQuestionIds,
    layerAssessment,
  };
}

export async function submitExam(
  userId: number,
  title: string,
  layer: LearningLayer,
  minutes: number,
  answers: ExamAnswer[]
) {
  const db = await getDb();
  if (!db)
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Banco de questões indisponível.",
    });
  const rows = await db
    .select({
      id: questions.id,
      options: questions.options,
      answerIndex: questions.answerIndex,
      difficulty: questions.difficulty,
      subject: subjects.name,
    })
    .from(questions)
    .leftJoin(subjects, eq(questions.subjectId, subjects.id))
    .where(
      inArray(
        questions.id,
        answers.map(answer => answer.questionId)
      )
    );
  const grade = gradeExam(layer, answers, rows);
  return recordAttempt(
    userId,
    title,
    grade.correct,
    grade.total,
    minutes,
    grade.subjectBreakdown,
    grade.incorrectQuestionIds,
    layer,
    grade.layerAssessment
  );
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
