import { and, asc, eq, sql } from "drizzle-orm";
import {
  achievements,
  attempts,
  gamificationProfiles,
  modules,
  studyGoals,
  tracks,
} from "../../../drizzle/schema";
import { getDb, type LearningLayer } from "../../_core/db";

export function calculateProgressPercent(
  plannedMinutes: number,
  completedMinutes: number
) {
  if (plannedMinutes <= 0) return 0;
  return Math.min(100, Math.round((completedMinutes / plannedMinutes) * 100));
}

export function calculateGoalXp(minutes: number) {
  return Math.max(10, Math.round(minutes / 5));
}

export function shouldAwardGoalXp(
  completing: boolean,
  rewardAlreadyEarned: boolean
) {
  return completing && !rewardAlreadyEarned;
}

export async function listGoals(userId: number, layer?: LearningLayer) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: studyGoals.id,
      userId: studyGoals.userId,
      goalDate: studyGoals.goalDate,
      title: studyGoals.title,
      layer: studyGoals.layer,
      moduleId: studyGoals.moduleId,
      moduleTitle: modules.title,
      activityType: studyGoals.activityType,
      minutes: studyGoals.minutes,
      completed: studyGoals.completed,
      createdAt: studyGoals.createdAt,
    })
    .from(studyGoals)
    .leftJoin(modules, eq(modules.id, studyGoals.moduleId))
    .where(
      layer
        ? and(eq(studyGoals.userId, userId), eq(studyGoals.layer, layer))
        : eq(studyGoals.userId, userId)
    )
    .orderBy(asc(studyGoals.goalDate));
}

export async function addGoal(
  userId: number,
  goalDate: string,
  title: string,
  minutes: number,
  layer: LearningLayer = "trivia",
  moduleId?: number,
  activityType: "aula" | "revisao" | "questoes" = "aula"
) {
  const db = await getDb();
  if (!db) return undefined;
  if (moduleId) {
    const module = (
      await db
        .select({ id: modules.id })
        .from(modules)
        .innerJoin(tracks, eq(tracks.id, modules.trackId))
        .where(
          and(
            eq(modules.id, moduleId),
            eq(tracks.layer, layer),
            eq(tracks.exam, "TCU")
          )
        )
        .limit(1)
    )[0];
    if (!module) return undefined;
  }
  const result = await db.insert(studyGoals).values({
    userId,
    goalDate,
    title,
    layer,
    moduleId: moduleId || null,
    activityType,
    minutes,
    completed: 0,
  });
  const rows = await db
    .select({
      id: studyGoals.id,
      userId: studyGoals.userId,
      goalDate: studyGoals.goalDate,
      title: studyGoals.title,
      layer: studyGoals.layer,
      moduleId: studyGoals.moduleId,
      moduleTitle: modules.title,
      activityType: studyGoals.activityType,
      minutes: studyGoals.minutes,
      completed: studyGoals.completed,
      createdAt: studyGoals.createdAt,
    })
    .from(studyGoals)
    .leftJoin(modules, eq(modules.id, studyGoals.moduleId))
    .where(eq(studyGoals.id, Number(result[0].insertId)))
    .limit(1);
  return rows[0];
}

export async function updateGoal(
  userId: number,
  goalId: number,
  changes: {
    goalDate: string;
    title: string;
    minutes: number;
    layer: LearningLayer;
    moduleId?: number;
    activityType: "aula" | "revisao" | "questoes";
  }
) {
  const db = await getDb();
  if (!db) return undefined;
  const current = (
    await db
      .select()
      .from(studyGoals)
      .where(and(eq(studyGoals.id, goalId), eq(studyGoals.userId, userId)))
      .limit(1)
  )[0];
  if (!current) return undefined;
  if (changes.moduleId) {
    const module = (
      await db
        .select({ id: modules.id })
        .from(modules)
        .innerJoin(tracks, eq(tracks.id, modules.trackId))
        .where(
          and(
            eq(modules.id, changes.moduleId),
            eq(tracks.layer, changes.layer),
            eq(tracks.exam, "TCU")
          )
        )
        .limit(1)
    )[0];
    if (!module) return undefined;
  }
  await db
    .update(studyGoals)
    .set({
      goalDate: changes.goalDate,
      title: changes.title,
      minutes: changes.minutes,
      layer: changes.layer,
      moduleId: changes.moduleId || null,
      activityType: changes.activityType,
    })
    .where(eq(studyGoals.id, goalId));
  return (
    await db
      .select({
        id: studyGoals.id,
        userId: studyGoals.userId,
        goalDate: studyGoals.goalDate,
        title: studyGoals.title,
        layer: studyGoals.layer,
        moduleId: studyGoals.moduleId,
        moduleTitle: modules.title,
        activityType: studyGoals.activityType,
        minutes: studyGoals.minutes,
        completed: studyGoals.completed,
        createdAt: studyGoals.createdAt,
      })
      .from(studyGoals)
      .leftJoin(modules, eq(modules.id, studyGoals.moduleId))
      .where(eq(studyGoals.id, goalId))
      .limit(1)
  )[0];
}

