import { parse as parseYaml } from "yaml";
import type { CourseDepth } from "../../../shared/courseVersions";

export type NormalizedImport = {
  hiddenCourseSourceIds?: string[];
  subjects: Array<{ name: string; slug?: string }>;
  tracks: Array<{
    title: string;
    exam?: string;
    layer?: "180" | "trivia" | "360";
    description?: string;
    source?: string;
    sourceId?: string;
    courseThemeId?: string | null;
    courseThemeTitle?: string | null;
    courseDepth?: CourseDepth | null;
    modules?: Array<{
      title: string;
      subject: string;
      type?: string;
      durationMinutes?: number;
      orderIndex?: number;
      url?: string;
      content?: string;
      source?: string;
      sourceId?: string;
    }>;
  }>;
  questions: Array<{
    board: string;
    organization?: string;
    isSpecific?: boolean;
    subject: string;
    topic: string;
    difficulty: "Básica" | "Intermediária" | "Avançada";
    supportingText?: string;
    prompt: string;
    options: string[];
    answerIndex: number;
    explanation: string;
    source?: string;
    sourceId?: string;
  }>;
  materials?: Array<{
    title: string;
    subject: string;
    layer?: "180" | "trivia" | "360";
    kind?: "apostila" | "resumo" | "aviso" | "video";
    description?: string;
    url?: string;
    source?: string;
    sourceId?: string;
  }>;
};

