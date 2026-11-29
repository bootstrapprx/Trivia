import { afterEach, describe, expect, it, vi } from "vitest";
import { authenticateWithLms } from "../server/_core/lmsAuth";

afterEach(() => {
  vi.unstubAllGlobals();
});

function lmsHeaders() {
  const headers = new Headers();
  headers.append("set-cookie", "sid=mock-sid; Path=/; HttpOnly");
  headers.append("set-cookie", "user_id=aluno%40trivia.test; Path=/");
  headers.append("set-cookie", "full_name=Aluno%20Teste; Path=/");
  return headers;
}

describe("LMS password validation", () => {
  it("returns the LMS identity from the login cookies", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ message: "ok" }), { status: 200, headers: lmsHeaders() })),
    );

    await expect(authenticateWithLms("aluno", "senha123")).resolves.toEqual({
      openId: "aluno@trivia.test",
      email: "aluno@trivia.test",
      name: "Aluno Teste",
      role: "user",
    });
  });

  it("rejects invalid credentials", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ message: "Invalid login credentials" }), {
            status: 401,
            headers: { "content-type": "application/json" },
          }),
      ),
    );

    await expect(authenticateWithLms("aluno", "errada")).rejects.toThrow(
      "Usuário ou senha inválidos no LMS.",
    );
  });

  it("reports an unreachable LMS without leaking the network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("connection refused");
      }),
    );

    await expect(authenticateWithLms("aluno", "senha123")).rejects.toThrow(
      "Não foi possível contatar o LMS",
    );
  });
});
