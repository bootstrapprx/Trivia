export type LmsLoginResult = {
  ok: true;
  sessionToken?: string;
  user: {
    id?: number;
    openId: string;
    name: string | null;
    email: string | null;
    role?: "user" | "professor" | "admin";
  };
};

const OPEN_LOGIN_EVENT = "trivia:open-login";

/** Abre o dialog de login do LMS de qualquer ponto da interface. */
export function openLmsLogin(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_LOGIN_EVENT));
}

export function onOpenLmsLogin(handler: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(OPEN_LOGIN_EVENT, handler);
  return () => window.removeEventListener(OPEN_LOGIN_EVENT, handler);
}

/**
 * Envia as credenciais do LMS ao backend do Trivia. A senha nunca é usada
 * diretamente pelo navegador: o servidor valida no Frappe LMS e emite a sessão.
 */
export async function loginWithLms(username: string, password: string): Promise<LmsLoginResult> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ username, password }),
  });

  const payload = (await response.json().catch(() => ({}))) as
    | LmsLoginResult
    | { error?: string };

  if (!response.ok) {
    throw new Error(
      "error" in payload && payload.error ? payload.error : "Não foi possível entrar."
    );
  }

  return payload as LmsLoginResult;
}