function asText(value: unknown, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}
export function normalizeDurationMinutes(value: unknown) {
  const minutes = Number(value);
  return Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 0;
}
function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}
function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 140) || `item-${Date.now()}`
  );
}
function difficulty(value: unknown): "Básica" | "Intermediária" | "Avançada" {
  const text = asText(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return text.includes("avanc")
    ? "Avançada"
    : text.includes("inter") || text.includes("medio")
      ? "Intermediária"
      : "Básica";
}

export function parseContentPayload(
  payload: string | Record<string, unknown>,
  format: "json" | "yaml" = "json"
): unknown {
  if (typeof payload !== "string") return payload;
  if (payload.length > 7_000_000)
    throw new Error("O payload deve ter no máximo 7 MB.");
  return format === "yaml" ? parseYaml(payload) : JSON.parse(payload);
}

export function normalizeCourseVersion(course: {
  courseThemeId?: unknown;
  courseThemeTitle?: unknown;
  courseDepth?: unknown;
}) {
  const { courseThemeId, courseThemeTitle, courseDepth } = course;
  const depth: CourseDepth | null | undefined =
    courseDepth === "mais" || courseDepth === "180" || courseDepth === "360"
      ? courseDepth
      : courseDepth === null
        ? null
        : undefined;
  return {
    courseThemeId:
      courseThemeId === undefined
        ? undefined
        : asText(courseThemeId).slice(0, 140) || null,
    courseThemeTitle:
      courseThemeTitle === undefined
        ? undefined
        : asText(courseThemeTitle).slice(0, 180) || null,
    courseDepth: depth,
  };
}

export function normalizeContent(payload: unknown): NormalizedImport {
  const root = (
    payload && typeof payload === "object" ? payload : {}
  ) as Record<string, unknown>;
  const subjects = asArray(root.subjects)
    .map(item => {
      const row = (item && typeof item === "object" ? item : {}) as Record<
        string,
        unknown
      >;
      const name = asText(row.name || item);
      return name ? { name, slug: asText(row.slug) || slugify(name) } : null;
    })
    .filter(Boolean) as Array<{ name: string; slug?: string }>;
  const tracks = asArray(root.tracks || root.courses)
    .map(item => {
      const row = (item && typeof item === "object" ? item : {}) as Record<
        string,
        unknown
      >;
      const title = asText(row.title || row.name);
      if (!title) return null;
      const rawLayer = asText(row.layer || row.camada).toLowerCase();
      const source = asText(row.source) || undefined;
      const courseVersion = normalizeCourseVersion(row);
      const layer =
        source === "frappe-lms" &&
        courseVersion.courseThemeId &&
        courseVersion.courseDepth
          ? "trivia"
          : rawLayer === "180" || rawLayer === "360"
            ? rawLayer
            : "trivia";
      const modules = asArray(row.modules || row.lessons || row.materials)
        .map((module, index) => {
          const m = (
            module && typeof module === "object" ? module : {}
          ) as Record<string, unknown>;
          const moduleTitle = asText(m.title || m.name);
          const subject = asText(
            m.subject || row.subject || "Conhecimentos gerais"
          );
          return moduleTitle
            ? {
                title: moduleTitle,
                subject,
                type: asText(
                  m.type || (m.fileUrl || m.url ? "apostila" : "aula")
                ),
                durationMinutes: normalizeDurationMinutes(
                  m.durationMinutes ?? m.duration_minutes ?? m.minutes
                ),
                orderIndex: Number(m.orderIndex || index + 1),
                url: asText(m.fileUrl || m.url) || undefined,
                content: asText(m.content || m.body) || undefined,
                source: asText(m.source) || undefined,
                sourceId: asText(m.sourceId || m.id) || undefined,
              }
            : null;
        })
        .filter(Boolean) as NormalizedImport["tracks"][number]["modules"];
      return {
        title,
        layer,
        exam: asText(row.exam || row.board, "Concurso público"),
        description: asText(row.description),
        source,
        sourceId: asText(row.sourceId || row.id) || undefined,
        ...courseVersion,
        modules,
      };
    })
    .filter(Boolean) as NormalizedImport["tracks"];
  const questions = asArray(root.questions || root.items)
    .map(item => {
      const row = (item && typeof item === "object" ? item : {}) as Record<
        string,
        unknown
      >;
      const prompt = asText(
        row.prompt || row.question || row.enunciado || row.trivia_prompt
      );
      const rawOptions = row.options || row.alternatives || row.alternativas;
      const options = Array.isArray(rawOptions)
        ? rawOptions.map(option => asText(option)).filter(Boolean)
        : rawOptions && typeof rawOptions === "object"
          ? Object.values(rawOptions as Record<string, unknown>)
              .map(option => asText(option))
              .filter(Boolean)
          : Array.from({ length: 10 }, (_, index) =>
              asText(row[`option_${index + 1}`])
            ).filter(Boolean);
      if (!prompt || options.length < 2) return null;
      const correctOptionIndex = Array.from(
        { length: 10 },
        (_, index) => index + 1
      ).findIndex(
        index =>
          row[`is_correct_${index}`] === true ||
          row[`is_correct_${index}`] === 1 ||
          row[`is_correct_${index}`] === "1"
      );
      const rawAnswer =
        row.answerIndex ??
        row.correctIndex ??
        row.trivia_answer_index ??
        row.trivia_correct_index;
      const parsedAnswer =
        rawAnswer === undefined ? correctOptionIndex : Number(rawAnswer);
      const rawExplanations = Array.from({ length: 10 }, (_, index) =>
        asText(row[`explanation_${index + 1}`])
      ).filter(Boolean);
      const explanation =
        asText(
          row.explanation || row.justification || row.trivia_explanation
        ) || rawExplanations.join(" ");
      const rawSpecific =
        row.isSpecific ??
        row.is_specific ??
        row.specificOnly ??
        row.specific_only ??
        row.trivia_specific_only ??
        row.especifica;
      const isSpecific =
        rawSpecific === true ||
        rawSpecific === 1 ||
        rawSpecific === "1" ||
        rawSpecific === "true";
      return {
        board: asText(row.board || row.banca || row.trivia_board, "Importada"),
        organization:
          asText(row.organization || row.orgao || row.trivia_orgao) ||
          undefined,
        isSpecific,
        subject: asText(
          row.subject || row.discipline || row.disciplina || row.trivia_subject,
          "Conhecimentos gerais"
        ),
        topic: asText(
          row.topic || row.assunto || row.trivia_topic,
          "Conteúdo importado"
        ),
        difficulty: difficulty(
          row.difficulty || row.nivel || row.trivia_difficulty
        ),
        supportingText:
          asText(
            row.supportingText ||
              row.supporting_text ||
              row.texto_apoio ||
              row.textoApoio ||
              row.passage ||
              row.baseText
          ) || undefined,
        prompt,
        options,
        answerIndex: Math.max(
          0,
          Math.min(
            options.length - 1,
            Number.isFinite(parsedAnswer) && parsedAnswer >= 0
              ? parsedAnswer
              : 0
          )
        ),
        explanation: asText(
          explanation,
          "Revise o conteúdo relacionado a esta questão."
        ),
        source:
          asText(
            row.source || row.trivia_source || row.license || row.trivia_license
          ) || undefined,
        sourceId:
          asText(row.sourceId || row.trivia_source_id || row.name || row.id) ||
          undefined,
      };
    })
    .filter(Boolean) as NormalizedImport["questions"];
  const materials = asArray(
    root.materials || root.studyGuides || root.apostilas
  )
    .map(item => {
      const row = (item && typeof item === "object" ? item : {}) as Record<
        string,
        unknown
      >;
      const title = asText(row.title || row.name);
      if (!title) return null;
      const rawLayer = asText(row.layer || row.camada).toLowerCase();
      const layer =
        rawLayer === "180" ? "180" : rawLayer === "360" ? "360" : "trivia";
      const rawKind = asText(row.kind || row.type).toLowerCase();
      const kind =
        rawKind === "resumo" || rawKind === "aviso" || rawKind === "video"
          ? rawKind
          : "apostila";
      return {
        title: title.slice(0, 180),
        subject: asText(
          row.subject || row.discipline || row.disciplina,
          "Conhecimentos gerais"
        ),
        layer,
        kind,
        description: asText(
          row.description || row.summary,
          "Material de apoio publicado pela equipe pedagógica."
        ),
        url: asText(row.url || row.fileUrl || row.contentUrl) || undefined,
        source: asText(row.source) || undefined,
        sourceId: asText(row.sourceId || row.id) || undefined,
      };
    })
    .filter(Boolean) as NonNullable<NormalizedImport["materials"]>;
  const hiddenCourseSourceIds = Array.from(
    new Set(
      asArray(root.hiddenCourseSourceIds)
        .map(item => asText(item))
        .filter(id => id.length > 0 && id.length <= 140)
    )
  );
  return {
    subjects,
    tracks,
    questions,
    ...(hiddenCourseSourceIds.length ? { hiddenCourseSourceIds } : {}),
    ...(materials.length ? { materials } : {}),
  };
}

export function importFormatFromContentType(
  contentType = "application/json"
): "json" | "yaml" {
  return contentType.includes("yaml") || contentType.includes("yml")
    ? "yaml"
    : "json";
}
