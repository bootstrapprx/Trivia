import { and, asc, eq, inArray, sql } from "drizzle-orm";
import sanitizeHtml from "sanitize-html";
import {
  type Module,
  modules,
  professorMaterials,
  questions,
  subjects,
  studyGoals,
  tracks,
} from "../../../drizzle/schema";
import { getDb, type LearningLayer } from "../../_core/db";
import type { NormalizedImport } from "../../integrations/frappe/contentAdapter";

export async function listSubjects() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(subjects).orderBy(asc(subjects.name));
}

export async function getPrimaryTrack(layer: LearningLayer = "trivia") {
  const db = await getDb();
  type TrackModule = Module & { subjectName: string | null };
  if (!db) return { track: undefined, modules: [] as TrackModule[] };
  const tcuRows = await db
    .select()
    .from(tracks)
    .where(
      and(
        eq(tracks.exam, "TCU"),
        eq(tracks.layer, layer),
        eq(tracks.catalogVisible, 1)
      )
    )
    .limit(1);
  const track =
    tcuRows[0] ||
    (
      await db
        .select()
        .from(tracks)
        .where(and(eq(tracks.layer, layer), eq(tracks.catalogVisible, 1)))
        .orderBy(asc(tracks.id))
        .limit(1)
    )[0];
  if (!track) return { track, modules: [] as TrackModule[] };
  const moduleRows = await db
    .select({
      id: modules.id,
      trackId: modules.trackId,
      subjectId: modules.subjectId,
      subjectName: subjects.name,
      title: modules.title,
      type: modules.type,
      durationMinutes: modules.durationMinutes,
      orderIndex: modules.orderIndex,
      videoUrl: modules.videoUrl,
    })
    .from(modules)
    .leftJoin(subjects, eq(subjects.id, modules.subjectId))
    .where(eq(modules.trackId, track.id))
    .orderBy(asc(modules.orderIndex));
  return { track, modules: moduleRows };
}

