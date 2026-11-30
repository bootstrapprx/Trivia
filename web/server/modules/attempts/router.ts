import { z } from "zod";
import { protectedProcedure, router } from "../../_core/trpc";
import { listAttempts, recordAttempt } from "./queries";

const layerSchema = z.enum(["180", "trivia", "360"]);

export const attemptsRouter = router({
  list: protectedProcedure
    .input(z.object({ layer: layerSchema.optional() }).optional())
    .query(({ ctx, input }) => listAttempts(ctx.user.id, input?.layer)),
  record: protectedProcedure
    .input(
      z.object({
        title: z.string().min(3),
        correct: z.number().int().nonnegative(),
        total: z.number().int().positive(),
        minutes: z.number().int().nonnegative(),
        subjectBreakdown: z
          .record(
            z.string(),
            z.object({
              correct: z.number().int().nonnegative(),
              total: z.number().int().positive(),
            })
          )
          .optional(),
        incorrectQuestionIds: z.array(z.number().int().positive()).default([]),
        layer: layerSchema.default("trivia"),
      })
    )
    .mutation(({ ctx, input }) =>
      recordAttempt(
        ctx.user.id,
        input.title,
        input.correct,
        input.total,
        input.minutes,
        input.subjectBreakdown,
        input.incorrectQuestionIds,
        input.layer
      )
    ),
});
