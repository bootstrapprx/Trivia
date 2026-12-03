import { describe, expect, it } from "vitest";
import { gradeExam } from "./queries";

const questions = Array.from({ length: 10 }, (_, index) => ({
  id: index + 1,
  options: '["A","B"]',
  answerIndex: 1,
  difficulty: "Básica",
  subject: "Português",
}));
const answers = questions.map((question, index) => ({
  questionId: question.id,
  option: index < 7 ? 1 : 0,
}));

describe("layer assessment", () => {
  it("scores the answers from the question bank", () => {
    expect(gradeExam("trivia", answers, questions)).toMatchObject({
      layerAssessment: true,
      correct: 7,
      total: 10,
      incorrectQuestionIds: [8, 9, 10],
    });
  });

  it("keeps short, incomplete and different-difficulty exams in practice history", () => {
    expect(
      gradeExam("trivia", answers.slice(0, 9), questions).layerAssessment
    ).toBe(false);
    expect(gradeExam("180", answers, questions).layerAssessment).toBe(false);
    const partial = [...answers.slice(0, 9), { questionId: 10, option: null }];
    expect(gradeExam("trivia", partial, questions).layerAssessment).toBe(false);
  });

  it("rejects repeats, missing questions and invalid alternatives", () => {
    expect(() =>
      gradeExam("trivia", [...answers, answers[0]], questions)
    ).toThrow("distintas");
    expect(() => gradeExam("trivia", answers, questions.slice(0, 9))).toThrow(
      "disponíveis"
    );
    expect(() =>
      gradeExam("trivia", [{ questionId: 1, option: 2 }], questions)
    ).toThrow("inválida");
  });
});
