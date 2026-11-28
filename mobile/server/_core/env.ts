import crypto from "node:crypto";

const isProduction = process.env.NODE_ENV === "production";

function resolveMobileServerSecret(): string {
  const configured = (process.env.MANUS_JWT_SECRET ?? process.env.JWT_SECRET)?.trim();
  if (configured) return configured;
  if (isProduction) {
    throw new Error("JWT_SECRET é obrigatória em produção.");
  }
  return crypto.randomBytes(32).toString("hex");
}

export const ENV = {
  appId: process.env.MANUS_PROJECT_ID ?? process.env.VITE_APP_ID ?? "trivia",
  cookieSecret: resolveMobileServerSecret(),
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.MANUS_OAUTH_API_URL ?? process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction,
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  frappeLmsBaseUrl: process.env.FRAPPE_LMS_BASE_URL ?? "https://kodoo.online",
};
