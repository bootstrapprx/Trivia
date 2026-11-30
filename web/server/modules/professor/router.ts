import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { professorProcedure, router } from "../../_core/trpc";
import {
  fetchTriviaFromFrappe,
  getFrappeLmsStatus,
} from "../../integrations/frappe/client";
import { hasAdminCapability } from "../admin/queries";
import { getCatalogCounts, importEducationalContent } from "../content/queries";
import {
  createProfessorMaterial,
  deleteProfessorMaterial,
  listProfessorMaterials,
} from "../materials/queries";
import { setQuestionCommentPinned } from "../questions/queries";
import { getProfessorDashboardStats } from "./queries";

export const professorRouter = router({
  overview: professorProcedure.query(() => getProfessorDashboardStats()),
  materials: professorProcedure
    .input(
      z
        .object({
          layer: z.enum(["180", "trivia", "360"]).optional(),
          subjectId: z.number().int().positive().optional(),
        })
        .optional()
    )
    .query(({ input }) =>
      listProfessorMaterials(input?.layer, input?.subjectId)
    ),
  publishMaterial: professorProcedure
    .input(
      z.object({
        title: z.string().min(3).max(180),
        description: z.string().min(3).max(1600),
        layer: z.enum(["180", "trivia", "360"]).default("trivia"),
        kind: z
          .enum(["apostila", "resumo", "aviso", "video"])
          .default("apostila"),
        subjectId: z.number().int().positive().optional(),
        contentUrl: z.string().url().max(1000).optional(),
        pinned: z.boolean().default(false),
      })
    )
    .mutation(({ ctx, input }) =>
      createProfessorMaterial({ ...input, authorId: ctx.user.id })
    ),
  removeMaterial: professorProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(({ ctx, input }) =>
      deleteProfessorMaterial(ctx.user.id, ctx.user.role === "admin", input.id)
    ),
  pinComment: professorProcedure
    .input(
      z.object({
        commentId: z.number().int().positive(),
        pinned: z.boolean(),
      })
    )
    .mutation(({ input }) =>
      setQuestionCommentPinned(input.commentId, input.pinned)
    ),
  kodooBridge: professorProcedure.query(async () => ({
    ...getFrappeLmsStatus(),
    counts: await getCatalogCounts(),
  })),
  syncFromKodoo: professorProcedure
    .input(
      z
        .object({
          maxCourses: z.number().int().min(1).max(100).default(30),
          maxQuestions: z.number().int().min(0).max(3000).default(1000),
        })
        .optional()
    )
    .mutation(async ({ ctx, input }) => {
      if (
        ctx.user.role !== "admin" &&
        !(await hasAdminCapability(ctx.user.id, "import"))
      ) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message:
            "Solicite permissão de importação de acervo ao administrador.",
        });
      }
      return importEducationalContent(
        await fetchTriviaFromFrappe(
          input?.maxCourses ?? 30,
          input?.maxQuestions ?? 1000
        )
      );
    }),
});
