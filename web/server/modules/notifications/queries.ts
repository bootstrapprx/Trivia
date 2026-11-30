import { and, desc, eq, sql } from "drizzle-orm";
import { layerAlertPreferences, notifications } from "../../../drizzle/schema";
import { getDb, type LearningLayer } from "../../_core/db";

export async function listNotifications(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(40);
}

export async function markNotificationsRead(userId: number) {
  const db = await getDb();
  if (!db) return { success: true };
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, userId),
        sql`${notifications.readAt} is null`
      )
    );
  return { success: true };
}

export async function listLayerAlertPreferences(userId: number) {
  const db = await getDb();
  const allLayers: LearningLayer[] = ["180", "trivia", "360"];
  if (!db) return allLayers.map(layer => ({ layer, enabled: 1 }));
  const rows = await db
    .select({
      layer: layerAlertPreferences.layer,
      enabled: layerAlertPreferences.enabled,
    })
    .from(layerAlertPreferences)
    .where(eq(layerAlertPreferences.userId, userId));
  return allLayers.map(layer => ({
    layer,
    enabled: rows.find(row => row.layer === layer)?.enabled ?? 1,
  }));
}

export async function updateLayerAlertPreference(
  userId: number,
  layer: LearningLayer,
  enabled: boolean
) {
  const db = await getDb();
  if (!db) return { layer, enabled: enabled ? 1 : 0 };
  const existing = (
    await db
      .select({ id: layerAlertPreferences.id })
      .from(layerAlertPreferences)
      .where(
        and(
          eq(layerAlertPreferences.userId, userId),
          eq(layerAlertPreferences.layer, layer)
        )
      )
      .limit(1)
  )[0];
  if (existing) {
    await db
      .update(layerAlertPreferences)
      .set({ enabled: enabled ? 1 : 0 })
      .where(eq(layerAlertPreferences.id, existing.id));
  } else {
    await db
      .insert(layerAlertPreferences)
      .values({ userId, layer, enabled: enabled ? 1 : 0 });
  }
  return { layer, enabled: enabled ? 1 : 0 };
}
