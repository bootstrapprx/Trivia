import { systemRouter } from "./_core/systemRouter";
import { router } from "./_core/trpc";
import { frappeLmsRouter } from "./integrations/frappe/router";
import { shareCardsRouter } from "./modules/achievements/router";
import { adminAccessRouter, moderationRouter } from "./modules/admin/router";
import { attemptsRouter } from "./modules/attempts/router";
import { authRouter } from "./modules/auth/router";
import { goalsRouter } from "./modules/calendar/router";
import { communityRouter } from "./modules/community/router";
import { contentRouter } from "./modules/content/router";
import { gamificationRouter } from "./modules/gamification/router";
import { helpRouter } from "./modules/help/router";
import { layersRouter } from "./modules/layers/router";
import { materialsRouter } from "./modules/materials/router";
import { notificationsRouter } from "./modules/notifications/router";
import { professorRouter } from "./modules/professor/router";
import { commentsRouter } from "./modules/questions/router";
import { remindersRouter } from "./modules/reminders/router";
import { reviewRouter } from "./modules/review/router";
import { tutorRouter } from "./modules/tutor/router";

/**
 * Root tRPC router — composition only.
 * Each domain lives in `server/modules/<domain>/{router,queries}.ts`
 * (and `server/integrations/frappe/` for the Frappe LMS connector).
 */
export const appRouter = router({
  system: systemRouter,
  auth: authRouter,
  content: contentRouter,
  tutor: tutorRouter,
  frappeLms: frappeLmsRouter,
  layers: layersRouter,
  gamification: gamificationRouter,
  attempts: attemptsRouter,
  review: reviewRouter,
  community: communityRouter,
  comments: commentsRouter,
  goals: goalsRouter,
  materials: materialsRouter,
  professor: professorRouter,
  shareCards: shareCardsRouter,
  adminAccess: adminAccessRouter,
  notifications: notificationsRouter,
  moderation: moderationRouter,
  reminders: remindersRouter,
  help: helpRouter,
});

export type AppRouter = typeof appRouter;
