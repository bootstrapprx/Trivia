import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../../_core/trpc";
import {
  addCommunityPost,
  addCommunityReply,
  listCommunityLeaderboard,
  listCommunityPosts,
  listCommunityReplies,
} from "./queries";

export const communityRouter = router({
  list: publicProcedure.query(() => listCommunityPosts()),
  leaderboard: publicProcedure.query(() => listCommunityLeaderboard()),
  replies: publicProcedure
    .input(z.object({ postId: z.number().int().positive() }))
    .query(({ input }) => listCommunityReplies(input.postId)),
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(3).max(180),
        body: z.string().min(3).max(1600),
        tag: z.string().min(2).max(100),
      })
    )
    .mutation(({ ctx, input }) =>
      addCommunityPost(ctx.user.id, input.title, input.body, input.tag)
    ),
  reply: protectedProcedure
    .input(
      z.object({
        postId: z.number().int().positive(),
        body: z.string().min(2).max(800),
      })
    )
    .mutation(({ ctx, input }) =>
      addCommunityReply(ctx.user.id, input.postId, input.body)
    ),
});
