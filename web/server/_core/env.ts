export const ENV = {
  appId: process.env.VITE_APP_ID ?? "trivia",
  cookieSecret: process.env.JWT_SECRET ?? "trivia-local-session-secret",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  frappeLmsBaseUrl: process.env.FRAPPE_LMS_BASE_URL ?? "https://trivia.kodoo.online",
  frappeLmsApiKey: process.env.FRAPPE_LMS_API_KEY ?? "",
  frappeLmsApiSecret: process.env.FRAPPE_LMS_API_SECRET ?? "",
  triviaLmsSyncToken: process.env.TRIVIA_LMS_SYNC_TOKEN ?? "",
};
