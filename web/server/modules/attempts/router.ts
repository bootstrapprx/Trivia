import { z } from "zod";
import { protectedProcedure, router } from "../../_core/trpc";
import { listAttempts, recordAttempt, submitExam } from "./queries";

const layerSchema = z.enum(["180", "trivia", "360"]);

export const attemptsRouter = router({
  list: protectedProcedure
    .input(z.object({ layer: layerSchema.optional() }).optional())
    .query(({ ctx, input }) => listAttempts(ctx.user.id, input?.layer)),
  submitExam: protectedProcedure
    .input(
      z.object({
        title: z.string().trim().min(3).max(180),
        layer: layerSchema,
        minutes: z.number().int().min(0).max(1440),
        answers: z
          .array(
            z.object({
              questionId: z.number().int().positive(),
              option: z.number().int().nonnegative().nullable(),
            })
          )
          .min(1)
          .max(50),
      })
    )
    .mutation(({ ctx, input }) =>
      submitExam(
        ctx.user.id,
        input.title,
        input.layer,
        input.minutes,
        input.answers
      )
    ),
  record: protectedProcedure
    .input(
      z
        .object({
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
          incorrectQuestionIds: z
            .array(z.number().int().positive())
            .default([]),
          layer: layerSchema.default("trivia"),
        })
        .superRefine((input, context) => {
          if (input.correct > input.total) {
            context.addIssue({
              code: "custom",
              path: ["correct"],
              message: "Correct answers cannot exceed the number of questions.",
            });
          }
          if (input.subjectBreakdown) {
            for (const [subjectName, subject] of Object.entries(
              input.subjectBreakdown
            )) {
              if (subject.correct > subject.total) {
                context.addIssue({
                  code: "custom",
                  path: ["subjectBreakdown", subjectName, "correct"],
                  message:
                    "Correct answers cannot exceed the subject question count.",
                });
              }
            }
            const totals = Object.values(input.subjectBreakdown).reduce(
              (sum, subject) => ({
                correct: sum.correct + subject.correct,
                total: sum.total + subject.total,
              }),
              { correct: 0, total: 0 }
            );
            if (
              totals.correct !== input.correct ||
              totals.total !== input.total
            ) {
              context.addIssue({
                code: "custom",
                path: ["subjectBreakdown"],
                message:
                  "Subject totals must match the overall attempt totals.",
              });
            }
          }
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
