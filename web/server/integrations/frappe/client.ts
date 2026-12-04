import { ENV } from "../../_core/env";
import {
  normalizeContent,
  normalizeCourseVersion,
  normalizeDurationMinutes,
  type NormalizedImport,
} from "./contentAdapter";

export type FrappeConnectionStatus = {
  configured: boolean;
  baseUrl: string | null;
  studioUrl: string;
  message: string;
};
type FrappeResponse<T> = { data: T };
type FrappeMethodResponse<T> = { message: T };
type FrappeCourse = {
  name: string;
  title: string;
  trivia_course_theme?: string | null;
  trivia_course_theme_title?: string | null;
  trivia_course_depth?: string | null;
  description?: string;
  short_introduction?: string;
  published?: number;
  category?: string;
  chapters?: Array<{ chapter: string }>;
};
type FrappeChapter = {
  name: string;
  title: string;
  course: string;
  lessons?: Array<{ lesson: string }>;
};
type FrappeLesson = {
  name: string;
  title: string;
  chapter: string;
  course: string;
  body?: string;
  content?: string;
  durationMinutes?: number | string;
  duration_minutes?: number | string;
  minutes?: number | string;
  youtube?: string;
  quiz_id?: string;
};
type FrappeQuestion = {
  name: string;
  question?: string;
  type?: string;
  option_1?: string;
  option_2?: string;
  option_3?: string;
  option_4?: string;
  option_5?: string;
  option_6?: string;
  option_7?: string;
  option_8?: string;
  option_9?: string;
  option_10?: string;
  is_correct_1?: number | boolean | string;
  is_correct_2?: number | boolean | string;
  is_correct_3?: number | boolean | string;
  is_correct_4?: number | boolean | string;
  is_correct_5?: number | boolean | string;
  is_correct_6?: number | boolean | string;
  is_correct_7?: number | boolean | string;
  is_correct_8?: number | boolean | string;
  is_correct_9?: number | boolean | string;
  is_correct_10?: number | boolean | string;
  explanation_1?: string;
  explanation_2?: string;
  explanation_3?: string;
  explanation_4?: string;
  explanation_5?: string;
  explanation_6?: string;
  explanation_7?: string;
  explanation_8?: string;
  explanation_9?: string;
  explanation_10?: string;
  trivia_banca?: string;
  trivia_materia?: string;
  trivia_assunto?: string;
  trivia_editorial_difficulty?: string;
  trivia_ai_difficulty_label?: string;
  trivia_general_explanation?: string;
  trivia_texto_apoio?: string;
  trivia_orgao?: string;
  trivia_specific_only?: number | boolean | string;
  supporting_text?: string;
  supportingText?: string;
};

