import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertStudyReminder, InsertUser, Module, Question, ShareCard, StudyReminder, adminPermissions, achievements, attempts, communityPosts, communityReplies, gamificationProfiles, layerAlertPreferences, modules, notifications, questionComments, questions, reviewItems, shareCardComments, shareCardPosts, shareCardReactions, shareCardReports, shareCards, studyGoals, studyReminders, studySummaries, subjects, tracks, users } from "../drizzle/schema";
import { ENV } from "./_core/env";
import type { NormalizedImport } from "./contentAdapter";
let _db: ReturnType<typeof drizzle> | null = null;

export function calculateContributionScore(posts: number, comments: number) {
  return Math.max(0, posts) * 3 + Math.max(0, comments) * 2;
}

export function calculateProgressPercent(plannedMinutes: number, completedMinutes: number) {
  if (plannedMinutes <= 0) return 0;
  return Math.min(100, Math.round((completedMinutes / plannedMinutes) * 100));
}
export function calculateGoalXp(minutes: number) { return Math.max(10, Math.round(minutes / 5)); }

export type AdminCapability = "import" | "moderate";
export function extractMentionTokens(body: string) { return (body.match(/@[A-Za-zÀ-ÿ0-9._-]+/g) || []).map(match => match.slice(1).toLowerCase()); }
export async function hasAdminCapability(userId: number, capability: AdminCapability) { const db = await getDb(); if (!db) return false; const row = (await db.select().from(adminPermissions).where(eq(adminPermissions.userId, userId)).limit(1))[0]; if (!row) return true; return capability === "import" ? row.canImportContent === 1 : row.canModerateFeed === 1; }
export async function listAdminPermissions() { const db = await getDb(); if (!db) return []; return db.select({ userId: adminPermissions.userId, name: users.name, email: users.email, canImportContent: adminPermissions.canImportContent, canModerateFeed: adminPermissions.canModerateFeed }).from(adminPermissions).leftJoin(users, eq(users.id, adminPermissions.userId)).orderBy(asc(users.name)); }
export async function upsertAdminPermissions(userId: number, canImportContent: boolean, canModerateFeed: boolean) { const db = await getDb(); if (!db) return undefined; const existing = (await db.select().from(adminPermissions).where(eq(adminPermissions.userId, userId)).limit(1))[0]; if (existing) await db.update(adminPermissions).set({ canImportContent: canImportContent ? 1 : 0, canModerateFeed: canModerateFeed ? 1 : 0 }).where(eq(adminPermissions.userId, userId)); else await db.insert(adminPermissions).values({ userId, canImportContent: canImportContent ? 1 : 0, canModerateFeed: canModerateFeed ? 1 : 0 }); return { userId, canImportContent, canModerateFeed }; }

export function isDestructiveModerationDecision(decision: "dismissed" | "removed") {
  return decision === "removed";
}

