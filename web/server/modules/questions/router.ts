import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../../_core/trpc";
import { addComment, listComments } from "./queries";

export const commentsRouter = router({
  list: publicProcedure
    .input(z.object({ questionId: z.number().int().positive() }))
    .query(({ input }) => listComments(input.questionId)),
  add: protectedProcedure
    .input(
      z.object({
        questionId: z.number().int().positive(),
        body: z.string().min(2).max(800),
      })
    )
    .mutation(({ ctx, input }) =>
      addComment(ctx.user.id, input.questionId, input.body)
    ),
});