const supportingPassagePattern =
  /<div\s+class=["'][^"']*trivia-supporting-passage[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*(?:<hr\s*\/?>)?\s*/i;

function stripHtmlToReadableText(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|blockquote|h[1-6])>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitEmbeddedSupportingText(rawQuestion: string): {
  supportingText?: string;
  prompt: string;
} {
  const match = rawQuestion.match(supportingPassagePattern);
  if (!match) return { prompt: rawQuestion };
  const extracted = stripHtmlToReadableText(match[1])
    .replace(/^Texto de apoio\s*/i, "")
    .trim();
  const prompt = rawQuestion.replace(supportingPassagePattern, "").trim();
  return {
    supportingText: extracted || undefined,
    prompt: prompt || rawQuestion,
  };
}

const questionFields = [
  "name",
  "question",
  "type",
  ...Array.from({ length: 10 }, (_, index) => `option_${index + 1}`),
  ...Array.from({ length: 10 }, (_, index) => `is_correct_${index + 1}`),
  ...Array.from({ length: 10 }, (_, index) => `explanation_${index + 1}`),
];

function baseUrl() {
  return ENV.frappeLmsBaseUrl.replace(/\/$/, "");
}
function authHeaders(): Record<string, string> {
  return ENV.frappeLmsApiKey && ENV.frappeLmsApiSecret
    ? {
        Authorization: `token ${ENV.frappeLmsApiKey}:${ENV.frappeLmsApiSecret}`,
      }
    : {};
}
function assertConfigured() {
  if (!baseUrl()) throw new Error("FRAPPE_LMS_BASE_URL não configurada.");
  if (!ENV.frappeLmsApiKey || !ENV.frappeLmsApiSecret)
    throw new Error(
      "FRAPPE_LMS_API_KEY e FRAPPE_LMS_API_SECRET são obrigatórias."
    );
}

export function getFrappeLmsStatus(): FrappeConnectionStatus {
  const origin = baseUrl() || "https://kodoo.online";
  const configured = Boolean(
    baseUrl() && ENV.frappeLmsApiKey && ENV.frappeLmsApiSecret
  );
  return {
    configured,
    baseUrl: baseUrl() || null,
    studioUrl: `${origin}/app/concursos`,
    message: configured
      ? `Conector ativo com o domínio master (${origin}).`
      : "Configure FRAPPE_LMS_BASE_URL, FRAPPE_LMS_API_KEY e FRAPPE_LMS_API_SECRET para ativar o alimentador com kodoo.online.",
  };
}

async function frappeGet<T>(path: string, params: Record<string, string> = {}) {
  assertConfigured();
  const url = new URL(`${baseUrl()}${path}`);
  Object.entries(params).forEach(([key, value]) =>
    url.searchParams.set(key, value)
  );
  const response = await fetch(url, {
    headers: { Accept: "application/json", ...authHeaders() },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok)
    throw new Error(`Frappe LMS respondeu ${response.status} em ${path}.`);
  const payload = (await response.json()) as FrappeResponse<T>;
  return payload.data;
}

async function frappeMethod<T>(
  method: string,
  params: Record<string, string> = {}
): Promise<T | null> {
  assertConfigured();
  const url = new URL(`${baseUrl()}/api/method/${method}`);
  Object.entries(params).forEach(([key, value]) =>
    url.searchParams.set(key, value)
  );
  const response = await fetch(url, {
    headers: { Accept: "application/json", ...authHeaders() },
    signal: AbortSignal.timeout(45_000),
  });
  if (response.status === 404 || response.status === 417) return null;
  if (!response.ok)
    throw new Error(`Frappe (${method}) respondeu ${response.status}.`);
  const payload = (await response.json()) as FrappeMethodResponse<T>;
  return payload.message ?? null;
}

async function getResource<T>(doctype: string, name: string) {
  return frappeGet<T>(
    `/api/resource/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`
  );
}
async function listResource<T>(
  doctype: string,
  fields: string[],
  filters: unknown[] = [],
  limit = 100
) {
  return frappeGet<T[]>(`/api/resource/${encodeURIComponent(doctype)}`, {
    fields: JSON.stringify(fields),
    filters: JSON.stringify(filters),
    limit_page_length: String(Math.max(1, Math.min(limit, 5000))),
  });
}

export async function fetchTriviaFromFrappe(
  maxCourses = 30,
  maxQuestions = 1000
): Promise<NormalizedImport> {
  // 1. Tenta o endpoint integrado do trivia_sync em kodoo.online (Cursos + Questões Ready + Apostilas Aprovadas)
  const catalog = await frappeMethod<Record<string, unknown>>(
    "trivia_sync.api.export_trivia_catalog",
    {
      max_courses: String(maxCourses),
      max_questions: String(maxQuestions),
      include_materials: "1",
    }
  );
  if (catalog && typeof catalog === "object") {
    return normalizeContent(catalog);
  }

  // 2. Fallback REST padrão do Frappe LMS caso trivia_sync.api.export_trivia_catalog não esteja disponível
  const courses = await listResource<FrappeCourse>(
    "LMS Course",
    [
      "name",
      "title",
      "description",
      "short_introduction",
      "published",
      "category",
      "chapters",
    ],
    [["published", "=", 1]]
  );
  const tracks: NormalizedImport["tracks"] = [];
  const subjects: NormalizedImport["subjects"] = [];
  for (const course of courses.slice(0, maxCourses)) {
    const fullCourse = await getResource<FrappeCourse>(
      "LMS Course",
      course.name
    );
    const modules: NonNullable<NormalizedImport["tracks"][number]["modules"]> =
      [];
    for (const chapterRef of fullCourse.chapters || []) {
      const chapter = await getResource<FrappeChapter>(
        "Course Chapter",
        chapterRef.chapter
      );
      for (const lessonRef of chapter.lessons || []) {
        const lesson = await getResource<FrappeLesson>(
          "Course Lesson",
          lessonRef.lesson
        );
        const subject = chapter.title || "Conhecimentos gerais";
        if (!subjects.some(item => item.name === subject))
          subjects.push({ name: subject });
        modules.push({
          title: lesson.title,
          subject,
          type: lesson.quiz_id ? "questoes" : lesson.youtube ? "video" : "aula",
          durationMinutes: normalizeDurationMinutes(
            lesson.durationMinutes ?? lesson.duration_minutes ?? lesson.minutes
          ),
          orderIndex: modules.length + 1,
          url: lesson.youtube || undefined,
          content: lesson.body || lesson.content || undefined,
          source: "frappe-lms",
          sourceId: lesson.name,
        });
      }
    }
    tracks.push({
      title: fullCourse.title,
      exam: "Frappe LMS",
      layer: "trivia",
      description:
        fullCourse.short_introduction ||
        fullCourse.description ||
        "Conteúdo alimentado pelo Frappe LMS.",
      source: "frappe-lms",
      sourceId: fullCourse.name,
      ...normalizeCourseVersion({
        courseThemeId: fullCourse.trivia_course_theme,
        courseThemeTitle: fullCourse.trivia_course_theme_title,
        courseDepth: fullCourse.trivia_course_depth,
      }),
      modules,
    });
  }

  const questionRows = await listResource<FrappeQuestion>(
    "LMS Question",
    questionFields,
    [["type", "=", "Choices"]],
    maxQuestions
  );
  const questions = questionRows.map(row => {
      const options: string[] = [];
      const correctAnswerIndices: number[] = [];
      const explanations: string[] = [];
      for (let index = 1; index <= 10; index += 1) {
        const option = row[`option_${index}` as keyof FrappeQuestion];
        if (typeof option !== "string" || !option.trim()) continue;
        const zeroBasedIndex = options.length;
        options.push(option);
        const correct = row[
          `is_correct_${index}` as keyof FrappeQuestion
        ];
        if (correct === true || correct === 1 || correct === "1") {
          correctAnswerIndices.push(zeroBasedIndex);
        }
        const explanation = row[
          `explanation_${index}` as keyof FrappeQuestion
        ];
        if (typeof explanation === "string" && explanation.trim()) {
          explanations.push(explanation);
        }
      }
      if (!row.question?.trim() || options.length < 2 || !correctAnswerIndices.length) {
        return null;
      }
      const rawDifficulty = String(
        row.trivia_editorial_difficulty || row.trivia_ai_difficulty_label || ""
      ).toLowerCase();
      const difficulty = rawDifficulty.includes("avan")
        ? ("Avançada" as const)
        : rawDifficulty.includes("inter") || rawDifficulty.includes("med")
          ? ("Intermediária" as const)
          : ("Básica" as const);
      const { supportingText: embeddedSupport, prompt } =
        splitEmbeddedSupportingText(row.question);
      const explicitSupport = (
        row.supportingText ||
        row.supporting_text ||
        ""
      ).trim();
      return {
        board: row.trivia_banca?.trim() || "Concurso público",
        organization: row.trivia_orgao?.trim() || undefined,
        isSpecific: Boolean(Number(row.trivia_specific_only || 0)),
        subject: row.trivia_materia?.trim() || "Conhecimentos gerais",
        topic: row.trivia_assunto?.trim() || "Conteúdo geral",
        difficulty,
        supportingText: explicitSupport || embeddedSupport || undefined,
        prompt,
        options,
        answerIndex: correctAnswerIndices[0],
        explanation:
          row.trivia_general_explanation?.trim() ||
          explanations.join(" ") ||
          "Revise o conteúdo relacionado a esta questão.",
        source: "frappe-lms",
        sourceId: row.name,
      };
    })
    .filter((question): question is NonNullable<typeof question> => question !== null);
  // Older REST schemas do not have the theme custom field.
  const hiddenCourses = await listResource<Pick<FrappeCourse, "name">>(
    "LMS Course",
    ["name"],
    [
      ["published", "=", 0],
      ["trivia_course_theme", "is", "set"],
    ],
    5000
  ).catch(error => {
    if (error instanceof Error && /respondeu (400|403|417) em /.test(error.message)) {
      return [];
    }
    throw error;
  });
  return {
    subjects,
    tracks,
    questions,
    hiddenCourseSourceIds: hiddenCourses.map(course => course.name),
  };
}

export async function previewTriviaFromFrappe(
  maxCourses = 10,
  maxQuestions = 200
) {
  const content = await fetchTriviaFromFrappe(maxCourses, maxQuestions);
  return {
    courses: content.tracks.length,
    modules: content.tracks.reduce(
      (total, track) => total + (track.modules?.length || 0),
      0
    ),
    questions: content.questions.length,
    materials: content.materials?.length || 0,
    content,
  };
}
