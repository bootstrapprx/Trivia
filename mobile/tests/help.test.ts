import { describe, expect, it, vi } from "vitest";
import { appRouter } from "../server/routers";
import * as help from "../server/help";
import * as notify from "../server/services/notify";
import type { TrpcContext } from "../server/_core/context";
import { CURRENT_TERMS_VERSION } from "../shared/terms";

function makeCtx(userId: number | null = null): TrpcContext {
  const now = new Date();
  return {
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
    user: userId
      ? {
          id: userId,
          openId: "aluno@trivia.test",
          name: "Aluno Mobile",
          email: "aluno@trivia.test",
          loginMethod: "frappe-lms",
          role: "user",
          termsStatus: "accepted",
          termsVersion: CURRENT_TERMS_VERSION,
          termsAcceptedAt: now,
          createdAt: now,
          updatedAt: now,
          lastSignedIn: now,
        }
      : null,
  };
}

describe("Mobile Help Center router", () => {
  it("submits a support ticket and notifies owner", async () => {
    const createdAt = new Date("2026-12-03T18:35:00Z");
    const createSpy = vi
      .spyOn(help, "createSupportTicket")
      .mockResolvedValue({ id: 22, status: "open", createdAt });
    const notifySpy = vi.spyOn(notify, "notifyOwner").mockResolvedValue(true);

    try {
      const caller = appRouter.createCaller(makeCtx(4));
      const res = await caller.help.submitTicket({
        name: "Aluno Mobile",
        email: "aluno@trivia.test",
        category: "tecnico",
        subject: "Erro ao abrir simulado",
        message: "O simulado não carregou as questões no Android.",
        platform: "mobile",
      });

      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 4, platform: "mobile" }),
      );
      expect(notifySpy).toHaveBeenCalledTimes(1);
      expect(res.success).toBe(true);
      expect(res.ticket.id).toBe(22);
    } finally {
      createSpy.mockRestore();
      notifySpy.mockRestore();
    }
  });
});
