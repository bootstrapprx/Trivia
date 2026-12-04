import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../../_core/trpc";
import {
  normalizeContent,
  parseContentPayload,
} from "../../integrations/frappe/contentAdapter";
import { importAdminProcedure } from "../admin/queries";
import { requireUnlockedLayer } from "../layers/queries";
import { generateExamQuestions, listQuestions } from "../questions/queries";
import {
  getClassroomLesson,
  getCourseById,
  getPrimaryTrack,
  importEducationalContent,
  listCourseCatalog,
} from "./queries";

const difficultySchema = z.enum(["Básica", "Intermediária", "Avançada"]);

export const contentRouter = router({
  questions: publicProcedure
    .input(
      z
        .object({
          subjectId: z.number().optional(),
          board: z.string().optional(),
          difficulty: difficultySchema.optional(),
          specificOnly: z.boolean().optional(),
          organization: z.string().optional(),
        })
        .optional()
    )
    .query(({ ctx, input }) => (ctx.user ? listQuestions(input) : [])),
  primaryTrack: publicProcedure
    .input(
      z
        .object({ layer: z.enum(["180", "trivia", "360"]).optional() })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const layer = input?.layer ?? "trivia";
      await requireUnlockedLayer(layer, ctx.user?.id);
      return getPrimaryTrack(layer);
    }),
  courseCatalog: publicProcedure
    .input(z.object({ layer: z.enum(["180", "trivia", "360"]) }))
    .query(async ({ ctx, input }) => {
      await requireUnlockedLayer(input.layer, ctx.user?.id);
      return listCourseCatalog(input.layer, ctx.user?.id);
    }),
  courseById: publicProcedure
    .input(z.object({ courseId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const result = await getCourseById(input.courseId);
      if (result) await requireUnlockedLayer(result.course.layer, ctx.user?.id);
      return result;
    }),
  classroomLesson: publicProcedure
    .input(z.object({ moduleId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const result = await getClassroomLesson(input.moduleId);
      if (result) await requireUnlockedLayer(result.course.layer, ctx.user?.id);
      return result;
    }),
  generateExam: protectedProcedure
    .input(
      z.object({
        board: z.string().min(2),
        subjects: z.array(z.string()).min(1),
        difficulty: difficultySchema.optional(),
      })
    )
    .query(({ input }) =>
      generateExamQuestions(input.board, input.subjects, input.difficulty)
    ),
  import: importAdminProcedure
    .input(
      z.object({
        format: z.enum(["json", "yaml"]),
        payload: z.string().min(2).max(7_000_000),
      })
    )
    .mutation(({ input }) =>
      importEducationalContent(
        normalizeContent(parseContentPayload(input.payload, input.format))
      )
    ),
});
