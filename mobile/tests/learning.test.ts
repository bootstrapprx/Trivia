import { describe, expect, it } from "vitest";
import { summarizeVerifiedAnswers } from "../server/learning";

describe("verified mobile learning attempts", () => {
  it("calculates totals and incorrect IDs from database answer keys", () => {
    const result = summarizeVerifiedAnswers(
      [
        { id: 12, subject: "Matemática", topic: "Porcentagem", answerIndex: 2 },
        {
          id: 18,
          subject: "Língua Portuguesa",
          topic: "Crase",
          answerIndex: 0,
        },
        {
          id: 19,
          subject: "Língua Portuguesa",
          topic: "Concordância",
          answerIndex: 1,
        },
      ],
      [
        { questionId: 12, selectedIndex: 2 },
        { questionId: 18, selectedIndex: 3 },
        { questionId: 19, selectedIndex: 1 },
      ],
    );

    expect(result.correct).toBe(2);
    expect(result.total).toBe(3);
    expect(result.incorrectQuestionIds).toEqual([18]);
    expect(result.subjectBreakdown).toEqual({
      Matemática: { correct: 1, total: 1 },
      "Língua Portuguesa": { correct: 1, total: 2 },
    });
  });

  it("rejects a submitted question that is not present in the database result", () => {
    expect(() =>
      summarizeVerifiedAnswers([], [{ questionId: 404, selectedIndex: 0 }]),
    ).toThrow("One or more questions are no longer available.");
  });
});