export async function getCatalogCounts() {
  const db = await getDb();
  if (!db) return { courses: 0, modules: 0, questions: 0, materials: 0 };
  const [courseCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(tracks);
  const [moduleCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(modules);
  const [questionCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(questions);
  const [materialCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(professorMaterials);
  return {
    courses: Number(courseCount?.count || 0),
    modules: Number(moduleCount?.count || 0),
    questions: Number(questionCount?.count || 0),
    materials: Number(materialCount?.count || 0),
  };
}

export async function importEducationalContent(content: NormalizedImport) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível.");
  const subjectIds = new Map<string, number>();
  let subjectsCreated = 0;

  for (const subject of content.subjects) {
    const existing = await db
      .select()
      .from(subjects)
      .where(eq(subjects.name, subject.name))
      .limit(1);
    const row =
      existing[0] ||
      (await db
        .insert(subjects)
        .values({
          name: subject.name,
          slug: subject.slug || subject.name.toLowerCase().replace(/\W+/g, "-"),
        })
        .then(
          async result =>
            (
              await db
                .select()
                .from(subjects)
                .where(eq(subjects.id, Number(result[0].insertId)))
                .limit(1)
            )[0]
        ));
    if (row) {
      subjectIds.set(subject.name, row.id);
      if (!existing[0]) subjectsCreated += 1;
    }
  }

  const ensureSubject = async (name: string) => {
    const known = subjectIds.get(name);
    if (known) return known;
    const existing = await db
      .select()
      .from(subjects)
      .where(eq(subjects.name, name))
      .limit(1);
    if (existing[0]) {
      subjectIds.set(name, existing[0].id);
      return existing[0].id;
    }
    const result = await db
      .insert(subjects)
      .values({ name, slug: name.toLowerCase().replace(/\W+/g, "-") });
    const id = Number(result[0].insertId);
    subjectIds.set(name, id);
    subjectsCreated += 1;
    return id;
  };

  let tracksCreated = 0;
  let modulesCreated = 0;
  const hiddenCourseIds = new Set(content.hiddenCourseSourceIds);
  for (const track of content.tracks) {
    if (track.source === "frappe-lms" && track.sourceId) {
      hiddenCourseIds.delete(track.sourceId);
    }
    const { courseThemeId, courseThemeTitle, courseDepth } = track;
    const courseVersion = { courseThemeId, courseThemeTitle, courseDepth };
    const existing =
      track.source && track.sourceId
        ? (
            await db
              .select()
              .from(tracks)
              .where(
                and(
                  eq(tracks.source, track.source),
                  eq(tracks.sourceId, track.sourceId)
                )
              )
              .limit(1)
          )[0]
        : undefined;
    let trackId: number;
    if (existing) {
      trackId = existing.id;
      await db
        .update(tracks)
        .set({
          title: track.title,
          exam: track.exam || "Concurso público",
          layer: track.layer || "trivia",
          description: track.description || null,
          catalogVisible: track.source === "frappe-lms" ? 1 : undefined,
          ...courseVersion,
        })
        .where(eq(tracks.id, trackId));
    } else {
      const result = await db.insert(tracks).values({
        title: track.title,
        exam: track.exam || "Concurso público",
        layer: track.layer || "trivia",
        source: track.source || null,
        sourceId: track.sourceId || null,
        ...courseVersion,
        description: track.description || null,
      });
      trackId = Number(result[0].insertId);
      tracksCreated += 1;
    }
    for (const module of track.modules || []) {
      const subjectId = await ensureSubject(module.subject);
      const existingModule =
        module.source && module.sourceId
          ? (
              await db
                .select()
                .from(modules)
                .where(
                  and(
                    eq(modules.trackId, trackId),
                    eq(modules.source, module.source),
                    eq(modules.sourceId, module.sourceId)
                  )
                )
                .limit(1)
            )[0]
          : undefined;
      if (existingModule) {
        await db
          .update(modules)
          .set({
            subjectId,
            title: module.title,
            type: module.type || "aula",
            durationMinutes: module.durationMinutes ?? 0,
            orderIndex: module.orderIndex || modulesCreated + 1,
            videoUrl: module.url || null,
            content: module.content || existingModule.content || null,
          })
          .where(eq(modules.id, existingModule.id));
      } else {
        await db.insert(modules).values({
          trackId,
          subjectId,
          title: module.title,
          type: module.type || "aula",
          durationMinutes: module.durationMinutes ?? 0,
          orderIndex: module.orderIndex || modulesCreated + 1,
          videoUrl: module.url || null,
          content: module.content || null,
          source: module.source || null,
          sourceId: module.sourceId || null,
        });
        modulesCreated += 1;
      }
    }
  }

  if (hiddenCourseIds.size > 0) {
    await db
      .update(tracks)
      .set({ catalogVisible: 0 })
      .where(
        and(
          eq(tracks.source, "frappe-lms"),
          inArray(tracks.sourceId, Array.from(hiddenCourseIds))
        )
      );
  }

  let questionsCreated = 0;
  for (const question of content.questions) {
    const subjectId = await ensureSubject(question.subject);
    const existing =
      question.source && question.sourceId
        ? (
            await db
              .select()
              .from(questions)
              .where(
                and(
                  eq(questions.source, question.source),
                  eq(questions.sourceId, question.sourceId)
                )
              )
              .limit(1)
          )[0]
        : undefined;
    const questionValues = {
      board: question.board,
      organization: question.organization || null,
      isSpecific: question.isSpecific ? 1 : 0,
      subjectId,
      topic: question.topic,
      difficulty: question.difficulty,
      supportingText: question.supportingText || null,
      prompt: question.prompt,
      options: JSON.stringify(question.options),
      answerIndex: question.answerIndex,
      explanation: question.explanation,
      source: question.source || null,
      sourceId: question.sourceId || null,
    };
    if (existing) {
      await db
        .update(questions)
        .set(questionValues)
        .where(eq(questions.id, existing.id));
    } else {
      // Unique (source, sourceId) plus this upsert closes the check-then-insert race
      // when push and pull run at the same time.
      const result = await db
        .insert(questions)
        .values(questionValues)
        .onDuplicateKeyUpdate({ set: questionValues });
      if (Number(result[0]?.affectedRows) === 1) questionsCreated += 1;
    }
  }

  let materialsCreated = 0;
  for (const material of content.materials || []) {
    const subjectId = material.subject
      ? await ensureSubject(material.subject)
      : null;
    const existingMat =
      material.source && material.sourceId
        ? (
            await db
              .select()
              .from(professorMaterials)
              .where(
                and(
                  eq(professorMaterials.source, material.source),
                  eq(professorMaterials.sourceId, material.sourceId)
                )
              )
              .limit(1)
          )[0]
        : undefined;
    if (existingMat) {
      await db
        .update(professorMaterials)
        .set({
          subjectId,
          layer: material.layer || "trivia",
          kind: material.kind || "apostila",
          title: material.title,
          description:
            material.description ||
            "Material pedagógico sincronizado de kodoo.online.",
          contentUrl: material.url || null,
        })
        .where(eq(professorMaterials.id, existingMat.id));
    } else {
      await db.insert(professorMaterials).values({
        authorId: null,
        subjectId,
        layer: material.layer || "trivia",
        kind: material.kind || "apostila",
        title: material.title,
        description:
          material.description ||
          "Material pedagógico sincronizado de kodoo.online.",
        contentUrl: material.url || null,
        pinned: 0,
        source: material.source || null,
        sourceId: material.sourceId || null,
      });
      materialsCreated += 1;
    }
  }

  return {
    subjectsCreated,
    tracksCreated,
    modulesCreated,
    questionsCreated,
    materialsCreated,
  };
}

const lessonAllowedTags = [
  ...sanitizeHtml.defaults.allowedTags,
  "h1",
  "h2",
  "h3",
  "h4",
  "figure",
  "figcaption",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
];

function renderEditorList(items: unknown, tag: "ol" | "ul", depth = 0): string {
  if (!Array.isArray(items) || !items.length || depth >= 12) return "";

  const entries = items.map(item => {
    if (typeof item === "string") return `<li>${item}</li>`;
    if (typeof item?.content !== "string") return "";
    return `<li>${item.content}${renderEditorList(item.items, tag, depth + 1)}</li>`;
  });
  return `<${tag}>${entries.join("")}</${tag}>`;
}

function renderEditorLesson(content: string) {
  if (!content.trimStart().startsWith("{")) return content;

  let lesson: { blocks?: unknown };
  try {
    lesson = JSON.parse(content);
  } catch {
    return content;
  }
  if (!Array.isArray(lesson?.blocks)) return content;

  // shortcut: render the block types in the LMS catalog, extend when it gains new types.
  return lesson.blocks
    .map(block => {
      const { text, level, style, items, code } = block?.data ?? {};
      switch (block?.type) {
        case "header": {
          if (typeof text !== "string") return "";
          const heading =
            Number.isInteger(level) && level >= 1 && level <= 6 ? level : 2;
          return `<h${heading}>${text}</h${heading}>`;
        }
        case "paragraph":
          return typeof text === "string" ? `<p>${text}</p>` : "";
        case "list":
          return renderEditorList(items, style === "ordered" ? "ol" : "ul");
        case "codeBox": {
          if (typeof code !== "string") return "";
          const escaped = code
            .replace(/&(?!amp;|lt;|gt;|quot;|#39;)/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
          return `<pre><code>${escaped}</code></pre>`;
        }
        default:
          return "";
      }
    })
    .join("");
}

export function sanitizeLessonContent(content: string | null | undefined) {
  if (!content) return "";
  return sanitizeHtml(renderEditorLesson(content), {
    allowedTags: lessonAllowedTags,
    allowedAttributes: {
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      th: ["colspan", "rowspan"],
      td: ["colspan", "rowspan"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"] },
    transformTags: {
      a: (_tagName, attributes) => ({
        tagName: "a",
        attribs: {
          ...attributes,
          target: "_blank",
          rel: "noopener noreferrer",
        },
      }),
    },
  });
}

export async function listCourseCatalog(layer: LearningLayer, userId?: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({
      id: tracks.id,
      title: tracks.title,
      exam: tracks.exam,
      layer: tracks.layer,
      description: tracks.description,
      source: tracks.source,
      courseThemeId: tracks.courseThemeId,
      courseThemeTitle: tracks.courseThemeTitle,
      courseDepth: tracks.courseDepth,
      moduleId: modules.id,
      durationMinutes: modules.durationMinutes,
    })
    .from(tracks)
    .leftJoin(modules, eq(modules.trackId, tracks.id))
    .where(and(eq(tracks.layer, layer), eq(tracks.catalogVisible, 1)))
    .orderBy(asc(tracks.title), asc(modules.orderIndex), asc(modules.id));
  const completedLessons =
    userId === undefined || rows.length === 0
      ? []
      : await db
          .selectDistinct({ moduleId: studyGoals.moduleId })
          .from(studyGoals)
          .innerJoin(modules, eq(modules.id, studyGoals.moduleId))
          .innerJoin(tracks, eq(tracks.id, modules.trackId))
          .where(
            and(
              eq(studyGoals.userId, userId),
              eq(studyGoals.completed, 1),
              eq(studyGoals.activityType, "aula"),
              eq(tracks.layer, layer),
              eq(tracks.catalogVisible, 1)
            )
          );
  const completedIds = new Set(completedLessons.map(goal => goal.moduleId));
  const courses = new Map<
    number,
    Omit<(typeof rows)[number], "moduleId" | "durationMinutes"> & {
      moduleCount: number;
      completedLessons: number;
      durationMinutes: number;
      durationKnown: boolean;
    }
  >();
  for (const row of rows) {
    const course = courses.get(row.id) ?? {
      id: row.id,
      title: row.title,
      exam: row.exam,
      layer: row.layer,
      description: row.description,
      source: row.source,
      courseThemeId: row.courseThemeId,
      courseThemeTitle: row.courseThemeTitle,
      courseDepth: row.courseDepth,
      moduleCount: 0,
      completedLessons: 0,
      durationMinutes: 0,
      durationKnown: true,
    };
    if (row.moduleId !== null) {
      course.moduleCount += 1;
      if (completedIds.has(row.moduleId)) course.completedLessons += 1;
      const lessonDuration = Number(row.durationMinutes ?? 0);
      if (lessonDuration > 0) course.durationMinutes += lessonDuration;
      else course.durationKnown = false;
    }
    courses.set(row.id, course);
  }
  return Array.from(courses.values()).map(({ durationKnown, ...course }) => ({
    ...course,
    durationMinutes:
      course.moduleCount > 0 && durationKnown ? course.durationMinutes : null,
  }));
}

export async function getCourseById(courseId: number) {
  const db = await getDb();
  if (!db) return null;
  const course = (
    await db.select().from(tracks).where(eq(tracks.id, courseId)).limit(1)
  )[0];
  if (!course) return null;
  const lessons = await db
    .select({
      id: modules.id,
      title: modules.title,
      type: modules.type,
      durationMinutes: modules.durationMinutes,
      orderIndex: modules.orderIndex,
      subjectName: subjects.name,
    })
    .from(modules)
    .leftJoin(subjects, eq(subjects.id, modules.subjectId))
    .where(eq(modules.trackId, courseId))
    .orderBy(asc(modules.orderIndex), asc(modules.id));
  return { course, lessons };
}

export async function getClassroomLesson(moduleId: number) {
  const db = await getDb();
  if (!db) return null;
  const lesson = (
    await db
      .select({
        id: modules.id,
        trackId: modules.trackId,
        title: modules.title,
        type: modules.type,
        durationMinutes: modules.durationMinutes,
        orderIndex: modules.orderIndex,
        videoUrl: modules.videoUrl,
        content: modules.content,
        subjectName: subjects.name,
        courseTitle: tracks.title,
        courseExam: tracks.exam,
        courseLayer: tracks.layer,
        courseDescription: tracks.description,
      })
      .from(modules)
      .innerJoin(tracks, eq(tracks.id, modules.trackId))
      .leftJoin(subjects, eq(subjects.id, modules.subjectId))
      .where(eq(modules.id, moduleId))
      .limit(1)
  )[0];
  if (!lesson) return null;
  const sequence = await db
    .select({ id: modules.id, title: modules.title })
    .from(modules)
    .where(eq(modules.trackId, lesson.trackId))
    .orderBy(asc(modules.orderIndex), asc(modules.id));
  const position = sequence.findIndex(item => item.id === lesson.id);
  return {
    course: {
      id: lesson.trackId,
      title: lesson.courseTitle,
      exam: lesson.courseExam,
      layer: lesson.courseLayer,
      description: lesson.courseDescription,
    },
    lesson: {
      id: lesson.id,
      title: lesson.title,
      type: lesson.type,
      durationMinutes: lesson.durationMinutes,
      subject: lesson.subjectName || "Conteúdo do curso",
      videoUrl: lesson.videoUrl,
      content: sanitizeLessonContent(lesson.content),
    },
    position: position < 0 ? 1 : position + 1,
    totalLessons: sequence.length,
    previous: position > 0 ? sequence[position - 1] : null,
    next: position >= 0 ? (sequence[position + 1] ?? null) : null,
  };
}
