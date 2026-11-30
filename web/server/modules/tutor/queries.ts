import { aggregateSubjectBreakdown, listAttempts } from "../attempts/queries";

export async function getTutorContext(userId: number) {
  const rows = await listAttempts(userId);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const correct = rows.reduce((sum, row) => sum + row.correct, 0);
  const subjectTotals = aggregateSubjectBreakdown(rows);
  const weakest = Object.entries(subjectTotals).sort(
    (a, b) =>
      a[1].correct / Math.max(1, a[1].total) -
      b[1].correct / Math.max(1, b[1].total)
  )[0];
  return {
    attempts: rows.length,
    average: total ? Math.round((correct / total) * 100) : 0,
    weakestSubject: weakest?.[0] || "Direito Constitucional",
    subjectBreakdown: subjectTotals,
  };
}
