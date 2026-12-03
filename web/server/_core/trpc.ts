import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from "@shared/const";
import { hasAcceptedCurrentTerms, TERMS_REQUIRED_ERR_MSG } from "@shared/terms";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

const requireAuthenticatedUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const authedProcedure = t.procedure.use(requireAuthenticatedUser);

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  if (!hasAcceptedCurrentTerms(ctx.user)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: TERMS_REQUIRED_ERR_MSG,
    });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

export const professorProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (
      !ctx.user ||
      (ctx.user.role !== "professor" && ctx.user.role !== "admin")
    ) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Acesso exclusivo para professores e administradores.",
      });
    }

    if (!hasAcceptedCurrentTerms(ctx.user)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: TERMS_REQUIRED_ERR_MSG,
      });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  })
);

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user || ctx.user.role !== "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    if (!hasAcceptedCurrentTerms(ctx.user)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: TERMS_REQUIRED_ERR_MSG,
      });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  })
);
