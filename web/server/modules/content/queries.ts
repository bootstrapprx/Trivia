import { and, asc, eq, sql } from "drizzle-orm";
import {
  type Module,
  modules,
  professorMaterials,
  questions,
  subjects,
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
    .where(and(eq(tracks.exam, "TCU"), eq(tracks.layer, layer)))
    .limit(1);
  const track =
    tcuRows[0] ||
    (
      await db
        .select()
        .from(tracks)
        .where(eq(tracks.layer, layer))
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
  for (const track of content.tracks) {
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
        })
        .where(eq(tracks.id, trackId));
    } else {
      const result = await db.insert(tracks).values({
        title: track.title,
        exam: track.exam || "Concurso público",
        layer: track.layer || "trivia",
        source: track.source || null,
        sourceId: track.sourceId || null,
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
            trackId,
            subjectId,
            title: module.title,
            type: module.type || "aula",
            durationMinutes: module.durationMinutes || 25,
            orderIndex: module.orderIndex || modulesCreated + 1,
            videoUrl: module.url || null,
          })
          .where(eq(modules.id, existingModule.id));
      } else {
        await db.insert(modules).values({
          trackId,
          subjectId,
          title: module.title,
          type: module.type || "aula",
          durationMinutes: module.durationMinutes || 25,
          orderIndex: module.orderIndex || modulesCreated + 1,
          videoUrl: module.url || null,
          source: module.source || null,
          sourceId: module.sourceId || null,
        });
        modulesCreated += 1;
      }
    }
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
    if (existing) {
      await db
        .update(questions)
        .set({
          board: question.board,
          subjectId,
          topic: question.topic,
          difficulty: question.difficulty,
          prompt: question.prompt,
          options: JSON.stringify(question.options),
          answerIndex: question.answerIndex,
          explanation: question.explanation,
        })
        .where(eq(questions.id, existing.id));
    } else {
      await db.insert(questions).values({
        board: question.board,
        subjectId,
        topic: question.topic,
        difficulty: question.difficulty,
        prompt: question.prompt,
        options: JSON.stringify(question.options),
        answerIndex: question.answerIndex,
        explanation: question.explanation,
        source: question.source || null,
        sourceId: question.sourceId || null,
      });
      questionsCreated += 1;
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
