import { describe, expect, it } from "vitest";
import { aggregateSubjectBreakdown } from "../attempts/queries";
import { calculateContributionScore } from "../community/queries";
import {
  calculateLayerReadiness,
  getLayerProximity,
  getUnlockedLayers,
} from "../layers/queries";
import { buildTutorMessages } from "../tutor/prompt";
import {
  calculateGoalXp,
  calculateProgressPercent,
  shouldAwardGoalXp,
} from "./queries";

describe("study progress calculations", () => {
  it("calculates weekly completion as a capped percentage", () => {
    expect(calculateProgressPercent(200, 75)).toBe(38);
    expect(calculateProgressPercent(200, 250)).toBe(100);
    expect(calculateProgressPercent(0, 50)).toBe(0);
  });

  it("weights helpful community contributions", () => {
    expect(calculateContributionScore(10, 4)).toBe(38);
    expect(calculateContributionScore(-2, 4)).toBe(8);
    expect(calculateContributionScore(0, 0)).toBe(0);
  });

  it("aggregates persisted subject breakdowns and ignores malformed legacy rows", () => {
    expect(
      aggregateSubjectBreakdown([
        {
          subjectBreakdown: JSON.stringify({
            Constitucional: { correct: 7, total: 10 },
          }),
        },
        {
          subjectBreakdown: JSON.stringify({
            Constitucional: { correct: 3, total: 5 },
            Português: { correct: 4, total: 5 },
          }),
        },
        { subjectBreakdown: "not-json" },
      ])
    ).toEqual({
      Constitucional: { correct: 10, total: 15 },
      Português: { correct: 4, total: 5 },
    });
  });

  it("uses the best verified assessment and ignores isolated and historical attempts", () => {
    expect(
      calculateLayerReadiness([
        { layer: "trivia", correct: 1, total: 1, layerAssessment: 0 },
        { layer: "trivia", correct: 1, total: 1, layerAssessment: 1 },
        { layer: "trivia", correct: 9, total: 10, layerAssessment: 0 },
        { layer: "trivia", correct: 7, total: 10, layerAssessment: 1 },
        { layer: "trivia", correct: 2, total: 10, layerAssessment: 1 },
        { layer: "180", correct: 8, total: 10, layerAssessment: 1 },
      ])
    ).toEqual({ trivia: 70, "180": 80, "360": 0 });
  });

  it("requires learners to unlock the layers in order", () => {
    expect(getUnlockedLayers({ trivia: 69, "180": 90, "360": 90 })).toEqual([
      "trivia",
    ]);
    expect(getUnlockedLayers({ trivia: 70, "180": 69, "360": 0 })).toEqual([
      "trivia",
      "180",
    ]);
    expect(getUnlockedLayers({ trivia: 70, "180": 70, "360": 0 })).toEqual([
      "trivia",
      "180",
      "360",
    ]);
  });

  it("identifies the next layer when readiness is close to 70%", () => {
    expect(getLayerProximity({ "180": 0, trivia: 64, "360": 0 })).toEqual({
      layer: "trivia",
      points: 6,
      nextLayer: "180",
    });
    expect(getLayerProximity({ "180": 66, trivia: 70, "360": 0 })).toEqual({
      layer: "180",
      points: 4,
      nextLayer: "360",
    });
    expect(
      getLayerProximity({ "180": 40, trivia: 20, "360": 0 })
    ).toBeUndefined();
  });

  it("awards a meaningful XP floor for short activities", () => {
    expect(calculateGoalXp(5)).toBe(10);
    expect(calculateGoalXp(25)).toBe(10);
    expect(calculateGoalXp(60)).toBe(12);
  });

  it("awards goal XP only on the first completion transition", () => {
    expect(shouldAwardGoalXp(true, false)).toBe(true);
    expect(shouldAwardGoalXp(false, false)).toBe(false);
    expect(shouldAwardGoalXp(true, true)).toBe(false);
    expect(shouldAwardGoalXp(false, true)).toBe(false);
  });

  it("injects the student's persisted context into tutor messages", () => {
    const messages = buildTutorMessages("Onde devo insistir?", "Keity", {
      attempts: 4,
      average: 72,
      weakestSubject: "Português",
    });
    expect(messages[1]?.content).toContain("Keity");
    expect(messages[1]?.content).toContain("Média geral: 72%");
    expect(messages[1]?.content).toContain("Português");
  });
});
