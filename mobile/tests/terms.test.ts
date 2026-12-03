import { describe, expect, it, vi } from "vitest";
import { appRouter } from "../server/routers";
import * as db from "../server/db";
import type { TrpcContext } from "../server/_core/context";
import {
  CURRENT_TERMS_VERSION,
  TERMS_REQUIRED_ERR_MSG,
  hasAcceptedCurrentTerms,
} from "../shared/terms";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function makeCtx(overrides: Partial<AuthenticatedUser> = {}): TrpcContext {
  const now = new Date();
  return {
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
    user: {
      id: 7,
      openId: "aluno@trivia.test",
      email: "aluno@trivia.test",
      name: "Aluno Mobile",
      loginMethod: "frappe-lms",
      role: "user",
      termsStatus: "pending",
      termsVersion: null,
      termsAcceptedAt: null,
      createdAt: now,
      updatedAt: now,
      lastSignedIn: now,
      ...overrides,
    },
  };
}

describe("Mobile user terms agreement", () => {
  it("requires both accepted status and current version", () => {
    expect(
      hasAcceptedCurrentTerms({ termsStatus: "pending", termsVersion: null }),
    ).toBe(false);
    expect(
      hasAcceptedCurrentTerms({
        termsStatus: "accepted",
        termsVersion: CURRENT_TERMS_VERSION,
      }),
    ).toBe(true);
  });

  it("blocks protected learning procedures until terms are accepted", async () => {
    const caller = appRouter.createCaller(makeCtx({ termsStatus: "pending" }));
    await expect(caller.learning.summary()).rejects.toThrow(
      TERMS_REQUIRED_ERR_MSG,
    );
  });

  it("accepts terms via auth.acceptTerms", async () => {
    const acceptedAt = new Date("2026-12-03T18:00:00Z");
    const spy = vi.spyOn(db, "acceptUserTerms").mockResolvedValue({
      termsStatus: "accepted",
      termsVersion: CURRENT_TERMS_VERSION,
      termsAcceptedAt: acceptedAt,
    });

    try {
      const caller = appRouter.createCaller(makeCtx({ termsStatus: "pending" }));
      const result = await caller.auth.acceptTerms({
        version: CURRENT_TERMS_VERSION,
      });
      expect(spy).toHaveBeenCalledWith(7, CURRENT_TERMS_VERSION);
      expect(result).toEqual({
        success: true,
        termsStatus: "accepted",
        termsVersion: CURRENT_TERMS_VERSION,
        termsAcceptedAt: acceptedAt,
      });
    } finally {
      spy.mockRestore();
    }
  });
});