export function aggregateSubjectBreakdown(rows: Array<{ subjectBreakdown: string | null }>) {
  const result: Record<string, { correct: number; total: number }> = {};
  for (const row of rows) {
    if (!row.subjectBreakdown) continue;
    try {
      const breakdown = JSON.parse(row.subjectBreakdown) as Record<string, { correct: number; total: number }>;
      for (const [subject, value] of Object.entries(breakdown)) result[subject] = { correct: (result[subject]?.correct || 0) + value.correct, total: (result[subject]?.total || 0) + value.total };
    } catch { /* ignore malformed legacy metadata */ }
  }
  return result;
}

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try { _db = drizzle(process.env.DATABASE_URL); }
    catch (error) { console.warn("[Database] Failed to connect:", error); _db = null; }
  }
  return _db;
}
export async function importEducationalContent(content: NormalizedImport) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível.");
  const subjectIds = new Map<string, number>();
  let subjectsCreated = 0;
  for (const subject of content.subjects) {
    const existing = await db.select().from(subjects).where(eq(subjects.name, subject.name)).limit(1);
    const row = existing[0] || (await db.insert(subjects).values({ name: subject.name, slug: subject.slug || subject.name.toLowerCase().replace(/\W+/g, "-") }).then(async result => (await db.select().from(subjects).where(eq(subjects.id, Number(result[0].insertId))).limit(1))[0]));
    if (row) { subjectIds.set(subject.name, row.id); if (!existing[0]) subjectsCreated += 1; }
  }
  const ensureSubject = async (name: string) => { const known = subjectIds.get(name); if (known) return known; const existing = await db.select().from(subjects).where(eq(subjects.name, name)).limit(1); if (existing[0]) { subjectIds.set(name, existing[0].id); return existing[0].id; } const result = await db.insert(subjects).values({ name, slug: name.toLowerCase().replace(/\W+/g, "-") }); const id = Number(result[0].insertId); subjectIds.set(name, id); subjectsCreated += 1; return id; };
  let tracksCreated = 0; let modulesCreated = 0;
  for (const track of content.tracks) {
    const existing = track.source && track.sourceId ? (await db.select().from(tracks).where(and(eq(tracks.source, track.source), eq(tracks.sourceId, track.sourceId))).limit(1))[0] : undefined;
    let trackId: number;
    if (existing) { trackId = existing.id; await db.update(tracks).set({ title: track.title, exam: track.exam || "Concurso público", layer: track.layer || "trivia", description: track.description || null }).where(eq(tracks.id, trackId)); }
    else { const result = await db.insert(tracks).values({ title: track.title, exam: track.exam || "Concurso público", layer: track.layer || "trivia", source: track.source || null, sourceId: track.sourceId || null, description: track.description || null }); trackId = Number(result[0].insertId); tracksCreated += 1; }
    for (const module of track.modules || []) {
      const subjectId = await ensureSubject(module.subject);
      const existingModule = module.source && module.sourceId ? (await db.select().from(modules).where(and(eq(modules.source, module.source), eq(modules.sourceId, module.sourceId))).limit(1))[0] : undefined;
      if (existingModule) await db.update(modules).set({ trackId, subjectId, title: module.title, type: module.type || "aula", durationMinutes: module.durationMinutes || 25, orderIndex: module.orderIndex || modulesCreated + 1, videoUrl: module.url || null }).where(eq(modules.id, existingModule.id));
      else { await db.insert(modules).values({ trackId, subjectId, title: module.title, type: module.type || "aula", durationMinutes: module.durationMinutes || 25, orderIndex: module.orderIndex || modulesCreated + 1, videoUrl: module.url || null, source: module.source || null, sourceId: module.sourceId || null }); modulesCreated += 1; }
    }
  }
  let questionsCreated = 0;
  for (const question of content.questions) {
    const subjectId = await ensureSubject(question.subject);
    const existing = question.source && question.sourceId ? (await db.select().from(questions).where(and(eq(questions.source, question.source), eq(questions.sourceId, question.sourceId))).limit(1))[0] : undefined;
    if (existing) await db.update(questions).set({ board: question.board, subjectId, topic: question.topic, difficulty: question.difficulty, prompt: question.prompt, options: JSON.stringify(question.options), answerIndex: question.answerIndex, explanation: question.explanation }).where(eq(questions.id, existing.id));
    else { await db.insert(questions).values({ board: question.board, subjectId, topic: question.topic, difficulty: question.difficulty, prompt: question.prompt, options: JSON.stringify(question.options), answerIndex: question.answerIndex, explanation: question.explanation, source: question.source || null, sourceId: question.sourceId || null }); questionsCreated += 1; }
  }
  return { subjectsCreated, tracksCreated, modulesCreated, questionsCreated };
}
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  type TextField = (typeof textFields)[number];
  for (const field of textFields) {
    if (user[field] === undefined) continue;
    values[field] = user[field] ?? null;
    updateSet[field] = user[field] ?? null;
  }
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function listQuestions(subjectId?: number): Promise<Question[]> {
  const db = await getDb();
  if (!db) return [];
  const query = db.select().from(questions);
  return subjectId ? query.where(eq(questions.subjectId, subjectId)).orderBy(asc(questions.id)) : query.orderBy(asc(questions.id));
}

export async function generateExamQuestions(board: string, subjectNames: string[], difficulty?: "Básica" | "Intermediária" | "Avançada") {
  const db = await getDb();
  if (!db) return [];
  const subjectRows = subjectNames.length ? await db.select().from(subjects).where(inArray(subjects.name, subjectNames)) : [];
  const filters = [eq(questions.board, board)];
  if (subjectRows.length) filters.push(inArray(questions.subjectId, subjectRows.map(row => row.id)));
  if (difficulty) filters.push(eq(questions.difficulty, difficulty));
  return db.select().from(questions).where(and(...filters)).orderBy(asc(questions.id)).limit(50);
}

