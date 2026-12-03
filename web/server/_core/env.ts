import crypto from "node:crypto";

const isProduction = process.env.NODE_ENV === "production";

function resolveCookieSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured) return configured;
  if (isProduction) {
    throw new Error(
      "JWT_SECRET é obrigatória em produção (NODE_ENV=production)."
    );
  }
  console.warn(
    "[Security] JWT_SECRET ausente em ambiente não-produtivo; gerando segredo efêmero isolado por instância."
  );
  return crypto.randomBytes(32).toString("hex");
}

function resolveCorsOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS?.trim();
  if (raw) {
    return raw
      .split(",")
      .map(item => item.trim())
      .filter(Boolean);
  }
  return isProduction
    ? ["https://trivia.kodoo.online"]
    : [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://127.0.0.1:3789",
      ];
}

export const ENV = {
  appId: process.env.VITE_APP_ID ?? "trivia",
  cookieSecret: resolveCookieSecret(),
  databaseUrl: process.env.DATABASE_URL ?? "",
  // TODO(replace-manus): only used by services/reminders.ts (Heartbeat callback auth).
  heartbeatAuthUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction,
  corsOrigins: resolveCorsOrigins(),
  // Forge gateway remains in use by storage, reminders, and notifications.
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  openaiApiKey: process.env.OPENAI_API_KEY?.trim() ?? "",
  openaiBaseUrl:
    process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
  omnirouteEnabled:
    process.env.OMNIROUTE_ENABLED === "true" ||
    process.env.OMNIROUTE_ENABLED === "1",
  omnirouteBaseUrl:
    process.env.OMNIROUTE_BASE_URL?.trim() || "http://127.0.0.1:20128/v1",
  omnirouteApiKey: process.env.OMNIROUTE_API_KEY?.trim() ?? "",
  omnirouteModel: process.env.OMNIROUTE_MODEL?.trim() ?? "",
  frappeLmsBaseUrl: process.env.FRAPPE_LMS_BASE_URL ?? "https://kodoo.online",
  frappeLmsApiKey: process.env.FRAPPE_LMS_API_KEY ?? "",
  frappeLmsApiSecret: process.env.FRAPPE_LMS_API_SECRET ?? "",
  triviaLmsSyncToken: process.env.TRIVIA_LMS_SYNC_TOKEN ?? "",
};
