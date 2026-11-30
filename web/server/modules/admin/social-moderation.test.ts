import { describe, expect, it } from "vitest";
import { extractMentionTokens } from "../achievements/queries";
import { isDestructiveModerationDecision } from "./queries";

describe("social moderation", () => {
  it("keeps dismissed reports non-destructive", () => {
    expect(isDestructiveModerationDecision("dismissed")).toBe(false);
  });

  it("marks removed reports as destructive", () => {
    expect(isDestructiveModerationDecision("removed")).toBe(true);
  });

  it("extracts normalized mention tokens from comments", () => {
    expect(extractMentionTokens("Boa @Mariana e @joao.silva!")).toEqual([
      "mariana",
      "joao.silva",
    ]);
  });
});
