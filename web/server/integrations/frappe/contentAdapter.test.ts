import { describe, expect, it } from "vitest";
import { normalizeContent, parseContentPayload } from "./contentAdapter";

describe("content adapter", () => {
  it("parses JSON and normalizes questions, tracks and courses", () => {
    const result = normalizeContent(
      parseContentPayload(
        JSON.stringify({
          subjects: [{ name: "Direito Constitucional" }],
          courses: [
            {
              name: "Rota TCU",
              exam: "CEBRASPE",
              modules: [
                {
                  name: "Organização do Estado",
                  subject: "Direito Constitucional",
                  body: "<p>Conteúdo oficial da aula.</p>",
                },
              ],
            },
          ],
          questions: [
            {
              board: "CEBRASPE",
              subject: "Direito Constitucional",
              prompt: "Qual é a forma de Estado?",
              options: ["Federação", "Confederação"],
              answerIndex: 0,
            },
          ],
        }),
        "json"
      )
    );
    expect(result.subjects[0].slug).toBe("direito-constitucional");
    expect(result.tracks[0].modules?.[0].title).toBe("Organização do Estado");
    expect(result.tracks[0].modules?.[0].content).toBe(
      "<p>Conteúdo oficial da aula.</p>"
    );
    expect(result.questions[0].options).toHaveLength(2);
  });
  it("parses YAML and maps Portuguese aliases", () => {
    const result = normalizeContent(
      parseContentPayload(
        "questions:\n  - banca: FGV\n    disciplina: Português\n    enunciado: Escolha a alternativa correta.\n    alternativas: [A, B]\n    nivel: avançada\n    correctIndex: 1\n",
        "yaml"
      )
    );
    expect(result.questions[0].board).toBe("FGV");
    expect(result.questions[0].difficulty).toBe("Avançada");
    expect(result.questions[0].answerIndex).toBe(1);
  });
  it("normalizes Frappe LMS option fields and Trivia metadata", () => {
    const result = normalizeContent({
      questions: [
        {
          name: "LMS-Q-9",
          trivia_board: "FGV",
          trivia_subject: "Direito Administrativo",
          trivia_topic: "Atos administrativos",
          trivia_difficulty: "intermediária",
          trivia_prompt: "Qual alternativa está correta?",
          option_1: "Alternativa A",
          option_2: "Alternativa B",
          option_3: "Alternativa C",
          is_correct_1: 0,
          is_correct_2: 1,
          is_correct_3: 0,
          explanation_1: "A não.",
          explanation_2: "B é correta porque atende à regra.",
          explanation_3: "C não.",
          trivia_license: "CC BY-SA",
        },
      ],
    });
    expect(result.questions[0]).toMatchObject({
      board: "FGV",
      subject: "Direito Administrativo",
      topic: "Atos administrativos",
      difficulty: "Intermediária",
      options: ["Alternativa A", "Alternativa B", "Alternativa C"],
      answerIndex: 1,
      explanation: "A não. B é correta porque atende à regra. C não.",
      source: "CC BY-SA",
      sourceId: "LMS-Q-9",
    });
  });
  it("accepts object-shaped options while retaining a zero-based answer index", () => {
    const result = normalizeContent({
      questions: [
        {
          question: "Escolha",
          options: { a: "Primeira", b: "Segunda" },
          answerIndex: 1,
          explanation: "Explicação.",
          source: "Catálogo aberto",
        },
      ],
    });
    expect(result.questions[0].options).toEqual(["Primeira", "Segunda"]);
    expect(result.questions[0].answerIndex).toBe(1);
    expect(result.questions[0].source).toBe("Catálogo aberto");
  });
  it("does not invent a duration when the lesson source omits one", () => {
    const result = normalizeContent({
      tracks: [
        {
          title: "Curso real",
          modules: [
            { title: "Duração ausente" },
            { title: "Duração publicada", minutes: 42 },
          ],
        },
      ],
    });
    expect(result.tracks[0].modules?.[0].durationMinutes).toBe(0);
    expect(result.tracks[0].modules?.[1].durationMinutes).toBe(42);
  });
  it("normalizes materials and study guides from kodoo.online", () => {
    const result = normalizeContent({
      materials: [
        {
          title: "Apostila Controle Externo",
          subject: "Controle Externo",
          layer: "180",
          kind: "apostila",
          description: "Guia aprovado pelo revisor.",
          url: "https://kodoo.online/files/controle-externo.pdf",
          source: "frappe-lms",
          sourceId: "REC-001:180:v2",
        },
      ],
    });
    expect(result.materials).toHaveLength(1);
    expect(result.materials?.[0].layer).toBe("180");
    expect(result.materials?.[0].sourceId).toBe("REC-001:180:v2");
  });
});

it("normalizes course depth separately from portal layer without exposing methodology", () => {
  const result = normalizeContent({
    tracks: [
      {
        title: "Controle",
        source: "frappe-lms",
        sourceId: "LMS-1",
        layer: "360",
        courseDepth: "mais",
        courseThemeId: "T-1",
        courseThemeTitle: "Controle externo",
        courseMethodology: "internal",
      },
      {
        title: "Curso antigo",
        source: "frappe-lms",
        sourceId: "LMS-2",
        layer: "360",
        courseDepth: "outro",
      },
    ],
  });
  expect(result.tracks[0]).toMatchObject({
    sourceId: "LMS-1",
    layer: "trivia",
    courseDepth: "mais",
    courseThemeId: "T-1",
    courseThemeTitle: "Controle externo",
  });
  expect(result.tracks[0]).not.toHaveProperty("courseMethodology");
  expect(result.tracks[1].courseDepth).toBeUndefined();
  expect(result.tracks[1].layer).toBe("360");
});
