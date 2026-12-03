import { and, eq, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import {
  layerMinQuestions,
  layerPassPercent,
} from "../../../shared/learningLayers";
import {
  attempts,
  layerAlertPreferences,
  notifications,
} from "../../../drizzle/schema";
import { getDb, type LearningLayer, learningLayerOrder } from "../../_core/db";

export { type LearningLayer, learningLayerOrder };

type Assessment = {
  layer: LearningLayer;
  correct: number;
  total: number;
  layerAssessment: number;
};

export function calculateLayerReadiness(attemptRows: Assessment[]) {
  const result: Record<LearningLayer, number> = {
    trivia: 0,
    "180": 0,
    "360": 0,
  };
  for (const row of attemptRows) {
    if (
      row.layerAssessment !== 1 ||
      row.total < layerMinQuestions ||
      row.correct > row.total
    )
      continue;
    result[row.layer] = Math.max(
      result[row.layer],
      Math.floor((row.correct * 100) / row.total)
    );
  }
  return result;
}

export function getUnlockedLayers(readiness: Record<LearningLayer, number>) {
  const unlocked: LearningLayer[] = ["trivia"];
  for (let i = 1; i < learningLayerOrder.length; i++) {
    if (readiness[learningLayerOrder[i - 1]] < layerPassPercent) break;
    unlocked.push(learningLayerOrder[i]);
  }
  return unlocked;
}

export function getLayerProximity(readiness: Record<LearningLayer, number>) {
  const index = getUnlockedLayers(readiness).length - 1;
  const layer = learningLayerOrder[index];
  const nextLayer = learningLayerOrder[index + 1];
  const points = layerPassPercent - readiness[layer];
  return nextLayer && points <= 10 ? { layer, points, nextLayer } : undefined;
}

async function getVerifiedReadiness(userId: number) {
  const db = await getDb();
  if (!db) return calculateLayerReadiness([]);
  const rows = await db
    .select({
      layer: attempts.layer,
      correct: attempts.correct,
      total: attempts.total,
      layerAssessment: attempts.layerAssessment,
    })
    .from(attempts)
    .where(and(eq(attempts.userId, userId), eq(attempts.layerAssessment, 1)));
  return calculateLayerReadiness(rows);
}

export async function requireUnlockedLayer(
  layer: LearningLayer,
  userId?: number
) {
  if (layer === "trivia") return;
  if (
    userId &&
    getUnlockedLayers(await getVerifiedReadiness(userId)).includes(layer)
  )
    return;
  throw new TRPCError({
    code: "FORBIDDEN",
    message:
      "Conclua a avaliação da camada anterior no Trivia para desbloquear este conteúdo.",
  });
}

export async function getLayerProgress(userId: number) {
  const readiness = await getVerifiedReadiness(userId);
  const unlocked = getUnlockedLayers(readiness);
  const db = await getDb();
  const proximity = getLayerProximity(readiness);
  if (db && proximity) {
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
