import { describe, expect, it } from "vitest";
import { deduplicateReviewItems } from "./queries";

describe("review items", () => {
  it("keeps the first open record for each question only", () => {
    const rows = [
      { id: 1, questionId: 12, topic: "Constituição" },
      { id: 2, questionId: 12, topic: "Constituição" },
      { id: 3, questionId: 48, topic: "Lógica" },
    ];

    expect(deduplicateReviewItems(rows)).toEqual([rows[0], rows[2]]);
  });
});
