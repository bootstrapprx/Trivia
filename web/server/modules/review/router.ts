import { z } from "zod";
import { protectedProcedure, router } from "../../_core/trpc";
import { addReviewItem, listReviewItems } from "./queries";

export const reviewRouter = router({
  list: protectedProcedure.query(({ ctx }) => listReviewItems(ctx.user.id)),
  add: protectedProcedure
    .input(z.object({ questionId: z.number().int().positive() }))
    .mutation(({ ctx, input }) => addReviewItem(ctx.user.id, input.questionId)),
});
