import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import * as db from "../db";
import { registerLmsAuthRoutes } from "./lmsAuth";
import { registerStorageProxy } from "./storageProxy";
import { sdk } from "./sdk";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { normalizeContent, parseContentPayload, importFormatFromContentType } from "../contentAdapter";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) return port;
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerLmsAuthRoutes(app);
  app.use("/api/content/import", express.text({ type: ["text/yaml", "application/yaml", "text/x-yaml", "text/plain"], limit: "7mb" }));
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
      if (user.role !== "admin") return res.status(403).json({ error: "admin-only" });
      const format = req.body?.format === "yaml" || req.body?.format === "json" ? req.body.format : importFormatFromContentType(req.headers["content-type"]);
      const payload = typeof req.body === "string" ? req.body : typeof req.body?.payload === "string" ? req.body.payload : req.body?.payload || req.body;
      const result = await db.importEducationalContent(normalizeContent(parseContentPayload(payload, format)));
      return res.json({ ok: true, format, result });
    } catch (error) {
      return res.status(400).json({ error: error instanceof Error ? error.message : "Falha ao importar conteúdo." });
    }
  });
  app.post("/api/integrations/frappe-lms/sync", async (req, res) => {
    try {
      const expected = process.env.TRIVIA_LMS_SYNC_TOKEN ?? "";
      const received = req.header("x-trivia-sync-token") ?? "";
      if (!expected || received !== expected) return res.status(401).json({ error: "invalid-sync-token" });
      const result = await db.importEducationalContent(normalizeContent(req.body));
      return res.json({ ok: true, source: "frappe-lms", result });
    } catch (error) {
      return res.status(400).json({ error: error instanceof Error ? error.message : "Falha ao sincronizar conteúdo do Frappe LMS." });
    }
  });

  app.post("/api/scheduled/studyReminder", async (req, res) => {
    try {
      const user = await sdk.authenticateRequest(req);
      if (!user.isCron || !user.taskUid) return res.status(403).json({ error: "cron-only" });
      const reminder = await db.getReminderByTaskUid(user.taskUid);
      if (!reminder) return res.json({ ok: true, skipped: "orphan" });
      await db.touchReminder(reminder.id);
      return res.json({ ok: true, reminderId: reminder.id, title: reminder.title, channel: "in-app" });
    } catch (error) {
      return res.status(500).json({
        error: String(error),
        stack: error instanceof Error ? error.stack : undefined,
        context: { url: req.originalUrl },
        timestamp: new Date().toISOString(),
      });
    }
  });

  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);
  if (port !== preferredPort) console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  server.listen(port, () => console.log(`Server running on http://localhost:${port}/`));
}

startServer().catch(console.error);
