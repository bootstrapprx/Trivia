/**
 * Scheduled study reminders.
 *
 * TODO(replace-manus): scheduling is delegated to the Manus "Heartbeat" cron
 * service on the Forge gateway (BUILT_IN_FORGE_API_URL / BUILT_IN_FORGE_API_KEY).
 * Heartbeat calls back `POST /api/scheduled/studyReminder` with a signed
 * `cron_*` session whose task id is resolved through the Manus WebDev auth API
 * (OAUTH_SERVER_URL). Replace both halves (schedule + callback auth) with our
 * own scheduler (node-cron, a queue, Cloudflare Cron...) by changing this file.
 */
import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { parse as parseCookieHeader } from "cookie";
import type { Request } from "express";
import { ENV } from "../_core/env";
import { sdk } from "../_core/sdk";

export const REMINDER_CALLBACK_PATH = "/api/scheduled/studyReminder";
const CRON_OPEN_ID_PREFIX = "cron_";

export type ReminderJob = {
  name: string;
  /** 6-field cron with seconds (`sec min hour dom mon dow`), UTC, min interval 60s. */
  cron: string;
  payload?: unknown;
  description?: string;
};

// ---------------------------------------------------------------------------
// Scheduling
// ---------------------------------------------------------------------------

const HEARTBEAT_SERVICE = "webdevtoken.v1.WebDevService";

function heartbeatEndpoint(rpc: string): string {
  if (!ENV.forgeApiUrl) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message:
        "Heartbeat service URL is not configured (BUILT_IN_FORGE_API_URL).",
    });
  }
  if (!ENV.forgeApiKey) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message:
        "Heartbeat service API key is not configured (BUILT_IN_FORGE_API_KEY).",
    });
  }
  const base = ENV.forgeApiUrl.endsWith("/")
    ? ENV.forgeApiUrl
    : `${ENV.forgeApiUrl}/`;
  return new URL(`${HEARTBEAT_SERVICE}/${rpc}`, base).toString();
}

function mapHttpError(status: number, detail: string, rpc: string): TRPCError {
  let code: TRPCError["code"] = "INTERNAL_SERVER_ERROR";
  if (status === 401) code = "UNAUTHORIZED";
  else if (status === 403) code = "FORBIDDEN";
  else if (status === 404) code = "NOT_FOUND";
  else if (status === 400 || status === 422) code = "BAD_REQUEST";
  else if (status === 409) code = "CONFLICT";
  else if (status === 429) code = "TOO_MANY_REQUESTS";
  return new TRPCError({
    code,
    message: `Heartbeat ${rpc} failed (${status})${detail ? `: ${detail}` : ""}`,
  });
}

/**
 * Schedules a reminder. `userSession` is the decoded `app_session_id` cookie
 * value of the user who owns the reminder (empty = project owner).
 */
export async function scheduleReminder(
  job: ReminderJob,
  userSession: string
): Promise<{ taskUid: string; nextExecutionAt?: string | null }> {
  const rpc = "CreateHeartbeatJob";
  const headers: Record<string, string> = {
    accept: "application/json",
    authorization: `Bearer ${ENV.forgeApiKey}`,
    "content-type": "application/json",
    "connect-protocol-version": "1",
  };
  if (userSession) headers["x-manus-user-session"] = userSession;

  let response: Response;
  try {
    response = await fetch(heartbeatEndpoint(rpc), {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: job.name,
        cronExpression: job.cron,
        callbackPath: REMINDER_CALLBACK_PATH,
        callbackMethod: "POST",
        callbackPayload:
          job.payload === undefined || job.payload === null
            ? "{}"
            : typeof job.payload === "string"
              ? job.payload
              : JSON.stringify(job.payload),
        description: job.description ?? "",
      }),
    });
  } catch (error) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `Heartbeat ${rpc} network error: ${String(error)}`,
    });
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw mapHttpError(response.status, detail, rpc);
  }
  return (await response.json()) as {
    taskUid: string;
    nextExecutionAt?: string | null;
  };
}

// ---------------------------------------------------------------------------
// Callback authentication
// ---------------------------------------------------------------------------

export function isCronOpenId(openId: string): boolean {
  return openId.startsWith(CRON_OPEN_ID_PREFIX);
}

function readSessionToken(req: Request): string | undefined {
  const cookies = parseCookieHeader(req.headers.cookie ?? "");
  const fromCookie = cookies[COOKIE_NAME];
  if (fromCookie) return fromCookie;
  const auth = req.headers.authorization;
  if (typeof auth === "string" && auth.startsWith("Bearer "))
    return auth.slice(7);
  return undefined;
}

/**
 * Validates a Heartbeat callback and returns the task id that fired.
 * Returns `null` when the request is not a valid cron callback.
 */
export async function authenticateReminderCallback(
  req: Request
): Promise<{ taskUid: string } | null> {
  const token = readSessionToken(req);
  const session = await sdk.verifySession(token);
  if (!session || !isCronOpenId(session.openId) || !token) return null;
  if (!ENV.heartbeatAuthUrl) return null;

  try {
    const response = await fetch(
      new URL(
        "/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt",
        ENV.heartbeatAuthUrl
      ),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jwtToken: token, projectId: ENV.appId }),
        signal: AbortSignal.timeout(30_000),
      }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as { taskUid?: string | null };
    return data.taskUid ? { taskUid: data.taskUid } : null;
  } catch (error) {
    console.warn("[Reminders] callback auth failed", String(error));
    return null;
  }
}
