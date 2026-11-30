import { desc, eq } from "drizzle-orm";
import {
  type InsertStudyReminder,
  type StudyReminder,
  studyReminders,
} from "../../../drizzle/schema";
import { getDb } from "../../_core/db";

export async function getStudyReminders(
  userId: number
): Promise<StudyReminder[]> {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(studyReminders)
    .where(eq(studyReminders.userId, userId))
    .orderBy(desc(studyReminders.createdAt));
}

export async function createStudyReminder(
  reminder: InsertStudyReminder
): Promise<StudyReminder | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(studyReminders).values(reminder);
  const id = Number(result[0].insertId);
  const rows = await db
    .select()
    .from(studyReminders)
    .where(eq(studyReminders.id, id))
    .limit(1);
  return rows[0];
}

export async function updateStudyReminderTask(
  reminderId: number,
  taskUid: string,
  nextExecutionAt?: Date | null
) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(studyReminders)
    .set({
      scheduleCronTaskUid: taskUid,
      nextExecutionAt: nextExecutionAt ?? null,
    })
    .where(eq(studyReminders.id, reminderId));
}

export async function getReminderByTaskUid(taskUid: string) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db
    .select()
    .from(studyReminders)
    .where(eq(studyReminders.scheduleCronTaskUid, taskUid))
    .limit(1);
  return rows[0];
}

export async function touchReminder(reminderId: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(studyReminders)
    .set({ updatedAt: new Date() })
    .where(eq(studyReminders.id, reminderId));
}
