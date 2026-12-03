import { describe, expect, it, vi } from "vitest";
import { CURRENT_TERMS_VERSION } from "../../../shared/terms";
import type { TrpcContext } from "../../_core/context";
import { appRouter } from "../../routers";
import * as notify from "../../services/notify";
import * as queries from "./queries";

function makeCtx(userId: number | null = null): TrpcContext {
  const now = new Date();
  return {
    req: {
      protocol: "https",
      ip: "127.0.0.10",
      headers: {},
    } as unknown as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
    user: userId
      ? {
          id: userId,
          openId: "aluno@trivia.test",
          name: "Aluno Teste",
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

describe("Help Center tRPC router", () => {
  it("allows unauthenticated visitors to submit a support ticket", async () => {
    const createdAt = new Date("2026-12-03T18:30:00Z");
    const createSpy = vi
      .spyOn(queries, "createSupportTicket")
      .mockResolvedValue({ id: 101, status: "open", createdAt });
    const notifySpy = vi.spyOn(notify, "notifyOwner").mockResolvedValue(true);

    try {
      const caller = appRouter.createCaller(makeCtx(null));
      const result = await caller.help.submitTicket({
        name: "Visitante Trivia",
        email: "visitante@example.com",
        category: "acesso",
        subject: "Não consigo acessar minha conta",
        message: "Recebi erro ao tentar autenticar com meu usuário do LMS.",
        platform: "web",
      });

      expect(createSpy).toHaveBeenCalledWith({
        userId: null,
        name: "Visitante Trivia",
        email: "visitante@example.com",
        category: "acesso",
        subject: "Não consigo acessar minha conta",
        message: "Recebi erro ao tentar autenticar com meu usuário do LMS.",
        platform: "web",
      });
      expect(notifySpy).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        success: true,
        ticket: { id: 101, status: "open", createdAt },
      });
    } finally {
      createSpy.mockRestore();
      notifySpy.mockRestore();
    }
  });

  it("lists user tickets for authenticated users", async () => {
    const now = new Date();
    const listSpy = vi
      .spyOn(queries, "listUserSupportTickets")
      .mockResolvedValue([
        {
          id: 5,
          userId: 9,
          name: "Aluno Teste",
          email: "aluno@trivia.test",
          category: "conteudo",
          subject: "Dúvida sobre camada 180",
          message: "Como funciona a pontuação de prontidão?",
          platform: "web",
          status: "open",
          createdAt: now,
          updatedAt: now,
        },
      ]);

    try {
      const caller = appRouter.createCaller(makeCtx(9));
      const items = await caller.help.myTickets();
      expect(listSpy).toHaveBeenCalledWith(9);
      expect(items).toHaveLength(1);
      expect(items[0]?.subject).toBe("Dúvida sobre camada 180");
    } finally {
      listSpy.mockRestore();
    }
  });
});
