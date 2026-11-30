import { and, desc, eq } from "drizzle-orm";
import {
  type ProfessorMaterial,
  professorMaterials,
  studySummaries,
  subjects,
  users,
} from "../../../drizzle/schema";
import { getDb, type LearningLayer } from "../../_core/db";

export async function listStudySummaries(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: studySummaries.id,
      title: studySummaries.title,
      fileUrl: studySummaries.fileUrl,
      fileSize: studySummaries.fileSize,
      createdAt: studySummaries.createdAt,
      subjectId: studySummaries.subjectId,
      subject: subjects.name,
    })
    .from(studySummaries)
    .leftJoin(subjects, eq(subjects.id, studySummaries.subjectId))
    .where(eq(studySummaries.userId, userId))
    .orderBy(desc(studySummaries.createdAt));
}

export async function addStudySummary(summary: {
  userId: number;
  subjectId: number;
  title: string;
  fileKey: string;
  fileUrl: string;
  fileSize: number;
}) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(studySummaries).values(summary);
  const rows = await db
    .select()
    .from(studySummaries)
    .where(eq(studySummaries.id, Number(result[0].insertId)))
    .limit(1);
  return rows[0];
}

export async function listProfessorMaterials(
  layer?: LearningLayer,
  subjectId?: number
) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (layer) conditions.push(eq(professorMaterials.layer, layer));
  if (subjectId) conditions.push(eq(professorMaterials.subjectId, subjectId));
  return db
    .select({
      id: professorMaterials.id,
      authorId: professorMaterials.authorId,
      authorName: users.name,
      subjectId: professorMaterials.subjectId,
      subjectName: subjects.name,
      layer: professorMaterials.layer,
      kind: professorMaterials.kind,
      title: professorMaterials.title,
      description: professorMaterials.description,
      contentUrl: professorMaterials.contentUrl,
      pinned: professorMaterials.pinned,
      source: professorMaterials.source,
      createdAt: professorMaterials.createdAt,
    })
    .from(professorMaterials)
    .leftJoin(users, eq(users.id, professorMaterials.authorId))
    .leftJoin(subjects, eq(subjects.id, professorMaterials.subjectId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(
      desc(professorMaterials.pinned),
      desc(professorMaterials.createdAt)
    )
    .limit(60);
}

export async function createProfessorMaterial(input: {
  authorId: number;
  subjectId?: number;
  layer: LearningLayer;
  kind: "apostila" | "resumo" | "aviso" | "video";
  title: string;
  description: string;
  contentUrl?: string;
  pinned?: boolean;
}): Promise<ProfessorMaterial | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(professorMaterials).values({
    authorId: input.authorId,
    subjectId: input.subjectId ?? null,
    layer: input.layer,
    kind: input.kind,
    title: input.title,
    description: input.description,
    contentUrl: input.contentUrl ?? null,
    pinned: input.pinned ? 1 : 0,
    source: "professor",
    sourceId: null,
  });
  const id = Number(result[0].insertId);
  const rows = await db
    .select()
    .from(professorMaterials)
    .where(eq(professorMaterials.id, id))
    .limit(1);
  return rows[0];
}

export async function deleteProfessorMaterial(
  actorId: number,
  isAdmin: boolean,
  materialId: number
) {
  const db = await getDb();
  if (!db) return { success: false };
  const condition = isAdmin
    ? eq(professorMaterials.id, materialId)
    : and(
        eq(professorMaterials.id, materialId),
        eq(professorMaterials.authorId, actorId)
      );
  await db.delete(professorMaterials).where(condition);
  return { success: true };
}
