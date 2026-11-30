import { z } from "zod";
import { protectedProcedure, router } from "../../_core/trpc";
import { importAdminProcedure } from "../../modules/admin/queries";
import { importEducationalContent } from "../../modules/content/queries";
import {
  fetchTriviaFromFrappe,
  getFrappeLmsStatus,
  previewTriviaFromFrappe,
} from "./client";

export const frappeLmsRouter = router({
  status: protectedProcedure.query(() => getFrappeLmsStatus()),
  preview: importAdminProcedure
    .input(
      z.object({ maxCourses: z.number().int().min(1).max(100).default(10) })
    )
    .query(({ input }) => previewTriviaFromFrappe(input.maxCourses)),
  syncTrivia: importAdminProcedure
    .input(
      z.object({ maxCourses: z.number().int().min(1).max(100).default(30) })
    )
    .mutation(async ({ input }) =>
      importEducationalContent(await fetchTriviaFromFrappe(input.maxCourses))
    ),
});
