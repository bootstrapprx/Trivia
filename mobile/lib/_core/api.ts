import { Platform } from "react-native";
import { getApiBaseUrl } from "@/constants/oauth";
import * as Auth from "./auth";

export type ApiUser = {
  id: number;
  openId: string;
  name: string | null;
  email: string | null;
  role?: "user" | "professor" | "admin";
  loginMethod: string | null;
  termsStatus?: "pending" | "accepted";
  termsVersion?: string | null;
  termsAcceptedAt?: string | null;
  lastSignedIn: string;
};

export type ProfessorOverviewSummary = {
  totalStudents: number;
  activeStudents7d: number;
  totalAttempts: number;
  averageAccuracy: number;
  subjectPerformance: Array<{ name: string; accuracy: number; totalQuestions: number }>;
};

type LmsLoginResponse = {
  ok: true;
  sessionToken?: string;
  user: ApiUser;
};

export async function apiCall<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  // Native clients authenticate with the token stored by SecureStore; web uses
  // the host-only cookie set by the LMS login endpoint.
  if (Platform.OS !== "web") {
    const sessionToken = await Auth.getSessionToken();
    if (sessionToken) {
      headers["Authorization"] = `Bearer ${sessionToken}`;
    }
  }

  const baseUrl = getApiBaseUrl();
  const cleanBaseUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = baseUrl ? `${cleanBaseUrl}${cleanEndpoint}` : endpoint;

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    const text = await response.text();
    let message = text;
    try {
      const parsed = JSON.parse(text) as { error?: string; message?: string };
      message = parsed.error || parsed.message || text;
    } catch {
      // Resposta em texto simples.
    }
    throw new Error(message || `Falha na API: ${response.statusText}`);
  }

  const contentType = response.headers.get("content-type");
  if (contentType?.includes("application/json")) {
    return (await response.json()) as T;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : {}) as T;
}

/**
 * Envia as credenciais do LMS ao backend do Trivia. O servidor valida no Frappe
 * LMS e devolve a sessão; a senha nunca fica no dispositivo.
 */
export async function loginWithLms(
  username: string,
  password: string,
): Promise<{ sessionToken: string | null; user: ApiUser }> {
  const result = await apiCall<LmsLoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  return { sessionToken: result.sessionToken ?? null, user: result.user };
}

export async function logout(): Promise<void> {
  await apiCall<void>("/api/auth/logout", { method: "POST" });
}

export async function getMe(): Promise<ApiUser | null> {
  try {
    const result = await apiCall<{ user: ApiUser | null }>("/api/auth/me");
    return result.user ?? null;
  } catch {
    return null;
  }
}

export async function getProfessorOverview(): Promise<ProfessorOverviewSummary | null> {
  try {
    const raw = await apiCall<{
      result?: { data?: { json?: ProfessorOverviewSummary } | ProfessorOverviewSummary };
    }>("/api/trpc/professor.overview");
    const data = raw?.result?.data;
    if (data && typeof data === "object" && "json" in data && data.json) {
      return data.json;
    }
    return (data as ProfessorOverviewSummary | undefined) ?? null;
  } catch {
    return null;
  }
}

// Establish session cookie on the backend from a Bearer token (webview/preview).
export async function establishSession(token: string): Promise<boolean> {
  try {
    const baseUrl = getApiBaseUrl();
    const url = `${baseUrl}/api/auth/session`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      credentials: "include",
    });
    return response.ok;
  } catch {
    return false;
  }
}
