import { afterEach, describe, expect, it, vi } from "vitest";
import { ENV } from "../../_core/env";
import { fetchTriviaFromFrappe } from "./client";

describe("Frappe LMS fallback", () => {
  const originalBaseUrl = ENV.frappeLmsBaseUrl;
  const originalApiKey = ENV.frappeLmsApiKey;
  const originalApiSecret = ENV.frappeLmsApiSecret;

  afterEach(() => {
    ENV.frappeLmsBaseUrl = originalBaseUrl;
    ENV.frappeLmsApiKey = originalApiKey;
    ENV.frappeLmsApiSecret = originalApiSecret;
    vi.unstubAllGlobals();
  });

  it("imports questions through REST when catalog method is unavailable", async () => {
    ENV.frappeLmsBaseUrl = "https://kodoo.example";
    ENV.frappeLmsApiKey = "api-key";
    ENV.frappeLmsApiSecret = "api-secret";

    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes("/api/method/trivia_sync.api.export_trivia_catalog")) {
        return { ok: false, status: 404 };
      }
      if (url.includes("/api/resource/LMS%20Course")) {
        return { ok: true, status: 200, json: async () => ({ data: [] }) };
      }
      if (url.includes("/api/resource/LMS%20Question")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: [
              {
                name: "LMS-Q-9",
                question: "Qual alternativa está correta?",
                type: "Choices",
                option_1: "Alternativa A",
                option_2: "Alternativa B",
                is_correct_1: 0,
                is_correct_2: 1,
                explanation_2: "B é correta.",
              },
            ],
          }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchTriviaFromFrappe(10, 25);

    expect(result.questions).toEqual([
      expect.objectContaining({
        prompt: "Qual alternativa está correta?",
        options: ["Alternativa A", "Alternativa B"],
        answerIndex: 1,
        explanation: "B é correta.",
        source: "frappe-lms",
        sourceId: "LMS-Q-9",
      }),
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("reads theme metadata and only treats explicitly unpublished versions as hidden", async () => {
    ENV.frappeLmsBaseUrl = "https://kodoo.example";
    ENV.frappeLmsApiKey = "api-key";
    ENV.frappeLmsApiSecret = "api-secret";

    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = new URL(input);
      const ok = (data: unknown) => ({
        ok: true,
        json: async () => ({ data }),
      });
      if (url.pathname.startsWith("/api/method/"))
        return { ok: false, status: 404 };
      if (url.pathname === "/api/resource/LMS%20Course") {
        const filters = JSON.parse(url.searchParams.get("filters") ?? "[]");
        if (filters[0][2] === 1) return ok([{ name: "controle-180" }]);
        expect(filters).toEqual([
          ["published", "=", 0],
          ["trivia_course_theme", "is", "set"],
        ]);
        return ok([{ name: "controle-360" }]);
      }
      if (url.pathname === "/api/resource/LMS%20Course/controle-180")
        return ok({
          name: "controle-180",
          title: "Controle externo 180",
          trivia_course_theme: "THEME-1",
          trivia_course_theme_title: "Controle externo",
          trivia_course_depth: "180",
          trivia_course_methodology: "privada",
        });
      if (url.pathname === "/api/resource/LMS%20Question") return ok([]);
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchTriviaFromFrappe();

    expect(result.tracks).toEqual([
      {
        title: "Controle externo 180",
        exam: "Frappe LMS",
        layer: "trivia",
        description: "Conteúdo alimentado pelo Frappe LMS.",
        source: "frappe-lms",
        sourceId: "controle-180",
        courseThemeId: "THEME-1",
        courseThemeTitle: "Controle externo",
        courseDepth: "180",
        modules: [],
      },
    ]);
    expect(result.hiddenCourseSourceIds).toEqual(["controle-360"]);
  });
});
