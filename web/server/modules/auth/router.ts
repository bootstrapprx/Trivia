import { COOKIE_NAME } from "@shared/const";
import { CURRENT_TERMS_VERSION } from "@shared/terms";
import { z } from "zod";
import { getSessionCookieOptions } from "../../_core/cookies";
import { acceptUserTerms } from "../../_core/db";
import { authedProcedure, publicProcedure, router } from "../../_core/trpc";

export const authRouter = router({
  me: publicProcedure.query(opts => opts.ctx.user),
  acceptTerms: authedProcedure
    .input(z.object({ version: z.literal(CURRENT_TERMS_VERSION) }))
    .mutation(async ({ ctx, input }) => {
      const result = await acceptUserTerms(ctx.user.id, input.version);
      return {
        success: true as const,
        ...result,
      };
    }),
  logout: publicProcedure.mutation(({ ctx }) => {
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return { success: true } as const;
  }),
});
