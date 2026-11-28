import { parse as parseCookie } from "cookie";
import { TRPCError } from "@trpc/server";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { createHeartbeatJob } from "./_core/heartbeat";
import { invokeLLM } from "./_core/llm";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, professorProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { addComment, addCommunityPost, addCommunityReply, addGoal, addReviewItem, addStudySummary, awardXp, createProfessorMaterial, createShareCard, createStudyReminder, deleteProfessorMaterial, deleteShareCard, generateExamQuestions, getCatalogCounts, getGamification, getLayerProgress, getPrimaryTrack, getProfessorDashboardStats, getStudyReminders, getTutorContext, getWeeklyProgress, hasAdminCapability, importEducationalContent, listAdminPermissions, listAttempts, listComments, listCommunityLeaderboard, listCommunityPosts, listCommunityReplies, listGoals, listLayerAlertPreferences, listNotifications, listProfessorMaterials, listPublicShareCards, listQuestions, listReviewItems, listShareCardComments, listShareCardReports, listShareCards, listStudySummaries, listSubjects, markNotificationsRead, publishShareCard, recordAttempt, reviewShareCardReport, setQuestionCommentPinned, toggleGoal, toggleShareCardReaction, updateGoal, updateLayerAlertPreference, updateShareCard, updateStudyReminderTask, upsertAdminPermissions, addShareCardComment, createShareCardReport } from "./db";
import { buildTutorMessages } from "./tutorPrompt";
import { normalizeContent, parseContentPayload } from "./contentAdapter";
import { storagePut } from "./storage";
import { fetchTriviaFromFrappe, getFrappeLmsStatus, previewTriviaFromFrappe } from "./frappeLms";
const importAdminProcedure = adminProcedure.use(async ({ ctx, next }) => { if (!(await hasAdminCapability(ctx.user.id, "import"))) throw new TRPCError({ code: "FORBIDDEN", message: "Você não tem permissão para importar conteúdo." }); return next({ ctx }); });
const moderateAdminProcedure = adminProcedure.use(async ({ ctx, next }) => { if (!(await hasAdminCapability(ctx.user.id, "moderate"))) throw new TRPCError({ code: "FORBIDDEN", message: "Você não tem permissão para moderar o feed." }); return next({ ctx }); });

