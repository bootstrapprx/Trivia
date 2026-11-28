import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { ENV } from "./env";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

export type LmsIdentity = { openId: string; name: string | null; email: string | null };

const DEFAULT_LMS_URL = "https://trivia.kodoo.online";

function baseUrl(): string {
  return (ENV.frappeLmsBaseUrl || DEFAULT_LMS_URL).replace(/\/$/, "");
}

function readCookies(headers: Headers): Record<string, string> {
  const values: string[] =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : (headers.get("set-cookie") ?? "").split(/,(?=\s*[^;,=]+=)/).filter(Boolean);

  const jar: Record<string, string> = {};
  for (const value of values) {
    const pair = value.split(";", 1)[0];
    const separator = pair.indexOf("=");
    if (separator < 0) continue;
    const key = pair.slice(0, separator).trim();
    const raw = pair.slice(separator + 1).trim();
    try {
      jar[key] = decodeURIComponent(raw);
    } catch {
      jar[key] = raw;
    }
  }
  return jar;
}

/**
 * Valida usuário/senha diretamente no Frappe LMS. As credenciais trafegam apenas
 * entre o backend do Trivia e o LMS; elas nunca são enviadas ao navegador.
 */
export async function authenticateWithLms(username: string, password: string): Promise<LmsIdentity> {
  const usr = username.trim();
  if (!usr || !password) throw new Error("Usuário e senha são obrigatórios.");

  let loginResponse: globalThis.Response;
  try {
    loginResponse = await fetch(`${baseUrl()}/api/method/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ usr, pwd: password }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error("Não foi possível contatar o LMS. Tente novamente em instantes.");
  }

  if (!loginResponse.ok) throw new Error("Usuário ou senha inválidos no LMS.");

  const cookies = readCookies(loginResponse.headers);
  const sid = cookies.sid;
  if (!sid || sid === "Guest") throw new Error("A sessão do LMS não foi iniciada.");

  let email = cookies.user_id && cookies.user_id !== "Guest" ? cookies.user_id : null;
  const name = cookies.full_name && cookies.full_name !== "Guest" ? cookies.full_name : null;

  if (!email) {
    try {
      const meResponse = await fetch(`${baseUrl()}/api/method/frappe.auth.get_logged_user`, {
        headers: { Cookie: `sid=${sid}` },
        signal: AbortSignal.timeout(10000),
      });
      if (meResponse.ok) {
        const payload = (await meResponse.json()) as { message?: unknown };
        if (typeof payload.message === "string" && payload.message && payload.message !== "Guest") {
          email = payload.message;
        }
      }
    } catch {
      // Mantém a identidade obtida pelos cookies de login.
    }
  }

  if (!email) throw new Error("Não foi possível identificar o usuário no LMS.");
  return { openId: email, email, name };
}

export function registerLmsAuthRoutes(app: Express) {
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    const { username, password } = (req.body ?? {}) as Record<string, unknown>;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password ||
      username.length > 320 ||
      password.length > 320
    ) {
      return res.status(400).json({ error: "Usuário e senha do LMS são obrigatórios." });
    }

    try {
      const identity = await authenticateWithLms(username, password);
      await db.upsertUser({
        openId: identity.openId,
        name: identity.name,
        email: identity.email,
        loginMethod: "frappe-lms",
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.createSessionToken(identity.openId, {
        name: identity.name || identity.email || "Trivia",
        expiresInMs: ONE_YEAR_MS,
      });
      res.cookie(COOKIE_NAME, sessionToken, {
        ...getSessionCookieOptions(req),
        maxAge: ONE_YEAR_MS,
      });
      return res.json({ ok: true, user: identity });
    } catch (error) {
      console.warn("[LMS Auth] Falha no login:", error instanceof Error ? error.message : error);
      return res.status(401).json({
        error: error instanceof Error ? error.message : "Falha ao entrar com o LMS.",
      });
    }
  });
}
