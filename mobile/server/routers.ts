import { CURRENT_TERMS_VERSION } from "../shared/terms.js";
import { getSessionCookieName, getSessionCookieOptions } from "./_core/cookies";
import { acceptUserTerms } from "./db";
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
});

export type AppRouter = typeof appRouter;
