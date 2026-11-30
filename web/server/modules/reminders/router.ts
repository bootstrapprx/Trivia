import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { parse as parseCookie } from "cookie";
import { z } from "zod";
import { protectedProcedure, router } from "../../_core/trpc";
import { scheduleReminder } from "../../services/reminders";
import {
  createStudyReminder,
  getStudyReminders,
  updateStudyReminderTask,
} from "./queries";

export const remindersRouter = router({
  list: protectedProcedure.query(async ({ ctx }) =>
    getStudyReminders(ctx.user.id)
  ),
  schedule: protectedProcedure
    .input(
      z.object({
        kind: z.enum(["resume_track", "mock_exam"]),
        cron: z.string().regex(/^\d+ \d+ \d+ \* \* \*$/),
        title: z.string().min(3).max(180),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const reminder = await createStudyReminder({
        userId: ctx.user.id,
        kind: input.kind,
        title: input.title,
        cron: input.cron,
        enabled: 1,
      });
      if (!reminder) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Banco de dados indisponível.",
        });
      }
      const sessionToken =
        parseCookie(ctx.req.headers.cookie ?? "")[COOKIE_NAME] ?? "";
      const job = await scheduleReminder(
        {
          name: `study-reminder-${ctx.user.id}-${reminder.id}`,
          cron: input.cron,
          payload: { reminderId: reminder.id },
          description: input.title,
        },
        sessionToken
      );
      await updateStudyReminderTask(
        reminder.id,
        job.taskUid,
        job.nextExecutionAt ? new Date(job.nextExecutionAt) : null
      );
      return {
        ...reminder,
        scheduleCronTaskUid: job.taskUid,
        nextExecutionAt: job.nextExecutionAt ?? null,
      };
    }),
});
