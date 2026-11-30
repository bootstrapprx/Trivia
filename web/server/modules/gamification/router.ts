import { z } from "zod";
import { protectedProcedure, router } from "../../_core/trpc";
import { awardXp, getGamification } from "./queries";

export const gamificationRouter = router({
  me: protectedProcedure.query(({ ctx }) => getGamification(ctx.user.id)),
  award: protectedProcedure
    .input(
      z.object({
        amount: z.number().int().positive(),
        achievement: z
          .object({
            key: z.string(),
            title: z.string(),
            description: z.string(),
          })
          .optional(),
      })
    )
    .mutation(({ ctx, input }) =>
      awardXp(ctx.user.id, input.amount, input.achievement)
    ),
});