export type LearningLayer = "180" | "trivia" | "360";
export const learningLayerOrder: LearningLayer[] = ["trivia", "180", "360"];
export function calculateLayerReadiness(attemptRows: Array<{ layer: LearningLayer; correct: number; total: number }>) { const result = { "180": 0, trivia: 0, "360": 0 } as Record<LearningLayer, number>; for (const layer of learningLayerOrder) { const rows = attemptRows.filter(row => row.layer === layer); result[layer] = rows.length ? Math.min(100, Math.round(rows.reduce((sum, row) => sum + (row.total ? row.correct / row.total * 100 : 0), 0) / rows.length)) : 0; } return result; }
export function getLayerProximity(readiness: Record<LearningLayer, number>) { for (const layer of ["trivia", "180"] as LearningLayer[]) { if (readiness[layer] >= 60 && readiness[layer] < 70) return { layer, points: 70 - readiness[layer], nextLayer: layer === "trivia" ? "180" as LearningLayer : "360" as LearningLayer }; } return undefined; }
export async function getLayerProgress(userId: number) { const db = await getDb(); if (!db) return { readiness: { "180": 0, trivia: 0, "360": 0 }, unlocked: ["trivia"] as LearningLayer[], recommendedLayer: "trivia" as LearningLayer }; const rows = await db.select({ layer: attempts.layer, correct: attempts.correct, total: attempts.total }).from(attempts).where(eq(attempts.userId, userId)); const readiness = calculateLayerReadiness(rows); const unlocked: LearningLayer[] = ["trivia"]; if (readiness.trivia >= 70) unlocked.push("180"); if (readiness["180"] >= 70) unlocked.push("360"); const proximity = getLayerProximity(readiness); if (proximity) { const preference = (await db.select({ enabled: layerAlertPreferences.enabled }).from(layerAlertPreferences).where(and(eq(layerAlertPreferences.userId, userId), eq(layerAlertPreferences.layer, proximity.layer))).limit(1))[0]; const nextLabel = proximity.nextLayer === "180" ? "180" : "360"; if (preference?.enabled !== 0) { const existing = await db.select({ id: notifications.id }).from(notifications).where(and(eq(notifications.userId, userId), eq(notifications.type, "layer_progress"), sql`${notifications.message} like ${`%${proximity.layer}%`}`, sql`${notifications.createdAt} >= date_sub(now(), interval 7 day)`)).limit(1); if (!existing[0]) await db.insert(notifications).values({ userId, type: "layer_progress", message: `Você está a ${proximity.points} ponto${proximity.points === 1 ? "" : "s"} de liberar a camada ${nextLabel}.` }); } } return { readiness, unlocked, recommendedLayer: unlocked[unlocked.length - 1] }; }
export async function getPrimaryTrack(layer: LearningLayer = "trivia") {
  const db = await getDb();
  type TrackModule = Module & { subjectName: string | null };
  if (!db) return { track: undefined, modules: [] as TrackModule[] };
  const tcuRows = await db.select().from(tracks).where(and(eq(tracks.exam, "TCU"), eq(tracks.layer, layer))).limit(1);
  const track = tcuRows[0] || (await db.select().from(tracks).where(eq(tracks.layer, layer)).orderBy(asc(tracks.id)).limit(1))[0];
  if (!track) return { track, modules: [] as TrackModule[] };
  const moduleRows = await db.select({ id: modules.id, trackId: modules.trackId, subjectId: modules.subjectId, subjectName: subjects.name, title: modules.title, type: modules.type, durationMinutes: modules.durationMinutes, orderIndex: modules.orderIndex, videoUrl: modules.videoUrl }).from(modules).leftJoin(subjects, eq(subjects.id, modules.subjectId)).where(eq(modules.trackId, track.id)).orderBy(asc(modules.orderIndex));
  return { track, modules: moduleRows };
}

export async function addReviewItem(userId: number, questionId: number) {
  const db = await getDb();
  if (!db) return;
  await db.insert(reviewItems).values({ userId, questionId, status: "open" });
}

export async function listReviewItems(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: reviewItems.id, questionId: reviewItems.questionId, status: reviewItems.status, topic: questions.topic, difficulty: questions.difficulty, explanation: questions.explanation }).from(reviewItems).innerJoin(questions, eq(questions.id, reviewItems.questionId)).where(and(eq(reviewItems.userId, userId), eq(reviewItems.status, "open"))).orderBy(asc(reviewItems.createdAt));
}

