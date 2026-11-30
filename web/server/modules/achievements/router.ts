import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../../_core/trpc";
import {
  addShareCardComment,
  createShareCard,
  createShareCardReport,
  deleteShareCard,
  listPublicShareCards,
  listShareCardComments,
  listShareCards,
  publishShareCard,
  toggleShareCardReaction,
  updateShareCard,
} from "./queries";

const formatSchema = z.enum(["story", "linkedin", "whatsapp", "twitter"]);
const themeSchema = z.enum([
  "editorial",
  "celebratory",
  "minimal",
  "achievement",
  "ranking",
  "seasonal",
]);
const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const shareCardsRouter = router({
  list: protectedProcedure.query(({ ctx }) => listShareCards(ctx.user.id)),
  feed: publicProcedure.query(({ ctx }) => listPublicShareCards(ctx.user?.id)),
  comments: publicProcedure
    .input(z.object({ postId: z.number().int().positive() }))
    .query(({ input }) => listShareCardComments(input.postId)),
  comment: protectedProcedure
    .input(
      z.object({
        postId: z.number().int().positive(),
        parentId: z.number().int().positive().optional(),
        body: z.string().min(2).max(500),
      })
    )
    .mutation(({ ctx, input }) =>
      addShareCardComment(ctx.user.id, input.postId, input.body, input.parentId)
    ),
  report: protectedProcedure
    .input(
      z.object({
        postId: z.number().int().positive(),
        reason: z.string().min(4).max(180),
      })
    )
    .mutation(({ ctx, input }) =>
      createShareCardReport(ctx.user.id, input.postId, input.reason)
    ),
  publish: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(({ ctx, input }) => publishShareCard(ctx.user.id, input.id)),
  react: protectedProcedure
    .input(
      z.object({
        postId: z.number().int().positive(),
        type: z.enum(["like", "celebrate"]),
      })
    )
    .mutation(({ ctx, input }) =>
      toggleShareCardReaction(ctx.user.id, input.postId, input.type)
    ),
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(2).max(180),
        format: formatSchema,
        theme: themeSchema,
        primaryColor: hexColorSchema,
        accentColor: hexColorSchema,
        customMessage: z.string().max(180),
        score: z.number().int().nonnegative(),
        correct: z.number().int().nonnegative(),
        total: z.number().int().nonnegative(),
        streak: z.number().int().nonnegative(),
        imageData: z.string().min(20).max(2_500_000),
      })
    )
    .mutation(({ ctx, input }) =>
      createShareCard({ ...input, userId: ctx.user.id })
    ),
  update: protectedProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        title: z.string().min(2).max(180).optional(),
        format: formatSchema.optional(),
        theme: themeSchema.optional(),
        primaryColor: hexColorSchema.optional(),
        accentColor: hexColorSchema.optional(),
        customMessage: z.string().max(180).optional(),
        imageData: z.string().min(20).max(2_500_000).optional(),
      })
    )
    .mutation(({ ctx, input }) => {
      const { id, ...changes } = input;
      return updateShareCard(ctx.user.id, id, changes);
    }),
  duplicate: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const cards = await listShareCards(ctx.user.id);
      const source = cards.find(card => card.id === input.id);
      if (!source) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Card não encontrado.",
        });
      }
      const { id: _id, createdAt: _createdAt, ...copy } = source;
      return createShareCard({ ...copy, title: `${source.title} · cópia` });
    }),
  remove: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(({ ctx, input }) => deleteShareCard(ctx.user.id, input.id)),
});
