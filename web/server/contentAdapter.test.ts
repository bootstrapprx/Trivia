import { describe, expect, it } from "vitest";
import { normalizeContent, parseContentPayload } from "./contentAdapter";

describe("content adapter", () => {
  it("parses JSON and normalizes questions, tracks and courses", () => {
    const result = normalizeContent(parseContentPayload(JSON.stringify({ subjects: [{ name: "Direito Constitucional" }], courses: [{ name: "Rota TCU", exam: "CEBRASPE", modules: [{ name: "Organização do Estado", subject: "Direito Constitucional" }] }], questions: [{ board: "CEBRASPE", subject: "Direito Constitucional", prompt: "Qual é a forma de Estado?", options: ["Federação", "Confederação"], answerIndex: 0 }] }), "json"));
    expect(result.subjects[0].slug).toBe("direito-constitucional");
    expect(result.tracks[0].modules?.[0].title).toBe("Organização do Estado");
    expect(result.questions[0].options).toHaveLength(2);
  });
  it("parses YAML and maps Portuguese aliases", () => {
    const result = normalizeContent(parseContentPayload("questions:\n  - banca: FGV\n    disciplina: Português\n    enunciado: Escolha a alternativa correta.\n    alternativas: [A, B]\n    nivel: avançada\n    correctIndex: 1\n", "yaml"));
    expect(result.questions[0].board).toBe("FGV");
    expect(result.questions[0].difficulty).toBe("Avançada");
    expect(result.questions[0].answerIndex).toBe(1);
  });
});
