import { protectedProcedure, router } from "../../_core/trpc";
import { getLayerProgress } from "./queries";

export const layersRouter = router({
  progress: protectedProcedure.query(({ ctx }) =>
    getLayerProgress(ctx.user.id)
  ),
});
