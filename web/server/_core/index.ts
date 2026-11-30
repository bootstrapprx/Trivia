import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { ensureDbMigrated } from "./db";
import { ENV } from "./env";
import { registerLmsAuthRoutes } from "./lmsAuth";
import { registerStorageRoutes } from "../services/storage";
import {
  authenticateReminderCallback,
  REMINDER_CALLBACK_PATH,
} from "../services/reminders";
import { sdk } from "./sdk";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import {
  normalizeContent,
  parseContentPayload,
  importFormatFromContentType,
} from "../integrations/frappe/contentAdapter";
import { importEducationalContent } from "../modules/content/queries";
import {
  getReminderByTaskUid,
  touchReminder,
} from "../modules/reminders/queries";

const API_RATE_WINDOW_MS = 60_000;
const API_RATE_MAX = 240;
const apiRateMap = new Map<string, { count: number; resetAt: number }>();

function checkApiRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = apiRateMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    apiRateMap.set(ip, { count: 1, resetAt: now + API_RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= API_RATE_MAX) return false;
  entry.count += 1;
  return true;
}

function timingSafeTokenMatch(expected: string, received: string): boolean {
  if (!expected || !received) return false;
  const a = Buffer.from(expected, "utf-8");
  const b = Buffer.from(received, "utf-8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isOriginAllowed(
  origin: string | undefined,
  hostHeader: string | undefined
): boolean {
  if (!origin) return true;
  if (ENV.corsOrigins.includes(origin)) return true;
  if (hostHeader) {
    try {
      const parsed = new URL(origin);
      if (parsed.host === hostHeader) return true;
    } catch {
      return false;
    }
  }
  return false;
}

function isPortAvailable(port: number, host: string): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, host, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(
  startPort: number = 3000,
  host: string = "127.0.0.1"
): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port, host)) return port;
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  const server = createServer(app);

  // Hardening HTTP headers, strict CORS allowlist & CSRF Origin check for cookie-authenticated mutations.
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()"
    );
    if (ENV.isProduction) {
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://trivia.kodoo.online; frame-ancestors 'none'; object-src 'none'; base-uri 'self'"
      );
    }

    const origin = req.headers.origin;
    if (origin && isOriginAllowed(origin, req.headers.host)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, X-Trivia-Sync-Token"
      );
    }
    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }
    if (!["GET", "HEAD", "POST"].includes(req.method)) {
      return res.status(405).json({ error: "method-not-allowed" });
    }

    // CSRF defense-in-depth for cookie-authenticated state-changing requests
    if (
      req.method === "POST" &&
      req.path.startsWith("/api/") &&
      req.path !== "/api/integrations/frappe-lms/sync" &&
      !req.headers.authorization &&
      req.headers.cookie
    ) {
      if (origin && !isOriginAllowed(origin, req.headers.host)) {
        return res.status(403).json({ error: "csrf-origin-rejected" });
      }
    }

    if (req.path.startsWith("/api/")) {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      if (!checkApiRateLimit(ip)) {
        return res.status(429).json({ error: "rate-limit-exceeded" });
      }
    }
    return next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "trivia-web",
      lmsOrigin: ENV.frappeLmsBaseUrl,
      timestamp: new Date().toISOString(),
    });
  });

  const resolveAppImageArtifact = (): {
    fullPath: string;
    fileName: string;
    sizeMb: number;
  } | null => {
    const candidateDirs = [
      path.resolve("/app/releases"),
      path.resolve(process.cwd(), "dist", "appimage"),
    ];
    for (const dir of candidateDirs) {
      try {
        if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
        const resolvedBase = fs.realpathSync(dir);
        const files = fs
          .readdirSync(resolvedBase)
          .filter(name => /^[A-Za-z0-9._-]+\.AppImage$/.test(name))
          .sort();
        if (!files.length) continue;
        const chosen = path.basename(files[files.length - 1]);
        const resolvedFile = path.resolve(resolvedBase, chosen);
        if (!resolvedFile.startsWith(resolvedBase + path.sep)) continue;
        const stat = fs.statSync(resolvedFile);
        if (!stat.isFile()) continue;
        return {
          fullPath: resolvedFile,
          fileName: chosen,
          sizeMb: Math.round((stat.size / (1024 * 1024)) * 10) / 10,
        };
      } catch {
        continue;
      }
    }
    return null;
  };

  app.get("/api/downloads/desktop-info", (_req, res) => {
    const artifact = resolveAppImageArtifact();
    if (!artifact) {
      return res.json({
        available: false,
        fileName: "Trivia-Desktop.AppImage",
        sizeMb: 0,
        downloadUrl: "/api/downloads/appimage",
      });
    }
    return res.json({
      available: true,
      fileName: artifact.fileName,
      sizeMb: artifact.sizeMb,
      downloadUrl: "/api/downloads/appimage",
    });
  });

  app.get("/api/downloads/appimage", (_req, res) => {
    const artifact = resolveAppImageArtifact();
    if (!artifact) {
      return res.status(404).json({ error: "appimage-unavailable" });
    }
    return res.download(artifact.fullPath, artifact.fileName);
  });

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageRoutes(app);
  registerLmsAuthRoutes(app);
  app.use(
    "/api/content/import",
    express.text({
      type: ["text/yaml", "application/yaml", "text/x-yaml", "text/plain"],
      limit: "7mb",
    })
  );
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  app.post("/api/content/import", async (req, res) => {
    try {
      const user = await sdk.authenticateRequest(req);
      if (user.role !== "admin")
        return res.status(403).json({ error: "admin-only" });
      const format =
        req.body?.format === "yaml" || req.body?.format === "json"
          ? req.body.format
          : importFormatFromContentType(req.headers["content-type"]);
      const payload =
        typeof req.body === "string"
          ? req.body
          : typeof req.body?.payload === "string"
            ? req.body.payload
            : req.body?.payload || req.body;
      const result = await importEducationalContent(
        normalizeContent(parseContentPayload(payload, format))
      );
      return res.json({ ok: true, format, result });
    } catch (error) {
      return res
        .status(400)
        .json({
          error:
            error instanceof Error
              ? error.message
              : "Falha ao importar conteúdo.",
        });
    }
  });
  app.post("/api/integrations/frappe-lms/sync", async (req, res) => {
    try {
      const expected = ENV.triviaLmsSyncToken;
      const received = req.header("x-trivia-sync-token") ?? "";
      if (!timingSafeTokenMatch(expected, received))
        return res.status(401).json({ error: "invalid-sync-token" });
      const result = await importEducationalContent(normalizeContent(req.body));
      return res.json({ ok: true, source: "frappe-lms", result });
    } catch (error) {
      return res
        .status(400)
        .json({
          error:
            error instanceof Error
              ? error.message
              : "Falha ao sincronizar conteúdo do Frappe LMS.",
        });
    }
  });

  app.post(REMINDER_CALLBACK_PATH, async (req, res) => {
    try {
      const callback = await authenticateReminderCallback(req);
      if (!callback) return res.status(403).json({ error: "cron-only" });
      const reminder = await getReminderByTaskUid(callback.taskUid);
      if (!reminder) return res.json({ ok: true, skipped: "orphan" });
      await touchReminder(reminder.id);
      return res.json({
        ok: true,
        reminderId: reminder.id,
        title: reminder.title,
        channel: "in-app",
      });
    } catch (error) {
      console.error(
        "[StudyReminder] Falha na execução agendada:",
        error instanceof Error ? error.message : "unknown"
      );
      return res.status(500).json({
        error: "Erro interno ao processar lembrete agendado.",
        timestamp: new Date().toISOString(),
      });
    }
  });

  if (process.env.DATABASE_URL && process.env.NODE_ENV !== "test") {
    await ensureDbMigrated();
  }

  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000", 10);
  const listenHost = process.env.HOST?.trim() || "127.0.0.1";
  const port = await findAvailablePort(preferredPort, listenHost);
  if (port !== preferredPort)
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  server.listen(port, listenHost, () =>
    console.log(`Server running on http://${listenHost}:${port}/`)
  );
}

startServer().catch(console.error);
