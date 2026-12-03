import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../../_core/trpc";
import {
  normalizeContent,
  parseContentPayload,
} from "../../integrations/frappe/contentAdapter";
import { importAdminProcedure } from "../admin/queries";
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
    .query(({ input }) => getPrimaryTrack(input?.layer)),
  courseCatalog: publicProcedure
    .input(z.object({ layer: z.enum(["180", "trivia", "360"]) }))
    .query(({ input }) => listCourseCatalog(input.layer)),
  courseById: publicProcedure
    .input(z.object({ courseId: z.number().int().positive() }))
    .query(({ input }) => getCourseById(input.courseId)),
  classroomLesson: publicProcedure
    .input(z.object({ moduleId: z.number().int().positive() }))
    .query(({ input }) => getClassroomLesson(input.moduleId)),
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
