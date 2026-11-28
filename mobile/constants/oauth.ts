import Constants from "expo-constants";
import * as ReactNative from "react-native";

// Keep in sync with app.config.ts (scheme: trivia). O schema é mantido apenas
// para compatibilidade de deep links já emitidos; o login usa credenciais do LMS.
export const DEEP_LINK_SCHEME = "trivia";

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;

const PRODUCTION_TRIVIA_URL = "https://trivia.kodoo.online";
const API_BASE_URL = extra.apiBaseUrl ?? process.env.EXPO_PUBLIC_API_BASE_URL ?? "";

/**
 * Get the API base URL. Em clientes nativos (APK/IPA), conecta por padrão ao
 * endpoint exclusivo do aluno/professor em https://trivia.kodoo.online.
 */
export function getApiBaseUrl(): string {
  if (API_BASE_URL) {
    return API_BASE_URL.replace(/\/$/, "");
  }

  if (ReactNative.Platform.OS === "web" && typeof window !== "undefined" && window.location) {
    const { protocol, hostname } = window.location;
    const apiHostname = hostname.replace(/^8081-/, "3000-");
    if (apiHostname !== hostname) {
      return `${protocol}//${apiHostname}`;
    }
    if (hostname === "trivia.kodoo.online") {
      return `${protocol}//${hostname}`;
    }
    return "";
  }

  return PRODUCTION_TRIVIA_URL;
}

export const SESSION_TOKEN_KEY = "app_session_token";
export const USER_INFO_KEY = "manus-runtime-user-info";