export async function recordAttempt(userId: number, title: string, correct: number, total: number, minutes: number, subjectBreakdown?: Record<string, { correct: number; total: number }>, incorrectQuestionIds: number[] = [], layer: LearningLayer = "trivia") {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(attempts).values({ userId, title, layer, correct, total, minutes, subjectBreakdown: subjectBreakdown ? JSON.stringify(subjectBreakdown) : null, incorrectQuestionIds: incorrectQuestionIds.length ? JSON.stringify(incorrectQuestionIds) : null });
  if (incorrectQuestionIds.length) for (const questionId of incorrectQuestionIds) await db.insert(reviewItems).values({ userId, questionId, status: "open" });
  const rows = await db.select().from(attempts).where(eq(attempts.id, Number(result[0].insertId))).limit(1);
  return rows[0];
}

export async function listAttempts(userId: number, layer?: LearningLayer) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(attempts).where(layer ? and(eq(attempts.userId, userId), eq(attempts.layer, layer)) : eq(attempts.userId, userId)).orderBy(desc(attempts.createdAt));
}

export async function getTutorContext(userId: number) {
  const rows = await listAttempts(userId);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const correct = rows.reduce((sum, row) => sum + row.correct, 0);
  const subjectTotals = aggregateSubjectBreakdown(rows);
  const weakest = Object.entries(subjectTotals).sort((a, b) => (a[1].correct / Math.max(1, a[1].total)) - (b[1].correct / Math.max(1, b[1].total)))[0];
  return { attempts: rows.length, average: total ? Math.round((correct / total) * 100) : 0, weakestSubject: weakest?.[0] || "Direito Constitucional", subjectBreakdown: subjectTotals };
}

export async function getGamification(userId: number) {
  const db = await getDb();
  if (!db) return { profile: undefined, achievements: [] };
  const profiles = await db.select().from(gamificationProfiles).where(eq(gamificationProfiles.userId, userId)).limit(1);
  const earned = await db.select().from(achievements).where(eq(achievements.userId, userId)).orderBy(desc(achievements.earnedAt));
  return { profile: profiles[0], achievements: earned };
}

export async function awardXp(userId: number, amount: number, achievement?: { key: string; title: string; description: string }) {
  const db = await getDb();
  if (!db) return getGamification(userId);
  const existing = await db.select().from(gamificationProfiles).where(eq(gamificationProfiles.userId, userId)).limit(1);
  const current = existing[0];
  const xp = (current?.xp ?? 0) + amount;
  const level = Math.max(1, Math.floor(xp / 500) + 1);
  if (current) await db.update(gamificationProfiles).set({ xp, level }).where(eq(gamificationProfiles.userId, userId));
  else await db.insert(gamificationProfiles).values({ userId, xp, level, streakDays: 0 });
  if (achievement) await db.insert(achievements).values({ userId, ...achievement });
  return getGamification(userId);
}

