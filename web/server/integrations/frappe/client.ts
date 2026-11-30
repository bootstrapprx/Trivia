import { ENV } from "../../_core/env";
import {
  normalizeContent,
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
  filters: unknown[] = []
) {
  return frappeGet<T[]>(`/api/resource/${encodeURIComponent(doctype)}`, {
    fields: JSON.stringify(fields),
    filters: JSON.stringify(filters),
    limit_page_length: "100",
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
      modules,
    });
  }
  return { subjects, tracks, questions: [] };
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
