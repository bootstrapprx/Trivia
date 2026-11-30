import { z } from "zod";
import { protectedProcedure, router } from "../../_core/trpc";
import {
  listLayerAlertPreferences,
  listNotifications,
  markNotificationsRead,
  updateLayerAlertPreference,
} from "./queries";

export const notificationsRouter = router({
  list: protectedProcedure.query(({ ctx }) => listNotifications(ctx.user.id)),
  markRead: protectedProcedure.mutation(({ ctx }) =>
    markNotificationsRead(ctx.user.id)
  ),
  preferences: protectedProcedure.query(({ ctx }) =>
    listLayerAlertPreferences(ctx.user.id)
  ),
  updatePreference: protectedProcedure
    .input(
      z.object({
        layer: z.enum(["180", "trivia", "360"]),
        enabled: z.boolean(),
      })
    )
    .mutation(({ ctx, input }) =>
      updateLayerAlertPreference(ctx.user.id, input.layer, input.enabled)
    ),
});