export async function listCommunityPosts() { const db = await getDb(); if (!db) return []; return db.select({ id: communityPosts.id, userId: communityPosts.userId, author: users.name, title: communityPosts.title, body: communityPosts.body, tag: communityPosts.tag, createdAt: communityPosts.createdAt, replyCount: sql<number>`count(distinct community_replies.id)` }).from(communityPosts).leftJoin(users, eq(users.id, communityPosts.userId)).leftJoin(communityReplies, eq(communityReplies.postId, communityPosts.id)).groupBy(communityPosts.id, communityPosts.userId, users.name, communityPosts.title, communityPosts.body, communityPosts.tag, communityPosts.createdAt).orderBy(desc(communityPosts.createdAt)); }
export async function addCommunityPost(userId: number, title: string, body: string, tag: string) { const db = await getDb(); if (!db) return undefined; const result = await db.insert(communityPosts).values({ userId, title, body, tag }); const rows = await db.select().from(communityPosts).where(eq(communityPosts.id, Number(result[0].insertId))).limit(1); return rows[0]; }
export async function listCommunityLeaderboard() { const db = await getDb(); if (!db) return []; const rows = await db.select({ userId: users.id, name: users.name, posts: sql<number>`count(distinct community_posts.id)`, comments: sql<number>`count(distinct community_replies.id)` }).from(users).leftJoin(communityPosts, eq(communityPosts.userId, users.id)).leftJoin(communityReplies, eq(communityReplies.userId, users.id)).groupBy(users.id, users.name).orderBy(desc(sql`count(distinct community_posts.id) * 3 + count(distinct community_replies.id) * 2`)).limit(8); return rows.map((row, index) => ({ ...row, score: calculateContributionScore(Number(row.posts || 0), Number(row.comments || 0)), position: index + 1 })); }
export async function listCommunityReplies(postId: number) { const db = await getDb(); if (!db) return []; return db.select({ id: communityReplies.id, postId: communityReplies.postId, body: communityReplies.body, author: users.name, userId: communityReplies.userId, createdAt: communityReplies.createdAt }).from(communityReplies).leftJoin(users, eq(users.id, communityReplies.userId)).where(eq(communityReplies.postId, postId)).orderBy(asc(communityReplies.createdAt)); }
export async function addCommunityReply(userId: number, postId: number, body: string) { const db = await getDb(); if (!db) return undefined; const post = await db.select({ id: communityPosts.id }).from(communityPosts).where(eq(communityPosts.id, postId)).limit(1); if (!post[0]) return undefined; const result = await db.insert(communityReplies).values({ postId, userId, body }); const rows = await db.select().from(communityReplies).where(eq(communityReplies.id, Number(result[0].insertId))).limit(1); return rows[0]; }
export async function listComments(questionId: number) { const db = await getDb(); if (!db) return []; return db.select().from(questionComments).where(eq(questionComments.questionId, questionId)).orderBy(asc(questionComments.createdAt)); }
export async function addComment(userId: number, questionId: number, body: string) { const db = await getDb(); if (!db) return undefined; const result = await db.insert(questionComments).values({ userId, questionId, body }); const rows = await db.select().from(questionComments).where(eq(questionComments.id, Number(result[0].insertId))).limit(1); return rows[0]; }
export async function listGoals(userId: number, layer?: LearningLayer) { const db = await getDb(); if (!db) return []; return db.select({ id: studyGoals.id, userId: studyGoals.userId, goalDate: studyGoals.goalDate, title: studyGoals.title, layer: studyGoals.layer, moduleId: studyGoals.moduleId, moduleTitle: modules.title, activityType: studyGoals.activityType, minutes: studyGoals.minutes, completed: studyGoals.completed, createdAt: studyGoals.createdAt }).from(studyGoals).leftJoin(modules, eq(modules.id, studyGoals.moduleId)).where(layer ? and(eq(studyGoals.userId, userId), eq(studyGoals.layer, layer)) : eq(studyGoals.userId, userId)).orderBy(asc(studyGoals.goalDate)); }
export async function addGoal(userId: number, goalDate: string, title: string, minutes: number, layer: LearningLayer = "trivia", moduleId?: number, activityType: "aula" | "revisao" | "questoes" = "aula") { const db = await getDb(); if (!db) return undefined; if (moduleId) { const module = (await db.select({ id: modules.id }).from(modules).innerJoin(tracks, eq(tracks.id, modules.trackId)).where(and(eq(modules.id, moduleId), eq(tracks.layer, layer), eq(tracks.exam, "TCU"))).limit(1))[0]; if (!module) return undefined; } const result = await db.insert(studyGoals).values({ userId, goalDate, title, layer, moduleId: moduleId || null, activityType, minutes, completed: 0 }); const rows = await db.select({ id: studyGoals.id, userId: studyGoals.userId, goalDate: studyGoals.goalDate, title: studyGoals.title, layer: studyGoals.layer, moduleId: studyGoals.moduleId, moduleTitle: modules.title, activityType: studyGoals.activityType, minutes: studyGoals.minutes, completed: studyGoals.completed, createdAt: studyGoals.createdAt }).from(studyGoals).leftJoin(modules, eq(modules.id, studyGoals.moduleId)).where(eq(studyGoals.id, Number(result[0].insertId))).limit(1); return rows[0]; }
export async function updateGoal(userId: number, goalId: number, changes: { goalDate: string; title: string; minutes: number; layer: LearningLayer; moduleId?: number; activityType: "aula" | "revisao" | "questoes" }) { const db = await getDb(); if (!db) return undefined; const current = (await db.select().from(studyGoals).where(and(eq(studyGoals.id, goalId), eq(studyGoals.userId, userId))).limit(1))[0]; if (!current) return undefined; if (changes.moduleId) { const module = (await db.select({ id: modules.id }).from(modules).innerJoin(tracks, eq(tracks.id, modules.trackId)).where(and(eq(modules.id, changes.moduleId), eq(tracks.layer, changes.layer), eq(tracks.exam, "TCU"))).limit(1))[0]; if (!module) return undefined; } await db.update(studyGoals).set({ goalDate: changes.goalDate, title: changes.title, minutes: changes.minutes, layer: changes.layer, moduleId: changes.moduleId || null, activityType: changes.activityType }).where(eq(studyGoals.id, goalId)); return (await db.select({ id: studyGoals.id, userId: studyGoals.userId, goalDate: studyGoals.goalDate, title: studyGoals.title, layer: studyGoals.layer, moduleId: studyGoals.moduleId, moduleTitle: modules.title, activityType: studyGoals.activityType, minutes: studyGoals.minutes, completed: studyGoals.completed, createdAt: studyGoals.createdAt }).from(studyGoals).leftJoin(modules, eq(modules.id, studyGoals.moduleId)).where(eq(studyGoals.id, goalId)).limit(1))[0]; }
export async function toggleGoal(userId: number, goalId: number) { const db = await getDb(); if (!db) return undefined; const current = await db.select().from(studyGoals).where(and(eq(studyGoals.id, goalId), eq(studyGoals.userId, userId))).limit(1); if (!current[0]) return undefined; const completing = !current[0].completed; await db.update(studyGoals).set({ completed: completing ? 1 : 0 }).where(eq(studyGoals.id, goalId)); if (completing) { const key = `goal-complete-${goalId}`; const earned = await db.select({ id: achievements.id }).from(achievements).where(and(eq(achievements.userId, userId), eq(achievements.key, key))).limit(1); await awardXp(userId, calculateGoalXp(current[0].minutes), earned[0] ? undefined : { key, title: "Meta cumprida", description: `Concluiu: ${current[0].title}` }); } const rows = await db.select().from(studyGoals).where(eq(studyGoals.id, goalId)).limit(1); return rows[0]; }
export async function getWeeklyProgress(userId: number, startDate: string, endDate: string, layer: LearningLayer = "trivia") { const db = await getDb(); if (!db) return { plannedMinutes: 0, completedMinutes: 0, completedGoals: 0, goalCount: 0, attemptMinutes: 0 }; const goals = await db.select().from(studyGoals).where(and(eq(studyGoals.userId, userId), eq(studyGoals.layer, layer), sql`${studyGoals.goalDate} >= ${startDate}`, sql`${studyGoals.goalDate} <= ${endDate}`)); const weekAttempts = await db.select({ minutes: sql<number>`coalesce(sum(${attempts.minutes}), 0)` }).from(attempts).where(and(eq(attempts.userId, userId), eq(attempts.layer, layer), sql`${attempts.createdAt} >= ${startDate}`, sql`${attempts.createdAt} < date_add(${endDate}, interval 1 day)`)); return { plannedMinutes: goals.reduce((sum, goal) => sum + goal.minutes, 0), completedMinutes: goals.filter(goal => goal.completed).reduce((sum, goal) => sum + goal.minutes, 0), completedGoals: goals.filter(goal => goal.completed).length, goalCount: goals.length, attemptMinutes: Number(weekAttempts[0]?.minutes || 0) }; }
export async function listSubjects() { const db = await getDb(); if (!db) return []; return db.select().from(subjects).orderBy(asc(subjects.name)); }
export async function listStudySummaries(userId: number) { const db = await getDb(); if (!db) return []; return db.select({ id: studySummaries.id, title: studySummaries.title, fileUrl: studySummaries.fileUrl, fileSize: studySummaries.fileSize, createdAt: studySummaries.createdAt, subjectId: studySummaries.subjectId, subject: subjects.name }).from(studySummaries).leftJoin(subjects, eq(subjects.id, studySummaries.subjectId)).where(eq(studySummaries.userId, userId)).orderBy(desc(studySummaries.createdAt)); }
export async function addStudySummary(summary: { userId: number; subjectId: number; title: string; fileKey: string; fileUrl: string; fileSize: number }) { const db = await getDb(); if (!db) return undefined; const result = await db.insert(studySummaries).values(summary); const rows = await db.select().from(studySummaries).where(eq(studySummaries.id, Number(result[0].insertId))).limit(1); return rows[0]; }

