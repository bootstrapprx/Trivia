import crypto from "node:crypto";

const isProduction = process.env.NODE_ENV === "production";

function resolveMobileServerSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured) return configured;
  if (isProduction) {
    throw new Error("JWT_SECRET é obrigatória em produção.");
  }
  return crypto.randomBytes(32).toString("hex");
}

export const ENV = {
  appId: process.env.VITE_APP_ID ?? process.env.EXPO_PUBLIC_APP_ID ?? "trivia",
  cookieSecret: resolveMobileServerSecret(),
  databaseUrl: process.env.DATABASE_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction,
  // TODO(replace-manus): Forge gateway used by services/{storage,notify}.ts.
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  frappeLmsBaseUrl: process.env.FRAPPE_LMS_BASE_URL ?? "https://kodoo.online",
};
