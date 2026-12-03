import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import * as db from "./db";
import { ENV } from "./env";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

export type TriviaUserRole = "user" | "professor" | "admin";
export type LmsIdentity = {
  openId: string;
  name: string | null;
  email: string | null;
  role: TriviaUserRole;
};

// kodoo.online é o domínio master Frappe (professoradm + origem de credenciais e acervo).
// TODO(security): OAuth social, MFA/TOTP e detecção de senhas vazadas dos usuários finais são gerenciados centralmente pelo provedor de identidade Frappe em https://kodoo.online.
const DEFAULT_LMS_URL = "https://kodoo.online";

const PROFESSOR_ROLES = new Set([
  "Course Creator",
  "Trivia Editor",
  "Trivia Reviewer",
  "Trivia Integrator",
  "Moderator",
  "Batch Evaluator",
]);

const LOGIN_WINDOW_MS = 60_000;
const LOGIN_MAX_ATTEMPTS = 15;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function resolveTriviaRoleFromFrappeRoles(
  roles: unknown
): TriviaUserRole {
  if (!Array.isArray(roles)) return "user";
  const normalized = new Set(
    roles.filter((r): r is string => typeof r === "string").map(r => r.trim())
  );
  if (normalized.has("System Manager")) return "admin";
  for (const role of Array.from(PROFESSOR_ROLES)) {
    if (normalized.has(role)) return "professor";
  }
  return "user";
}

function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const current = loginAttempts.get(ip);
  if (!current || current.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (current.count >= LOGIN_MAX_ATTEMPTS) return false;
  current.count += 1;
  return true;
}

function baseUrl(): string {
  return (ENV.frappeLmsBaseUrl || DEFAULT_LMS_URL).replace(/\/$/, "");
}

