import { desc, eq, inArray } from "drizzle-orm";
import {
  attempts,
  questionComments,
  questions,
  subjects,
  users,
} from "../../../drizzle/schema";
import { getDb, type LearningLayer } from "../../_core/db";
import { aggregateSubjectBreakdown } from "../attempts/queries";
import { getCatalogCounts } from "../content/queries";
import { calculateLayerReadiness } from "../layers/queries";

export async function getProfessorDashboardStats() {
  const db = await getDb();
  if (!db) {
    return {
      totalStudents: 0,
      activeStudents7d: 0,
      totalProfessors: 0,
      totalAttempts: 0,
      averageAccuracy: 0,
      layerReadiness: { trivia: 0, "180": 0, "360": 0 } as Record<
        LearningLayer,
        number
      >,
      subjectPerformance: [] as Array<{
        name: string;
        accuracy: number;
        totalQuestions: number;
      }>,
      hardestQuestions: [] as Array<{
        id: number;
        topic: string;
        subject: string;
        board: string;
        difficulty: string;
        errors: number;
      }>,
      recentStudentComments: [] as Array<{
        id: number;
        questionId: number;
        topic: string;
        author: string;
        body: string;
        isPinned: number;
        createdAt: Date;
      }>,
      catalog: { courses: 0, modules: 0, questions: 0, materials: 0 },
    };
  }

  const allUsers = await db
    .select({
      id: users.id,
      role: users.role,
      lastSignedIn: users.lastSignedIn,
    })
    .from(users);
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const students = allUsers.filter(u => u.role === "user");
  const activeStudents7d = students.filter(
    u => new Date(u.lastSignedIn).getTime() >= sevenDaysAgo
  ).length;
  const totalProfessors = allUsers.filter(
    u => u.role === "professor" || u.role === "admin"
  ).length;

  const attemptRows = await db
    .select()
    .from(attempts)
    .orderBy(desc(attempts.createdAt))
    .limit(500);
  const totalQuestionsAnswered = attemptRows.reduce(
    (sum, r) => sum + r.total,
    0
  );
  const totalCorrect = attemptRows.reduce((sum, r) => sum + r.correct, 0);
  const averageAccuracy = totalQuestionsAnswered
    ? Math.round((totalCorrect / totalQuestionsAnswered) * 100)
    : 0;
  const assessmentsByStudent = new Map<number, typeof attemptRows>();
  for (const row of attemptRows) {
    if (row.layerAssessment !== 1) continue;
    const existing = assessmentsByStudent.get(row.userId);
    if (existing) existing.push(row);
    else assessmentsByStudent.set(row.userId, [row]);
  }
  const layerReadiness = calculateLayerReadiness([]);
  const readinessByStudent = Array.from(assessmentsByStudent.values()).map(
    rows => ({
      layers: new Set(rows.map(row => row.layer)),
      readiness: calculateLayerReadiness(rows),
    })
  );
  for (const layer of ["trivia", "180", "360"] as const) {
    const assessed = readinessByStudent.filter(student =>
      student.layers.has(layer)
    );
    if (assessed.length) {
      layerReadiness[layer] = Math.round(
        assessed.reduce((sum, student) => sum + student.readiness[layer], 0) /
          assessed.length
      );
    }
  }

  const subjectMap = aggregateSubjectBreakdown(attemptRows);
  const subjectPerformance = Object.entries(subjectMap)
    .map(([name, val]) => ({
      name,
      accuracy: val.total ? Math.round((val.correct / val.total) * 100) : 0,
      totalQuestions: val.total,
    }))
    .sort((a, b) => a.accuracy - b.accuracy);

  const errorCountByQuestion = new Map<number, number>();
  for (const row of attemptRows) {
    if (!row.incorrectQuestionIds) continue;
    try {
      const ids = JSON.parse(row.incorrectQuestionIds) as unknown[];
      for (const rawId of ids) {
        const qId = Number(rawId);
        if (Number.isInteger(qId) && qId > 0) {
          errorCountByQuestion.set(
            qId,
            (errorCountByQuestion.get(qId) || 0) + 1
          );
        }
      }
    } catch {
      // Ignora JSON legado inválido
    }
  }

  const topQuestionIds = Array.from(errorCountByQuestion.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id]) => id);

  let hardestQuestions: Array<{
    id: number;
    topic: string;
    subject: string;
    board: string;
    difficulty: string;
    errors: number;
  }> = [];
  if (topQuestionIds.length) {
    const qRows = await db
      .select({
        id: questions.id,
        topic: questions.topic,
        board: questions.board,
        difficulty: questions.difficulty,
        subject: subjects.name,
      })
      .from(questions)
      .leftJoin(subjects, eq(subjects.id, questions.subjectId))
      .where(inArray(questions.id, topQuestionIds));
    hardestQuestions = topQuestionIds
      .map(id => {
        const found = qRows.find(r => r.id === id);
        return found
          ? {
              id: found.id,
              topic: found.topic,
              subject: found.subject || "Disciplina",
              board: found.board,
              difficulty: found.difficulty,
              errors: errorCountByQuestion.get(id) || 0,
            }
          : null;
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }

  const recentCommentsRaw = await db
    .select({
      id: questionComments.id,
      questionId: questionComments.questionId,
      topic: questions.topic,
      author: users.name,
      body: questionComments.body,
      isPinned: questionComments.isPinned,
      createdAt: questionComments.createdAt,
    })
    .from(questionComments)
    .innerJoin(questions, eq(questions.id, questionComments.questionId))
    .leftJoin(users, eq(users.id, questionComments.userId))
    .orderBy(desc(questionComments.createdAt))
    .limit(6);

  const recentStudentComments = recentCommentsRaw.map(row => ({
    ...row,
    author: row.author || "Aluno Trivia",
  }));

  const catalog = await getCatalogCounts();

  return {
    totalStudents: students.length,
    activeStudents7d,
    totalProfessors,
    totalAttempts: attemptRows.length,
    averageAccuracy,
    layerReadiness,
    subjectPerformance,
    hardestQuestions,
    recentStudentComments,
    catalog,
  };
}
