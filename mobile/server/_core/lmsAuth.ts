import { ONE_YEAR_MS } from "../../shared/const.js";
import type { Express, Request, Response } from "express";
import { getUserByOpenId, upsertUser } from "../db";
import { getSessionCookieName, getSessionCookieOptions } from "./cookies";
import { ENV } from "./env";
import { sdk } from "./sdk";

export type TriviaUserRole = "user" | "professor" | "admin";
export type LmsIdentity = {
  openId: string;
  name: string | null;
  email: string | null;
  role: TriviaUserRole;
};

const DEFAULT_LMS_URL = "https://kodoo.online";
const PROFESSOR_ROLES = new Set([
  "Professor",
  "Course Creator",
  "Trivia Editor",
  "Trivia Reviewer",
  "Trivia Integrator",
  "Moderator",
  "Batch Evaluator",
]);

export function resolveTriviaRoleFromFrappeRoles(roles: unknown): TriviaUserRole {
  if (!Array.isArray(roles)) return "user";
  const normalized = new Set(roles.filter((role): role is string => typeof role === "string").map(role => role.trim()));
  if (normalized.has("System Manager")) return "admin";
  if (Array.from(PROFESSOR_ROLES).some(role => normalized.has(role))) return "professor";
  return "user";
}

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
 * entre o backend do Trivia e o LMS; nunca são enviadas ao navegador ou ao app.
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
  let role: TriviaUserRole = "user";

  try {
    const identityResponse = await fetch(`${baseUrl()}/api/method/trivia_sync.api.get_session_identity`, {
      headers: { Accept: "application/json", Cookie: `sid=${sid}` },
      signal: AbortSignal.timeout(8000),
    });
    if (identityResponse.ok) {
      const payload = (await identityResponse.json()) as { message?: { roles?: string[]; trivia_role?: string } };
      const directRole = payload.message?.trivia_role;
      role = directRole === "admin" || directRole === "professor" || directRole === "user"
        ? directRole
        : resolveTriviaRoleFromFrappeRoles(payload.message?.roles);
    }
  } catch {
    // Fallback to student role when legacy Frappe lacks identity endpoint.
  }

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
  return { openId: email, email, name, role };
}

function buildUserResponse(user: {
  id?: number | null;
  openId: string;
  name?: string | null;
  email?: string | null;
  loginMethod?: string | null;
  lastSignedIn?: Date | null;
  role?: TriviaUserRole | null;
  termsStatus?: "pending" | "accepted" | null;
  termsVersion?: string | null;
  termsAcceptedAt?: Date | null;
}) {
  return {
    id: user.id ?? 0,
    openId: user.openId,
    name: user.name ?? null,
    email: user.email ?? null,
    loginMethod: user.loginMethod ?? null,
    role: user.role ?? "user",
    termsStatus: user.termsStatus ?? "pending",
    termsVersion: user.termsVersion ?? null,
    termsAcceptedAt: user.termsAcceptedAt ? user.termsAcceptedAt.toISOString() : null,
    lastSignedIn: (user.lastSignedIn ?? new Date()).toISOString(),
  };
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
      const lastSignedIn = new Date();
      await upsertUser({
        openId: identity.openId,
        name: identity.name,
        email: identity.email,
        loginMethod: "frappe-lms",
        role: identity.role,
        lastSignedIn,
      });

      const saved = await getUserByOpenId(identity.openId);
      const user = saved ?? {
        id: 0,
        ...identity,
        loginMethod: "frappe-lms",
        role: identity.role,
        lastSignedIn,
      };

      const sessionToken = await sdk.createSessionToken(identity.openId, {
        name: identity.name || identity.email || "Trivia",
        role: identity.role,
        expiresInMs: ONE_YEAR_MS,
      });
      res.cookie(getSessionCookieName(req), sessionToken, {
        ...getSessionCookieOptions(req),
        maxAge: ONE_YEAR_MS,
      });
      return res.json({
        ok: true,
        sessionToken,
        user: buildUserResponse({ ...user, role: identity.role }),
      });
    } catch (error) {
      console.warn("[LMS Auth] Falha no login:", error instanceof Error ? error.message : error);
      return res.status(401).json({
        error: error instanceof Error ? error.message : "Falha ao entrar com o LMS.",
      });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    res.clearCookie(getSessionCookieName(req), {
      ...getSessionCookieOptions(req),
      maxAge: -1,
    });
    res.json({ success: true });
  });

  app.get("/api/auth/me", async (req: Request, res: Response) => {
    try {
      const user = await sdk.authenticateRequest(req);
      res.json({ user: buildUserResponse(user) });
    } catch {
      res.status(401).json({ error: "Não autenticado", user: null });
    }
  });

  // Estabelece o cookie na origem da API a partir de um Bearer token (webview/preview).
  app.post("/api/auth/session", async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
      return res.status(400).json({ error: "Bearer token required" });
    }

    try {
      const user = await sdk.authenticateRequest(req);
      const token = authHeader.slice("Bearer ".length).trim();
      res.cookie(getSessionCookieName(req), token, {
        ...getSessionCookieOptions(req),
        maxAge: ONE_YEAR_MS,
      });
      return res.json({ success: true, user: buildUserResponse(user) });
    } catch {
      return res.status(401).json({ error: "Token inválido" });
    }
  });
}
