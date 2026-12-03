import { describe, expect, it, vi } from "vitest";
import { appRouter } from "../../routers";
import {
  CURRENT_TERMS_VERSION,
  TERMS_REQUIRED_ERR_MSG,
  hasAcceptedCurrentTerms,
} from "../../../shared/terms";
import type { TrpcContext } from "../../_core/context";
import * as db from "../../_core/db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function makeCtx(overrides: Partial<AuthenticatedUser> = {}): TrpcContext {
  const now = new Date();
  return {
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
    user: {
      id: 42,
      openId: "novo@trivia.test",
      email: "novo@trivia.test",
      name: "Novo Aluno",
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

describe("User terms agreement", () => {
  it("evaluates hasAcceptedCurrentTerms by status and version", () => {
    expect(hasAcceptedCurrentTerms(null)).toBe(false);
    expect(
      hasAcceptedCurrentTerms({ termsStatus: "pending", termsVersion: null })
    ).toBe(false);
    expect(
      hasAcceptedCurrentTerms({
        termsStatus: "accepted",
        termsVersion: "2025-01-01",
      })
    ).toBe(false);
    expect(
      hasAcceptedCurrentTerms({
        termsStatus: "accepted",
        termsVersion: CURRENT_TERMS_VERSION,
      })
    ).toBe(true);
  });

  it("blocks protected procedures when terms are pending", async () => {
    const caller = appRouter.createCaller(makeCtx({ termsStatus: "pending" }));
    await expect(caller.layers.progress()).rejects.toThrow(
      TERMS_REQUIRED_ERR_MSG
    );
  });

  it("allows auth.acceptTerms for authenticated users with pending terms", async () => {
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
      expect(spy).toHaveBeenCalledWith(42, CURRENT_TERMS_VERSION);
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
