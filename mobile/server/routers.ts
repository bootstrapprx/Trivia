import { CURRENT_TERMS_VERSION } from "../shared/terms.js";
import { TRPCError } from "@trpc/server";
import { getSessionCookieName, getSessionCookieOptions } from "./_core/cookies";
import { acceptUserTerms } from "./db";
import { createSupportTicket, listUserSupportTickets } from "./help";
import { notifyOwner } from "./services/notify";
import { systemRouter } from "./_core/systemRouter";
import { authedProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  answerSchema,
  checkAnswer,
  getQuestionSet,
  getLearningSummary,
  learningKindSchema,
  submitAttempt,
} from "./learning";
import { z } from "zod";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    acceptTerms: authedProcedure
      .input(z.object({ version: z.literal(CURRENT_TERMS_VERSION) }))
      .mutation(async ({ ctx, input }) => {
        const result = await acceptUserTerms(ctx.user.id, input.version);
        return {
          success: true as const,
          ...result,
        };
      }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(getSessionCookieName(ctx.req), {
        ...cookieOptions,
        maxAge: -1,
      });
      return {
        success: true,
      } as const;
    }),
  }),
  learning: router({
    summary: protectedProcedure.query(({ ctx }) =>
      getLearningSummary(ctx.user.openId),
    ),
    questionSet: protectedProcedure
      .input(z.object({ kind: learningKindSchema }))
      .query(({ input }) => getQuestionSet(input.kind)),
    checkAnswer: protectedProcedure
      .input(answerSchema)
      .mutation(({ input }) =>
        checkAnswer(input.questionId, input.selectedIndex),
      ),
    submitAttempt: protectedProcedure
      .input(
        z.object({
          kind: learningKindSchema,
          answers: z.array(answerSchema).min(1).max(50),
        }),
      )
      .mutation(({ ctx, input }) =>
        submitAttempt(ctx.user.openId, input.kind, input.answers),
      ),
  }),
  help: router({
    submitTicket: publicProcedure
      .input(
        z.object({
          name: z.string().trim().min(2).max(140),
          email: z.string().trim().email().max(320),
          category: z.enum(["acesso", "conteudo", "tecnico", "privacidade", "outro"]),
          subject: z.string().trim().min(4).max(180),
          message: z.string().trim().min(10).max(2000),
          platform: z.enum(["web", "mobile"]).default("mobile"),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        if (input.subject.length < 4 || input.message.length < 10) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Dados inválidos." });
        }
        const ticket = await createSupportTicket({
          userId: ctx.user?.id ?? null,
          name: input.name,
          email: input.email,
          category: input.category,
          subject: input.subject,
          message: input.message,
          platform: input.platform,
        });
        await notifyOwner({
          title: `[Trivia Ajuda · ${input.category}] ${input.subject}`,
          content: `Plataforma: ${input.platform}\nDe: ${input.name} (${input.email})\n\n${input.message}`,
        }).catch(() => false);
        return { success: true as const, ticket };
      }),
    myTickets: protectedProcedure.query(({ ctx }) =>
      listUserSupportTickets(ctx.user.id),
    ),
  }),
});

export type AppRouter = typeof appRouter;
