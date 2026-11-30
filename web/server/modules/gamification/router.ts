import { protectedProcedure, router } from "../../_core/trpc";
import { getGamification } from "./queries";

export const gamificationRouter = router({
  me: protectedProcedure.query(({ ctx }) => getGamification(ctx.user.id)),
});
