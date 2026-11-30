import { describe, expect, it } from "vitest";
import { buildTutorMessages } from "./prompt";

describe("buildTutorMessages", () => {
  it("includes the student's question without inventing performance history", () => {
    const messages = buildTutorMessages(
      "Qual a diferença entre competência privativa e concorrente?"
    );
    expect(messages).toHaveLength(2);
    expect(messages[0]?.role).toBe("system");
    expect(messages[0]?.content).toContain("concursos públicos");
    expect(messages[1]?.content).toContain(
      "competência privativa e concorrente"
    );
    expect(messages[1]?.content).toContain("Tentativas salvas: 0");
    expect(messages[1]?.content).toContain("ainda sem dados");
    expect(messages[1]?.content).not.toContain("trilha TCU");
    expect(messages[1]?.content).not.toContain("Direito Constitucional");
  });

  it("adds real performance context when provided", () => {
    const messages = buildTutorMessages("Como melhoro?", "Ana", {
      attempts: 12,
      average: 75,
      weakestSubject: "Direito Administrativo",
    });
    expect(messages[1]?.content).toContain("Tentativas salvas: 12");
    expect(messages[1]?.content).toContain("Média geral: 75%");
    expect(messages[1]?.content).toContain("Direito Administrativo");
  });
});