export async function listShareCards(userId: number): Promise<ShareCard[]> { const db = await getDb(); if (!db) return []; return db.select().from(shareCards).where(eq(shareCards.userId, userId)).orderBy(desc(shareCards.createdAt)).limit(30); }
export async function createShareCard(card: Omit<typeof shareCards.$inferInsert, "id" | "createdAt">) { const db = await getDb(); if (!db) return undefined; const result = await db.insert(shareCards).values(card); const rows = await db.select().from(shareCards).where(eq(shareCards.id, Number(result[0].insertId))).limit(1); return rows[0]; }
export async function updateShareCard(userId: number, cardId: number, changes: Partial<Omit<typeof shareCards.$inferInsert, "id" | "userId" | "createdAt">>) { const db = await getDb(); if (!db) return undefined; await db.update(shareCards).set(changes).where(and(eq(shareCards.id, cardId), eq(shareCards.userId, userId))); const rows = await db.select().from(shareCards).where(and(eq(shareCards.id, cardId), eq(shareCards.userId, userId))).limit(1); return rows[0]; }
export async function deleteShareCard(userId: number, cardId: number) { const db = await getDb(); if (!db) return undefined; await db.delete(shareCards).where(and(eq(shareCards.id, cardId), eq(shareCards.userId, userId))); return { success: true }; }
export async function listPublicShareCards(userId?: number) { const db = await getDb(); if (!db) return []; const posts = await db.select().from(shareCardPosts).orderBy(desc(shareCardPosts.createdAt)).limit(40); const reactions = await db.select().from(shareCardReactions); return posts.map(post => ({ ...post, likes: reactions.filter(reaction => reaction.postId === post.id && reaction.type === "like").length, celebrates: reactions.filter(reaction => reaction.postId === post.id && reaction.type === "celebrate").length, reacted: userId ? reactions.filter(reaction => reaction.postId === post.id && reaction.userId === userId).map(reaction => reaction.type) : [] })); }
export async function publishShareCard(userId: number, cardId: number) { const db = await getDb(); if (!db) return undefined; const source = (await db.select().from(shareCards).where(and(eq(shareCards.id, cardId), eq(shareCards.userId, userId))).limit(1))[0]; if (!source) return undefined; const result = await db.insert(shareCardPosts).values({ userId, shareCardId: source.id, title: source.title, format: source.format, theme: source.theme, imageData: source.imageData, score: source.score, streak: source.streak }); const rows = await db.select().from(shareCardPosts).where(eq(shareCardPosts.id, Number(result[0].insertId))).limit(1); return rows[0]; }
export async function toggleShareCardReaction(userId: number, postId: number, type: "like" | "celebrate") { const db = await getDb(); if (!db) return undefined; const existing = await db.select().from(shareCardReactions).where(and(eq(shareCardReactions.postId, postId), eq(shareCardReactions.userId, userId), eq(shareCardReactions.type, type))).limit(1); if (existing[0]) await db.delete(shareCardReactions).where(eq(shareCardReactions.id, existing[0].id)); else await db.insert(shareCardReactions).values({ postId, userId, type }); return { active: !existing[0] }; }
export async function listShareCardComments(postId: number) { const db = await getDb(); if (!db) return []; return db.select({ id: shareCardComments.id, postId: shareCardComments.postId, userId: shareCardComments.userId, parentId: shareCardComments.parentId, author: users.name, body: shareCardComments.body, mentions: shareCardComments.mentions, createdAt: shareCardComments.createdAt }).from(shareCardComments).leftJoin(users, eq(users.id, shareCardComments.userId)).where(eq(shareCardComments.postId, postId)).orderBy(asc(shareCardComments.createdAt)); }
export async function addShareCardComment(userId: number, postId: number, body: string, parentId?: number) { const db = await getDb(); if (!db) return undefined; const post = (await db.select({ id: shareCardPosts.id, ownerId: shareCardPosts.userId }).from(shareCardPosts).where(eq(shareCardPosts.id, postId)).limit(1))[0]; if (!post) return undefined; const names = extractMentionTokens(body); const allUsers = await db.select({ id: users.id, name: users.name }).from(users); const mentioned = allUsers.filter(user => user.name && names.includes(user.name.split(" ")[0].toLowerCase())); const mentions = mentioned.map(user => user.id); const result = await db.insert(shareCardComments).values({ postId, userId, parentId: parentId || null, body, mentions: JSON.stringify(mentions) }); const recipients = new Set([post.ownerId, ...mentioned.map(user => user.id)]); recipients.delete(userId); for (const recipient of Array.from(recipients)) await db.insert(notifications).values({ userId: recipient, actorId: userId, postId, type: "comment", message: mentioned.some(user => user.id === recipient) ? "Você foi mencionado em um comentário." : "Alguém comentou no seu card de ranking." }); return (await db.select().from(shareCardComments).where(eq(shareCardComments.id, Number(result[0].insertId))).limit(1))[0]; }
export async function listNotifications(userId: number) { const db = await getDb(); if (!db) return []; return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(40); }
export async function markNotificationsRead(userId: number) { const db = await getDb(); if (!db) return { success: true }; await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), sql`${notifications.readAt} is null`)); return { success: true }; }
export async function listLayerAlertPreferences(userId: number) { const db = await getDb(); if (!db) return (["180", "trivia", "360"] as LearningLayer[]).map(layer => ({ layer, enabled: 1 })); const rows = await db.select({ layer: layerAlertPreferences.layer, enabled: layerAlertPreferences.enabled }).from(layerAlertPreferences).where(eq(layerAlertPreferences.userId, userId)); return (["180", "trivia", "360"] as LearningLayer[]).map(layer => ({ layer, enabled: rows.find(row => row.layer === layer)?.enabled ?? 1 })); }
export async function updateLayerAlertPreference(userId: number, layer: LearningLayer, enabled: boolean) { const db = await getDb(); if (!db) return { layer, enabled: enabled ? 1 : 0 }; const existing = (await db.select({ id: layerAlertPreferences.id }).from(layerAlertPreferences).where(and(eq(layerAlertPreferences.userId, userId), eq(layerAlertPreferences.layer, layer))).limit(1))[0]; if (existing) await db.update(layerAlertPreferences).set({ enabled: enabled ? 1 : 0 }).where(eq(layerAlertPreferences.id, existing.id)); else await db.insert(layerAlertPreferences).values({ userId, layer, enabled: enabled ? 1 : 0 }); return { layer, enabled: enabled ? 1 : 0 }; }
export async function createShareCardReport(reporterId: number, postId: number, reason: string) { const db = await getDb(); if (!db) return undefined; const post = (await db.select({ id: shareCardPosts.id, ownerId: shareCardPosts.userId }).from(shareCardPosts).where(eq(shareCardPosts.id, postId)).limit(1))[0]; if (!post) return undefined; const result = await db.insert(shareCardReports).values({ postId, reporterId, reason, status: "pending" }); if (post.ownerId !== reporterId) await db.insert(notifications).values({ userId: post.ownerId, actorId: reporterId, postId, type: "report", message: "Seu card foi encaminhado para moderação." }); return (await db.select().from(shareCardReports).where(eq(shareCardReports.id, Number(result[0].insertId))).limit(1))[0]; }
export async function listShareCardReports(filters?: { status?: "pending" | "reviewed" | "removed" | "dismissed"; reason?: string; from?: Date; to?: Date }) { const db = await getDb(); if (!db) return []; const conditions = []; if (filters?.status) conditions.push(eq(shareCardReports.status, filters.status)); if (filters?.reason) conditions.push(sql`lower(${shareCardReports.reason}) like ${`%${filters.reason.toLowerCase()}%`}`); if (filters?.from) conditions.push(sql`${shareCardReports.createdAt} >= ${filters.from}`); if (filters?.to) conditions.push(sql`${shareCardReports.createdAt} <= ${filters.to}`); return db.select({ id: shareCardReports.id, postId: shareCardReports.postId, reason: shareCardReports.reason, status: shareCardReports.status, createdAt: shareCardReports.createdAt, title: shareCardPosts.title }).from(shareCardReports).innerJoin(shareCardPosts, eq(shareCardPosts.id, shareCardReports.postId)).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(shareCardReports.createdAt)); }
export async function reviewShareCardReport(adminId: number, reportId: number, decision: "dismissed" | "removed") { const db = await getDb(); if (!db) return undefined; const report = (await db.select().from(shareCardReports).where(eq(shareCardReports.id, reportId)).limit(1))[0]; if (!report) return undefined; await db.update(shareCardReports).set({ status: decision, reviewedBy: adminId, reviewedAt: new Date() }).where(eq(shareCardReports.id, reportId)); if (decision === "removed") await db.delete(shareCardPosts).where(eq(shareCardPosts.id, report.postId)); return { success: true, decision }; }

export async function getStudyReminders(userId: number): Promise<StudyReminder[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(studyReminders).where(eq(studyReminders.userId, userId)).orderBy(desc(studyReminders.createdAt));
}

export async function createStudyReminder(reminder: InsertStudyReminder): Promise<StudyReminder | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(studyReminders).values(reminder);
  const id = Number(result[0].insertId);
  const rows = await db.select().from(studyReminders).where(eq(studyReminders.id, id)).limit(1);
  return rows[0];
}

export async function updateStudyReminderTask(reminderId: number, taskUid: string, nextExecutionAt?: Date | null) {
  const db = await getDb();
  if (!db) return;
  await db.update(studyReminders).set({ scheduleCronTaskUid: taskUid, nextExecutionAt: nextExecutionAt ?? null }).where(eq(studyReminders.id, reminderId));
}

export async function getReminderByTaskUid(taskUid: string) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(studyReminders).where(eq(studyReminders.scheduleCronTaskUid, taskUid)).limit(1);
  return rows[0];
}

export async function touchReminder(reminderId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(studyReminders).set({ updatedAt: new Date() }).where(eq(studyReminders.id, reminderId));
}
