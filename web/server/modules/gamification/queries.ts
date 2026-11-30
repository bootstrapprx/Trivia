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

export async function awardXp(
  userId: number,
  amount: number,
  achievement?: { key: string; title: string; description: string }
) {
  const db = await getDb();
  if (!db) return getGamification(userId);
  const existing = await db
    .select()
    .from(gamificationProfiles)
    .where(eq(gamificationProfiles.userId, userId))
    .limit(1);
  const current = existing[0];
  const xp = (current?.xp ?? 0) + amount;
  const level = Math.max(1, Math.floor(xp / 500) + 1);
  if (current) {
    await db
      .update(gamificationProfiles)
      .set({ xp, level })
      .where(eq(gamificationProfiles.userId, userId));
  } else {
    await db
      .insert(gamificationProfiles)
      .values({ userId, xp, level, streakDays: 0 });
  }
  if (achievement) {
    await db.insert(achievements).values({ userId, ...achievement });
  }
  return getGamification(userId);
}
