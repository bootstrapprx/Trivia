import { describe, expect, it } from "vitest";
import { buildTutorMessages } from "./prompt";

describe("buildTutorMessages", () => {
  it("includes the student's question and exam-preparation context", () => {
    const messages = buildTutorMessages(
      "Qual a diferença entre competência privativa e concorrente?"
    );
    expect(messages).toHaveLength(2);
    expect(messages[0]?.role).toBe("system");
    expect(messages[0]?.content).toContain("concursos públicos");
    expect(messages[1]?.content).toContain(
      "competência privativa e concorrente"
    );
    expect(messages[1]?.content).toContain("trilha TCU");
  });
});