function readCookies(headers: Headers): Record<string, string> {
  const values: string[] =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : (headers.get("set-cookie") ?? "")
          .split(/,(?=\s*[^;,=]+=)/)
          .filter(Boolean);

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

async function fetchSessionRoleAndIdentity(
  sid: string,
  knownEmail: string | null
): Promise<{
  email: string | null;
  fullName: string | null;
  role: TriviaUserRole;
}> {
  try {
    const identityRes = await fetch(
      `${baseUrl()}/api/method/trivia_sync.api.get_session_identity`,
      {
        headers: { Accept: "application/json", Cookie: `sid=${sid}` },
        signal: AbortSignal.timeout(8000),
      }
    );
    if (identityRes.ok) {
      const payload = (await identityRes.json()) as {
        message?: {
          email?: string;
          full_name?: string;
          roles?: string[];
          trivia_role?: string;
        };
      };
      const msg = payload?.message;
      if (msg && typeof msg === "object") {
        const directRole =
          msg.trivia_role === "admin" ||
          msg.trivia_role === "professor" ||
          msg.trivia_role === "user"
            ? msg.trivia_role
            : resolveTriviaRoleFromFrappeRoles(msg.roles);
        return {
          email:
            typeof msg.email === "string" && msg.email !== "Guest"
              ? msg.email
              : knownEmail,
          fullName: typeof msg.full_name === "string" ? msg.full_name : null,
          role: directRole,
        };
      }
    }
  } catch {
    // Fallback para instâncias Frappe sem o método get_session_identity ainda migrado.
  }

  if (knownEmail && ENV.frappeLmsApiKey && ENV.frappeLmsApiSecret) {
    try {
      const userRes = await fetch(
        `${baseUrl()}/api/resource/User/${encodeURIComponent(knownEmail)}`,
        {
          headers: {
            Accept: "application/json",
            Authorization: `token ${ENV.frappeLmsApiKey}:${ENV.frappeLmsApiSecret}`,
          },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (userRes.ok) {
        const payload = (await userRes.json()) as {
          data?: { full_name?: string; roles?: Array<{ role?: string }> };
        };
        const roleNames = (payload.data?.roles ?? [])
          .map(item => item.role)
          .filter((item): item is string => Boolean(item));
        return {
          email: knownEmail,
          fullName: payload.data?.full_name ?? null,
          role: resolveTriviaRoleFromFrappeRoles(roleNames),
        };
      }
    } catch {
      // Mantém papel padrão de aluno se a consulta suplementar falhar.
    }
  }

  return { email: knownEmail, fullName: null, role: "user" };
}

/**
 * Valida usuário/senha diretamente no Frappe LMS (kodoo.online). As credenciais
 * trafegam apenas entre o backend do Trivia e o Frappe; nunca chegam ao cliente.
 */
export async function authenticateWithLms(
  username: string,
  password: string
): Promise<LmsIdentity> {
  const usr = username.trim();
  if (!usr || !password) throw new Error("Usuário e senha são obrigatórios.");

  let loginResponse: globalThis.Response;
  try {
    loginResponse = await fetch(`${baseUrl()}/api/method/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ usr, pwd: password }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error(
      "Não foi possível contatar o LMS. Tente novamente em instantes."
    );
  }

  if (!loginResponse.ok) throw new Error("Usuário ou senha inválidos no LMS.");

  const cookies = readCookies(loginResponse.headers);
  const sid = cookies.sid;
  if (!sid || sid === "Guest")
    throw new Error("A sessão do LMS não foi iniciada.");

  let email =
    cookies.user_id && cookies.user_id !== "Guest" ? cookies.user_id : null;
  let name =
    cookies.full_name && cookies.full_name !== "Guest"
      ? cookies.full_name
      : null;

  const enriched = await fetchSessionRoleAndIdentity(sid, email);
  if (!email && enriched.email) email = enriched.email;
  if (!name && enriched.fullName) name = enriched.fullName;

  if (!email) {
    try {
      const meResponse = await fetch(
        `${baseUrl()}/api/method/frappe.auth.get_logged_user`,
        {
          headers: { Cookie: `sid=${sid}` },
          signal: AbortSignal.timeout(10000),
        }
      );
      if (meResponse.ok) {
        const payload = (await meResponse.json()) as { message?: unknown };
        if (
          typeof payload.message === "string" &&
          payload.message &&
          payload.message !== "Guest"
        ) {
          email = payload.message;
        }
      }
    } catch {
      // Mantém a identidade obtida pelos cookies de login.
    }
  }

  if (!email) throw new Error("Não foi possível identificar o usuário no LMS.");
  const effectiveRole: TriviaUserRole =
    ENV.ownerOpenId && ENV.ownerOpenId === email ? "admin" : enriched.role;
  return { openId: email, email, name, role: effectiveRole };
}

function serializeAuthUser(user: {
  id?: number | null;
  openId: string;
  name?: string | null;
  email?: string | null;
  role?: TriviaUserRole | null;
  loginMethod?: string | null;
  termsStatus?: "pending" | "accepted" | null;
  termsVersion?: string | null;
  termsAcceptedAt?: Date | null;
  lastSignedIn?: Date | null;
}) {
  return {
    id: user.id ?? 0,
    openId: user.openId,
    name: user.name ?? null,
    email: user.email ?? null,
    role: user.role ?? "user",
    loginMethod: user.loginMethod ?? "frappe-lms",
    termsStatus: user.termsStatus ?? "pending",
    termsVersion: user.termsVersion ?? null,
    termsAcceptedAt: user.termsAcceptedAt ? user.termsAcceptedAt.toISOString() : null,
    lastSignedIn: (user.lastSignedIn ?? new Date()).toISOString(),
  };
}

export function registerLmsAuthRoutes(app: Express) {
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (!checkLoginRateLimit(clientIp)) {
      return res
        .status(429)
        .json({
          error:
            "Muitas tentativas de login. Aguarde um minuto e tente novamente.",
        });
    }

    const { username, password } = (req.body ?? {}) as Record<string, unknown>;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password ||
      username.length > 320 ||
      password.length > 320
    ) {
      return res
        .status(400)
        .json({ error: "Usuário e senha do LMS são obrigatórios." });
    }

    try {
      const identity = await authenticateWithLms(username, password);
      const signedInAt = new Date();
      await db.upsertUser({
        openId: identity.openId,
        name: identity.name,
        email: identity.email,
        role: identity.role,
        loginMethod: "frappe-lms",
        lastSignedIn: signedInAt,
      });

      const persisted = await db.getUserByOpenId(identity.openId);
      const effectiveRole: TriviaUserRole =
        persisted?.role === "admin" && identity.role !== "admin"
          ? "admin"
          : identity.role;

      const sessionToken = await sdk.createSessionToken(identity.openId, {
        name: identity.name || identity.email || "Trivia",
        role: effectiveRole,
        expiresInMs: ONE_YEAR_MS,
      });
      res.cookie(COOKIE_NAME, sessionToken, {
        ...getSessionCookieOptions(req),
        maxAge: ONE_YEAR_MS,
      });
      return res.json({
        ok: true,
        sessionToken,
        user: serializeAuthUser({
          id: persisted?.id ?? 0,
          openId: identity.openId,
          name: persisted?.name ?? identity.name,
          email: persisted?.email ?? identity.email,
          role: effectiveRole,
          loginMethod: "frappe-lms",
          lastSignedIn: signedInAt,
        }),
      });
    } catch (error) {
      console.warn("[LMS Auth] Falha no login");
      return res.status(401).json({
        error:
          error instanceof Error ? error.message : "Falha ao entrar com o LMS.",
      });
    }
  });

  app.get("/api/auth/me", async (req: Request, res: Response) => {
    try {
      const user = await sdk.authenticateRequest(req);
      return res.json({ user: serializeAuthUser(user) });
    } catch {
      return res.json({ user: null });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    const cookieOptions = getSessionCookieOptions(req);
    res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return res.json({ ok: true });
  });

  app.post("/api/auth/session", async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      const bearer =
        typeof authHeader === "string" && authHeader.startsWith("Bearer ")
          ? authHeader.slice(7).trim()
          : "";
      if (!bearer) return res.status(401).json({ error: "Token ausente." });
      const verified = await sdk.verifySession(bearer);
      if (!verified) return res.status(401).json({ error: "Sessão inválida." });
      res.cookie(COOKIE_NAME, bearer, {
        ...getSessionCookieOptions(req),
        maxAge: ONE_YEAR_MS,
      });
      return res.json({ ok: true });
    } catch {
      return res.status(401).json({ error: "Falha ao estabelecer sessão." });
    }
  });
}
