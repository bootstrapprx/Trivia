import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../../_core/trpc";
import { storagePut } from "../../services/storage";
import { requireUnlockedLayer } from "../layers/queries";
import { listSubjects } from "../content/queries";
import {
  addStudySummary,
  listProfessorMaterials,
  listStudySummaries,
} from "./queries";

export const materialsRouter = router({
  subjects: publicProcedure.query(() => listSubjects()),
  recommended: publicProcedure
    .input(
      z
        .object({
          layer: z.enum(["180", "trivia", "360"]).optional(),
          subjectId: z.number().int().positive().optional(),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const layer = input?.layer ?? "trivia";
      await requireUnlockedLayer(layer, ctx.user?.id);
      return listProfessorMaterials(layer, input?.subjectId);
    }),
  list: protectedProcedure.query(({ ctx }) => listStudySummaries(ctx.user.id)),
  upload: protectedProcedure
    .input(
      z.object({
        subjectId: z.number().int().positive(),
        title: z.string().min(2).max(180),
        fileName: z.string().regex(/\.pdf$/i),
        fileType: z.literal("application/pdf"),
        fileBase64: z.string().min(1).max(7_000_000),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const raw = input.fileBase64.replace(
        /^data:application\/pdf;base64,/,
        ""
      );
      const buffer = Buffer.from(raw, "base64");
      if (buffer.length > 5 * 1024 * 1024) {
        throw new TRPCError({
          code: "PAYLOAD_TOO_LARGE",
          message: "O resumo deve ter no máximo 5 MB.",
        });
      }
      const stored = await storagePut(
        `${ctx.user.id}-summaries/${input.fileName}`,
        buffer,
        "application/pdf"
      );
      return addStudySummary({
        userId: ctx.user.id,
        subjectId: input.subjectId,
        title: input.title,
        fileKey: stored.key,
        fileUrl: stored.url,
        fileSize: buffer.length,
      });
    }),
});
