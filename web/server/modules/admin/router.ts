import { z } from "zod";
import { adminProcedure, router } from "../../_core/trpc";
import {
  listAdminPermissions,
  listShareCardReports,
  moderateAdminProcedure,
  reviewShareCardReport,
  upsertAdminPermissions,
} from "./queries";

export const adminAccessRouter = router({
  list: adminProcedure.query(() => listAdminPermissions()),
  update: adminProcedure
    .input(
      z.object({
        userId: z.number().int().positive(),
        canImportContent: z.boolean(),
        canModerateFeed: z.boolean(),
      })
    )
    .mutation(({ input }) =>
      upsertAdminPermissions(
        input.userId,
        input.canImportContent,
        input.canModerateFeed
      )
    ),
});

export const moderationRouter = router({
  reports: moderateAdminProcedure
    .input(
      z
        .object({
          status: z
            .enum(["pending", "reviewed", "removed", "dismissed"])
            .optional(),
          reason: z.string().max(100).optional(),
          from: z.coerce.date().optional(),
          to: z.coerce.date().optional(),
        })
        .optional()
    )
    .query(({ input }) => listShareCardReports(input)),
  review: moderateAdminProcedure
    .input(
      z.object({
        reportId: z.number().int().positive(),
        decision: z.enum(["dismissed", "removed"]),
      })
    )
    .mutation(({ ctx, input }) =>
      reviewShareCardReport(ctx.user.id, input.reportId, input.decision)
    ),
});