export async function toggleGoal(userId: number, goalId: number) {
  const db = await getDb();
  if (!db) return undefined;
  return db.transaction(async tx => {
    const current = await tx
      .select()
      .from(studyGoals)
      .where(and(eq(studyGoals.id, goalId), eq(studyGoals.userId, userId)))
      .limit(1)
      .for("update");
    if (!current[0]) return undefined;

    const completing = !current[0].completed;
    await tx
      .update(studyGoals)
      .set({ completed: completing ? 1 : 0 })
      .where(and(eq(studyGoals.id, goalId), eq(studyGoals.userId, userId)));

    if (completing) {
      const key = `goal-complete-${goalId}`;
      const earned = await tx
        .select({ id: achievements.id })
        .from(achievements)
        .where(and(eq(achievements.userId, userId), eq(achievements.key, key)))
        .limit(1);

      if (shouldAwardGoalXp(completing, Boolean(earned[0]))) {
        await tx
          .insert(gamificationProfiles)
          .values({ userId, xp: 0, level: 1, streakDays: 0 })
          .onDuplicateKeyUpdate({ set: { userId } });
        const profile = await tx
          .select()
          .from(gamificationProfiles)
          .where(eq(gamificationProfiles.userId, userId))
          .limit(1)
          .for("update");
        if (!profile[0])
          throw new Error("Could not lock the student's XP profile.");

        const xp = profile[0].xp + calculateGoalXp(current[0].minutes);
        await tx
          .update(gamificationProfiles)
          .set({ xp, level: Math.max(1, Math.floor(xp / 500) + 1) })
          .where(eq(gamificationProfiles.userId, userId));
        await tx.insert(achievements).values({
          userId,
          key,
          title: "Meta cumprida",
          description: `Concluiu: ${current[0].title}`,
        });
      }
    }

    const rows = await tx
      .select()
      .from(studyGoals)
      .where(and(eq(studyGoals.id, goalId), eq(studyGoals.userId, userId)))
      .limit(1);
    return rows[0];
  });
}

export async function getWeeklyProgress(
  userId: number,
  startDate: string,
  endDate: string,
  layer: LearningLayer = "trivia"
) {
  const db = await getDb();
  if (!db) {
    return {
      plannedMinutes: 0,
      completedMinutes: 0,
      completedGoals: 0,
      goalCount: 0,
      attemptMinutes: 0,
    };
  }
  const goals = await db
    .select()
    .from(studyGoals)
    .where(
      and(
        eq(studyGoals.userId, userId),
        eq(studyGoals.layer, layer),
        sql`${studyGoals.goalDate} >= ${startDate}`,
        sql`${studyGoals.goalDate} <= ${endDate}`
      )
    );
  const weekAttempts = await db
    .select({ minutes: sql<number>`coalesce(sum(${attempts.minutes}), 0)` })
    .from(attempts)
    .where(
      and(
        eq(attempts.userId, userId),
        eq(attempts.layer, layer),
        sql`${attempts.createdAt} >= ${startDate}`,
        sql`${attempts.createdAt} < date_add(${endDate}, interval 1 day)`
      )
    );
  return {
    plannedMinutes: goals.reduce((sum, goal) => sum + goal.minutes, 0),
    completedMinutes: goals
      .filter(goal => goal.completed)
      .reduce((sum, goal) => sum + goal.minutes, 0),
    completedGoals: goals.filter(goal => goal.completed).length,
    goalCount: goals.length,
    attemptMinutes: Number(weekAttempts[0]?.minutes || 0),
  };
}
