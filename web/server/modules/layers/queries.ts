import { and, eq, sql } from "drizzle-orm";
import {
  attempts,
  layerAlertPreferences,
  notifications,
} from "../../../drizzle/schema";
import { getDb, type LearningLayer, learningLayerOrder } from "../../_core/db";

export { type LearningLayer, learningLayerOrder };

export function calculateLayerReadiness(
  attemptRows: Array<{ layer: LearningLayer; correct: number; total: number }>
) {
  const result = { "180": 0, trivia: 0, "360": 0 } as Record<
    LearningLayer,
    number
  >;
  for (const layer of learningLayerOrder) {
    const rows = attemptRows.filter(row => row.layer === layer);
    result[layer] = rows.length
      ? Math.min(
          100,
          Math.round(
            rows.reduce(
              (sum, row) =>
                sum + (row.total ? (row.correct / row.total) * 100 : 0),
              0
            ) / rows.length
          )
        )
      : 0;
  }
  return result;
}

export function getLayerProximity(readiness: Record<LearningLayer, number>) {
  for (const layer of ["trivia", "180"] as LearningLayer[]) {
    if (readiness[layer] >= 60 && readiness[layer] < 70) {
      return {
        layer,
        points: 70 - readiness[layer],
        nextLayer:
          layer === "trivia"
            ? ("180" as LearningLayer)
            : ("360" as LearningLayer),
      };
    }
  }
  return undefined;
}

export async function getLayerProgress(userId: number) {
  const db = await getDb();
  if (!db) {
    return {
      readiness: { "180": 0, trivia: 0, "360": 0 },
      unlocked: ["trivia"] as LearningLayer[],
      recommendedLayer: "trivia" as LearningLayer,
    };
  }
  const rows = await db
    .select({
      layer: attempts.layer,
      correct: attempts.correct,
      total: attempts.total,
    })
    .from(attempts)
    .where(eq(attempts.userId, userId));
  const readiness = calculateLayerReadiness(rows);
  const unlocked: LearningLayer[] = ["trivia"];
  if (readiness.trivia >= 70) unlocked.push("180");
  if (readiness["180"] >= 70) unlocked.push("360");

  const proximity = getLayerProximity(readiness);
  if (proximity) {
    const preference = (
      await db
        .select({ enabled: layerAlertPreferences.enabled })
        .from(layerAlertPreferences)
        .where(
          and(
            eq(layerAlertPreferences.userId, userId),
            eq(layerAlertPreferences.layer, proximity.layer)
          )
        )
        .limit(1)
    )[0];
    const nextLabel = proximity.nextLayer === "180" ? "180" : "360";
    if (preference?.enabled !== 0) {
      const existing = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, userId),
            eq(notifications.type, "layer_progress"),
            sql`${notifications.message} like ${`%${proximity.layer}%`}`,
            sql`${notifications.createdAt} >= date_sub(now(), interval 7 day)`
          )
        )
        .limit(1);
      if (!existing[0]) {
        await db.insert(notifications).values({
          userId,
          type: "layer_progress",
          message: `Você está a ${proximity.points} ponto${proximity.points === 1 ? "" : "s"} de liberar a camada ${nextLabel}.`,
        });
      }
    }
  }

  return {
    readiness,
    unlocked,
    recommendedLayer: unlocked[unlocked.length - 1],
  };
}
