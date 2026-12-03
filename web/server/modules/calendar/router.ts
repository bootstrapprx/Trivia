import { z } from "zod";
import { requireUnlockedLayer } from "../layers/queries";
import { protectedProcedure, router } from "../../_core/trpc";
import {
  addGoal,
  getWeeklyProgress,
  listGoals,
  toggleGoal,
  updateGoal,
} from "./queries";

const layerSchema = z.enum(["180", "trivia", "360"]);
const activitySchema = z.enum(["aula", "revisao", "questoes"]);

export const goalsRouter = router({
  list: protectedProcedure
    .input(z.object({ layer: layerSchema.optional() }).optional())
    .query(({ ctx, input }) => listGoals(ctx.user.id, input?.layer)),
  weekly: protectedProcedure
    .input(
      z.object({
        startDate: z.string(),
        endDate: z.string(),
        layer: layerSchema.default("trivia"),
      })
    )
    .query(({ ctx, input }) =>
      getWeeklyProgress(
        ctx.user.id,
        input.startDate,
        input.endDate,
        input.layer
      )
    ),
  add: protectedProcedure
    .input(
      z.object({
        goalDate: z.string(),
        title: z.string().min(2),
        minutes: z.number().int().min(5).max(480),
        layer: layerSchema.default("trivia"),
        moduleId: z.number().int().positive().optional(),
        activityType: activitySchema.default("aula"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await requireUnlockedLayer(input.layer, ctx.user.id);
      return addGoal(
        ctx.user.id,
        input.goalDate,
        input.title,
        input.minutes,
        input.layer,
        input.moduleId,
        input.activityType
      );
    }),
  update: protectedProcedure
    .input(
      z.object({
        goalId: z.number().int().positive(),
        goalDate: z.string(),
        title: z.string().min(2),
        minutes: z.number().int().min(5).max(480),
        layer: layerSchema,
        moduleId: z.number().int().positive().optional(),
        activityType: activitySchema,
      })
    )
    .mutation(async ({ ctx, input }) => {
      await requireUnlockedLayer(input.layer, ctx.user.id);
      return updateGoal(ctx.user.id, input.goalId, input);
    }),
  toggle: protectedProcedure
    .input(z.object({ goalId: z.number().int().positive() }))
    .mutation(({ ctx, input }) => toggleGoal(ctx.user.id, input.goalId)),
});
