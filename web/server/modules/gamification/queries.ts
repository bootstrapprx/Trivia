import { desc, eq } from "drizzle-orm";
import { achievements, gamificationProfiles } from "../../../drizzle/schema";
import { getDb } from "../../_core/db";

export async function getGamification(userId: number) {
  const db = await getDb();
  if (!db) return { profile: undefined, achievements: [] };
  const profiles = await db
    .select()
    .from(gamificationProfiles)
    .where(eq(gamificationProfiles.userId, userId))
    .limit(1);
  const earned = await db
    .select()
    .from(achievements)
    .where(eq(achievements.userId, userId))
    .orderBy(desc(achievements.earnedAt));
  return { profile: profiles[0], achievements: earned };
}
