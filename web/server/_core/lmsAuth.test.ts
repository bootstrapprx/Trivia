import { afterEach, describe, expect, it, vi } from "vitest";
import { authenticateWithLms } from "./lmsAuth";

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
  it("returns the LMS identity from the login cookies (default student role)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ message: "ok" }), {
            status: 200,
            headers: lmsHeaders(),
          })
      )
    );

    await expect(authenticateWithLms("aluno", "senha123")).resolves.toEqual({
      openId: "aluno@trivia.test",
      email: "aluno@trivia.test",
      name: "Aluno Teste",
      role: "user",
    });
  });

  it("maps Frappe Course Creator / Trivia Editor roles to professor on kodoo.online", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/method/login")) {
        return new Response(JSON.stringify({ message: "Logged In" }), {
          status: 200,
          headers: lmsHeaders(),
        });
      }
      if (url.includes("/api/method/trivia_sync.api.get_session_identity")) {
        return new Response(
          JSON.stringify({
            message: {
              email: "prof@kodoo.online",
              full_name: "Prof. Helena",
              roles: ["Course Creator", "Trivia Editor"],
              trivia_role: "professor",
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response("{}", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      authenticateWithLms("prof@kodoo.online", "senhaForte")
    ).resolves.toEqual({
      openId: "aluno@trivia.test",
      email: "aluno@trivia.test",
      name: "Aluno Teste",
      role: "professor",
    });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(
      "kodoo.online/api/method/login"
    );
  });

  it("rejects invalid credentials", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ message: "Invalid login credentials" }),
            {
              status: 401,
              headers: { "content-type": "application/json" },
            }
          )
      )
    );

    await expect(authenticateWithLms("aluno", "errada")).rejects.toThrow(
      "Usuário ou senha inválidos no LMS."
    );
  });

  it("reports an unreachable LMS without leaking the network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("connection refused");
      })
    );

    await expect(authenticateWithLms("aluno", "senha123")).rejects.toThrow(
      "Não foi possível contatar o LMS"
    );
  });
});