import { z } from "zod";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  content: router({
    questions: publicProcedure.input(z.object({ subjectId: z.number().optional(), board: z.string().optional(), difficulty: z.enum(["Básica", "Intermediária", "Avançada"]).optional() }).optional()).query(({ input }) => listQuestions(input?.subjectId)),
    primaryTrack: publicProcedure.input(z.object({ layer: z.enum(["180", "trivia", "360"]).optional() }).optional()).query(({ input }) => getPrimaryTrack(input?.layer)),
    generateExam: protectedProcedure.input(z.object({ board: z.string().min(2), subjects: z.array(z.string()).min(1), difficulty: z.enum(["Básica", "Intermediária", "Avançada"]).optional() })).query(({ input }) => generateExamQuestions(input.board, input.subjects, input.difficulty)),
    import: importAdminProcedure.input(z.object({ format: z.enum(["json", "yaml"]), payload: z.string().min(2).max(7_000_000) })).mutation(({ input }) => importEducationalContent(normalizeContent(parseContentPayload(input.payload, input.format)))),
  }),
  tutor: router({
    ask: protectedProcedure.input(z.object({ question: z.string().min(3).max(1600) })).mutation(async ({ ctx, input }) => {
      const context = await getTutorContext(ctx.user.id);
      const response = await invokeLLM({ model: "gpt-5-mini", messages: buildTutorMessages(input.question, ctx.user.name || "aluno", context), maxTokens: 700 });
      const content = response.choices?.[0]?.message?.content;
      return { answer: typeof content === "string" ? content : "Não consegui formular uma resposta agora. Tente novamente em instantes.", suggestedTopic: context.weakestSubject };
    }),
  }),
  frappeLms: router({
    status: protectedProcedure.query(() => getFrappeLmsStatus()),
    preview: importAdminProcedure.input(z.object({ maxCourses: z.number().int().min(1).max(100).default(10) })).query(({ input }) => previewTriviaFromFrappe(input.maxCourses)),
    syncTrivia: importAdminProcedure.input(z.object({ maxCourses: z.number().int().min(1).max(100).default(30) })).mutation(async ({ input }) => importEducationalContent(await fetchTriviaFromFrappe(input.maxCourses))),
  }),
  layers: router({ progress: protectedProcedure.query(({ ctx }) => getLayerProgress(ctx.user.id)) }),
  gamification: router({
    me: protectedProcedure.query(({ ctx }) => getGamification(ctx.user.id)),
    award: protectedProcedure.input(z.object({ amount: z.number().int().positive(), achievement: z.object({ key: z.string(), title: z.string(), description: z.string() }).optional() })).mutation(({ ctx, input }) => awardXp(ctx.user.id, input.amount, input.achievement)),
  }),
  attempts: router({
    list: protectedProcedure.input(z.object({ layer: z.enum(["180", "trivia", "360"]).optional() }).optional()).query(({ ctx, input }) => listAttempts(ctx.user.id, input?.layer)),
    record: protectedProcedure.input(z.object({ title: z.string().min(3), correct: z.number().int().nonnegative(), total: z.number().int().positive(), minutes: z.number().int().nonnegative(), subjectBreakdown: z.record(z.string(), z.object({ correct: z.number().int().nonnegative(), total: z.number().int().positive() })).optional(), incorrectQuestionIds: z.array(z.number().int().positive()).default([]), layer: z.enum(["180", "trivia", "360"]).default("trivia") })).mutation(({ ctx, input }) => recordAttempt(ctx.user.id, input.title, input.correct, input.total, input.minutes, input.subjectBreakdown, input.incorrectQuestionIds, input.layer)),
  }),
  review: router({
    list: protectedProcedure.query(({ ctx }) => listReviewItems(ctx.user.id)),
    add: protectedProcedure.input(z.object({ questionId: z.number().int().positive() })).mutation(({ ctx, input }) => addReviewItem(ctx.user.id, input.questionId)),
  }),
  community: router({ list: publicProcedure.query(() => listCommunityPosts()), leaderboard: publicProcedure.query(() => listCommunityLeaderboard()), replies: publicProcedure.input(z.object({ postId: z.number().int().positive() })).query(({ input }) => listCommunityReplies(input.postId)), create: protectedProcedure.input(z.object({ title: z.string().min(3).max(180), body: z.string().min(3).max(1600), tag: z.string().min(2).max(100) })).mutation(({ ctx, input }) => addCommunityPost(ctx.user.id, input.title, input.body, input.tag)), reply: protectedProcedure.input(z.object({ postId: z.number().int().positive(), body: z.string().min(2).max(800) })).mutation(({ ctx, input }) => addCommunityReply(ctx.user.id, input.postId, input.body)) }),
  comments: router({ list: publicProcedure.input(z.object({ questionId: z.number().int().positive() })).query(({ input }) => listComments(input.questionId)), add: protectedProcedure.input(z.object({ questionId: z.number().int().positive(), body: z.string().min(2).max(800) })).mutation(({ ctx, input }) => addComment(ctx.user.id, input.questionId, input.body)) }),
  goals: router({ list: protectedProcedure.input(z.object({ layer: z.enum(["180", "trivia", "360"]).optional() }).optional()).query(({ ctx, input }) => listGoals(ctx.user.id, input?.layer)), weekly: protectedProcedure.input(z.object({ startDate: z.string(), endDate: z.string(), layer: z.enum(["180", "trivia", "360"]).default("trivia") })).query(({ ctx, input }) => getWeeklyProgress(ctx.user.id, input.startDate, input.endDate, input.layer)), add: protectedProcedure.input(z.object({ goalDate: z.string(), title: z.string().min(2), minutes: z.number().int().min(5).max(480), layer: z.enum(["180", "trivia", "360"]).default("trivia"), moduleId: z.number().int().positive().optional(), activityType: z.enum(["aula", "revisao", "questoes"]).default("aula") })).mutation(({ ctx, input }) => addGoal(ctx.user.id, input.goalDate, input.title, input.minutes, input.layer, input.moduleId, input.activityType)), update: protectedProcedure.input(z.object({ goalId: z.number().int().positive(), goalDate: z.string(), title: z.string().min(2), minutes: z.number().int().min(5).max(480), layer: z.enum(["180", "trivia", "360"]), moduleId: z.number().int().positive().optional(), activityType: z.enum(["aula", "revisao", "questoes"]) })).mutation(({ ctx, input }) => updateGoal(ctx.user.id, input.goalId, input)), toggle: protectedProcedure.input(z.object({ goalId: z.number().int().positive() })).mutation(({ ctx, input }) => toggleGoal(ctx.user.id, input.goalId)) }),
  materials: router({ subjects: publicProcedure.query(() => listSubjects()), recommended: publicProcedure.input(z.object({ layer: z.enum(["180", "trivia", "360"]).optional(), subjectId: z.number().int().positive().optional() }).optional()).query(({ input }) => listProfessorMaterials(input?.layer, input?.subjectId)), list: protectedProcedure.query(({ ctx }) => listStudySummaries(ctx.user.id)), upload: protectedProcedure.input(z.object({ subjectId: z.number().int().positive(), title: z.string().min(2).max(180), fileName: z.string().regex(/\.pdf$/i), fileType: z.literal("application/pdf"), fileBase64: z.string().min(1).max(7_000_000) })).mutation(async ({ ctx, input }) => { const raw = input.fileBase64.replace(/^data:application\/pdf;base64,/, ""); const buffer = Buffer.from(raw, "base64"); if (buffer.length > 5 * 1024 * 1024) throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "O resumo deve ter no máximo 5 MB." }); const stored = await storagePut(`${ctx.user.id}-summaries/${input.fileName}`, buffer, "application/pdf"); return addStudySummary({ userId: ctx.user.id, subjectId: input.subjectId, title: input.title, fileKey: stored.key, fileUrl: stored.url, fileSize: buffer.length }); }) }),
  professor: router({
    overview: professorProcedure.query(() => getProfessorDashboardStats()),
    materials: professorProcedure
      .input(z.object({ layer: z.enum(["180", "trivia", "360"]).optional(), subjectId: z.number().int().positive().optional() }).optional())
      .query(({ input }) => listProfessorMaterials(input?.layer, input?.subjectId)),
    publishMaterial: professorProcedure
      .input(
        z.object({
          title: z.string().min(3).max(180),
          description: z.string().min(3).max(1600),
          layer: z.enum(["180", "trivia", "360"]).default("trivia"),
          kind: z.enum(["apostila", "resumo", "aviso", "video"]).default("apostila"),
          subjectId: z.number().int().positive().optional(),
          contentUrl: z.string().url().max(1000).optional(),
          pinned: z.boolean().default(false),
        }),
      )
      .mutation(({ ctx, input }) => createProfessorMaterial({ ...input, authorId: ctx.user.id })),
    removeMaterial: professorProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(({ ctx, input }) => deleteProfessorMaterial(ctx.user.id, ctx.user.role === "admin", input.id)),
    pinComment: professorProcedure
      .input(z.object({ commentId: z.number().int().positive(), pinned: z.boolean() }))
      .mutation(({ input }) => setQuestionCommentPinned(input.commentId, input.pinned)),
    kodooBridge: professorProcedure.query(async () => ({
      ...getFrappeLmsStatus(),
      counts: await getCatalogCounts(),
    })),
    syncFromKodoo: professorProcedure
      .input(
        z
          .object({
            maxCourses: z.number().int().min(1).max(100).default(30),
            maxQuestions: z.number().int().min(0).max(3000).default(1000),
          })
          .optional(),
      )
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin" && !(await hasAdminCapability(ctx.user.id, "import"))) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Solicite permissão de importação de acervo ao administrador.",
          });
        }
        return importEducationalContent(await fetchTriviaFromFrappe(input?.maxCourses ?? 30, input?.maxQuestions ?? 1000));
      }),
  }),
  shareCards: router({ list: protectedProcedure.query(({ ctx }) => listShareCards(ctx.user.id)), feed: publicProcedure.query(({ ctx }) => listPublicShareCards(ctx.user?.id)), comments: publicProcedure.input(z.object({ postId: z.number().int().positive() })).query(({ input }) => listShareCardComments(input.postId)), comment: protectedProcedure.input(z.object({ postId: z.number().int().positive(), parentId: z.number().int().positive().optional(), body: z.string().min(2).max(500) })).mutation(({ ctx, input }) => addShareCardComment(ctx.user.id, input.postId, input.body, input.parentId)), report: protectedProcedure.input(z.object({ postId: z.number().int().positive(), reason: z.string().min(4).max(180) })).mutation(({ ctx, input }) => createShareCardReport(ctx.user.id, input.postId, input.reason)), publish: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => publishShareCard(ctx.user.id, input.id)), react: protectedProcedure.input(z.object({ postId: z.number().int().positive(), type: z.enum(["like", "celebrate"]) })).mutation(({ ctx, input }) => toggleShareCardReaction(ctx.user.id, input.postId, input.type)), create: protectedProcedure.input(z.object({ title: z.string().min(2).max(180), format: z.enum(["story", "linkedin", "whatsapp", "twitter"]), theme: z.enum(["editorial", "celebratory", "minimal", "achievement", "ranking", "seasonal"]), primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/), accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/), customMessage: z.string().max(180), score: z.number().int().nonnegative(), correct: z.number().int().nonnegative(), total: z.number().int().nonnegative(), streak: z.number().int().nonnegative(), imageData: z.string().min(20).max(2_500_000) })).mutation(({ ctx, input }) => createShareCard({ ...input, userId: ctx.user.id })), update: protectedProcedure.input(z.object({ id: z.number().int().positive(), title: z.string().min(2).max(180).optional(), format: z.enum(["story", "linkedin", "whatsapp", "twitter"]).optional(), theme: z.enum(["editorial", "celebratory", "minimal", "achievement", "ranking", "seasonal"]).optional(), primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(), accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(), customMessage: z.string().max(180).optional(), imageData: z.string().min(20).max(2_500_000).optional() })).mutation(({ ctx, input }) => { const { id, ...changes } = input; return updateShareCard(ctx.user.id, id, changes); }), duplicate: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => { const cards = await listShareCards(ctx.user.id); const source = cards.find(card => card.id === input.id); if (!source) throw new TRPCError({ code: "NOT_FOUND", message: "Card não encontrado." }); const { id, createdAt, ...copy } = source; return createShareCard({ ...copy, title: `${source.title} · cópia` }); }), remove: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => deleteShareCard(ctx.user.id, input.id)) }),
  adminAccess: router({ list: adminProcedure.query(() => listAdminPermissions()), update: adminProcedure.input(z.object({ userId: z.number().int().positive(), canImportContent: z.boolean(), canModerateFeed: z.boolean() })).mutation(({ input }) => upsertAdminPermissions(input.userId, input.canImportContent, input.canModerateFeed)) }),
  notifications: router({ list: protectedProcedure.query(({ ctx }) => listNotifications(ctx.user.id)), markRead: protectedProcedure.mutation(({ ctx }) => markNotificationsRead(ctx.user.id)), preferences: protectedProcedure.query(({ ctx }) => listLayerAlertPreferences(ctx.user.id)), updatePreference: protectedProcedure.input(z.object({ layer: z.enum(["180", "trivia", "360"]), enabled: z.boolean() })).mutation(({ ctx, input }) => updateLayerAlertPreference(ctx.user.id, input.layer, input.enabled)) }),
  moderation: router({ reports: moderateAdminProcedure.input(z.object({ status: z.enum(["pending", "reviewed", "removed", "dismissed"]).optional(), reason: z.string().max(100).optional(), from: z.coerce.date().optional(), to: z.coerce.date().optional() }).optional()).query(({ input }) => listShareCardReports(input)), review: moderateAdminProcedure.input(z.object({ reportId: z.number().int().positive(), decision: z.enum(["dismissed", "removed"]) })).mutation(({ ctx, input }) => reviewShareCardReport(ctx.user.id, input.reportId, input.decision)) }),
  reminders: router({
    list: protectedProcedure.query(async ({ ctx }) => getStudyReminders(ctx.user.id)),
    schedule: protectedProcedure.input(z.object({ kind: z.enum(["resume_track", "mock_exam"]), cron: z.string().regex(/^\d+ \d+ \d+ \* \* \*$/), title: z.string().min(3).max(180) })).mutation(async ({ ctx, input }) => {
      const reminder = await createStudyReminder({ userId: ctx.user.id, kind: input.kind, title: input.title, cron: input.cron, enabled: 1 });
      if (!reminder) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Banco de dados indisponível." });
      const sessionToken = parseCookie(ctx.req.headers.cookie ?? "")[COOKIE_NAME] ?? "";
      const job = await createHeartbeatJob({ name: `study-reminder-${ctx.user.id}-${reminder.id}`, cron: input.cron, path: "/api/scheduled/studyReminder", payload: { reminderId: reminder.id }, description: input.title }, sessionToken);
      await updateStudyReminderTask(reminder.id, job.taskUid, job.nextExecutionAt ? new Date(job.nextExecutionAt) : null);
      return { ...reminder, scheduleCronTaskUid: job.taskUid, nextExecutionAt: job.nextExecutionAt ?? null };
    }),
  }),
});

export type AppRouter = typeof appRouter;
