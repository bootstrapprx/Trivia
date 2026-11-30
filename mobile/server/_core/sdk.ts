import { ONE_YEAR_MS } from "../../shared/const.js";
import { ForbiddenError } from "../../shared/_core/errors.js";
import type { Request } from "express";
import { SignJWT, jwtVerify } from "jose";
import type { User } from "../../drizzle/schema";
import * as db from "../db";
import { ENV } from "./env";
import { currentSessionCookie } from "./cookies";

/**
 * Trivia mobile sessions: HS256 JWTs signed with JWT_SECRET, issued after the
 * Frappe LMS login (see lmsAuth.ts) and carried in either an
 * `Authorization: Bearer` header (native SecureStore) or the host-only cookie.
 */

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0;

const CRON_OPEN_ID_PREFIX = "cron_";

export type SessionPayload = {
  openId: string;
  appId: string;
  name: string;
  role?: "user" | "professor" | "admin";
};

class SessionService {
  private getSessionSecret() {
    const secret = ENV.cookieSecret;
    return new TextEncoder().encode(secret);
  }

  /**
   * Create a session token for a Trivia user (the LMS email is the openId).
   */
  async createSessionToken(
    openId: string,
    options: { expiresInMs?: number; name?: string; role?: "user" | "professor" | "admin" } = {},
  ): Promise<string> {
    return this.signSession(
      {
        openId,
        appId: ENV.appId,
        name: options.name || "",
        role: options.role,
      },
      options,
    );
  }

  async signSession(
    payload: SessionPayload,
    options: { expiresInMs?: number } = {},
  ): Promise<string> {
    const issuedAt = Date.now();
    const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1000);
    const secretKey = this.getSessionSecret();

    return new SignJWT({
      openId: payload.openId,
      appId: payload.appId,
      name: payload.name,
      ...(payload.role ? { role: payload.role } : {}),
    })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setExpirationTime(expirationSeconds)
      .sign(secretKey);
  }

  async verifySession(
    cookieValue: string | undefined | null,
  ): Promise<{ openId: string; appId: string; name: string; role?: "user" | "professor" | "admin" } | null> {
    if (!cookieValue) {
      console.warn("[Auth] Missing session cookie");
      return null;
    }

    try {
      const secretKey = this.getSessionSecret();
      const { payload } = await jwtVerify(cookieValue, secretKey, {
        algorithms: ["HS256"],
      });
      const { openId, appId, name, role } = payload as Record<string, unknown>;

      if (!isNonEmptyString(openId) || !isNonEmptyString(appId) || !isNonEmptyString(name)) {
        console.warn("[Auth] Session payload missing required fields");
        return null;
      }

      const normalizedRole =
        role === "admin" || role === "professor" || role === "user" ? role : undefined;
      return {
        openId,
        appId,
        name,
        role: normalizedRole,
      };
    } catch {
      console.warn("[Auth] Session verification failed");
      return null;
    }
  }

  async authenticateRequest(req: Request): Promise<User> {
    // Native clients send the token from SecureStore; web uses the host-only cookie.
    const authHeader = req.headers.authorization || req.headers.Authorization;
    let token: string | undefined;
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
      token = authHeader.slice("Bearer ".length).trim();
    }

    const sessionCookie = token || currentSessionCookie(req);
    const session = await this.verifySession(sessionCookie);

    if (!session) {
      throw ForbiddenError("Invalid session cookie");
    }

    if (session.openId.startsWith(CRON_OPEN_ID_PREFIX)) {
      throw ForbiddenError("Scheduler sessions cannot access the app API");
    }

    const signedInAt = new Date();
    let user = await db.getUserByOpenId(session.openId);

    // LMS sessions are self-contained: if the database is not configured yet,
    // reconstruct the user from the signed payload.
    if (!user) {
      user = {
        id: 0,
        openId: session.openId,
        name: session.name || null,
        email: session.openId.includes("@") ? session.openId : null,
        loginMethod: "frappe-lms",
        role: ENV.ownerOpenId === session.openId ? "admin" : (session.role ?? "user"),
        createdAt: signedInAt,
        updatedAt: signedInAt,
        lastSignedIn: signedInAt,
      } as User;
    }

    await db.upsertUser({
      openId: user.openId,
      role: session.role ?? user.role,
      lastSignedIn: signedInAt,
    });

    return { ...user, role: session.role ?? user.role };
  }
}

export const sdk = new SessionService();
