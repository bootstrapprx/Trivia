import { z } from "zod";
import { protectedProcedure, router } from "../../_core/trpc";
import { addReviewItem, completeReviewItems, listReviewItems } from "./queries";

const questionIdInput = z.object({ questionId: z.number().int().positive() });

export const reviewRouter = router({
  list: protectedProcedure.query(({ ctx }) => listReviewItems(ctx.user.id)),
  add: protectedProcedure
    .input(questionIdInput)
    .mutation(({ ctx, input }) => addReviewItem(ctx.user.id, input.questionId)),
  complete: protectedProcedure
    .input(questionIdInput)
    .mutation(({ ctx, input }) =>
      completeReviewItems(ctx.user.id, input.questionId)
    ),
});
