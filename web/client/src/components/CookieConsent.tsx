import { useEffect, useState } from "react";
import { CURRENT_TERMS_VERSION } from "@shared/terms";
import { STORAGE_KEYS, readStoredJson, writeStored } from "@/app/storage";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Cookie, Settings2, ShieldCheck } from "lucide-react";

export type CookieConsentPreferences = {
  essential: true;
  preferences: boolean;
  analytics: boolean;
  version: string;
  updatedAt: string;
};

const OPEN_COOKIE_PREFS_EVENT = "trivia:open-cookie-preferences";

export function openCookiePreferences(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_PREFS_EVENT));
}

export function readCookieConsent(): CookieConsentPreferences | null {
  const stored = readStoredJson<CookieConsentPreferences | null>(
    STORAGE_KEYS.cookieConsent,
    null
  );
  if (!stored || typeof stored !== "object" || stored.essential !== true) {
    return null;
  }
  return stored;
}

function persistCookieConsent(prefs: CookieConsentPreferences): void {
  writeStored(STORAGE_KEYS.cookieConsent, JSON.stringify(prefs));
  if (typeof document !== "undefined") {
    const mode =
      prefs.preferences && prefs.analytics
        ? "all"
        : !prefs.preferences && !prefs.analytics
          ? "essential"
          : "custom";
    document.cookie = `trivia_cookie_consent=${mode}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }
}

export function CookieConsent() {
  const [saved, setSaved] = useState<CookieConsentPreferences | null>(() =>
    readCookieConsent()
  );
  const [bannerVisible, setBannerVisible] = useState(() => !readCookieConsent());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [preferences, setPreferences] = useState(
    () => saved?.preferences ?? true
  );
  const [analytics, setAnalytics] = useState(() => saved?.analytics ?? false);

  useEffect(() => {
    const handler = () => {
      const current = readCookieConsent();
      setPreferences(current?.preferences ?? true);
      setAnalytics(current?.analytics ?? false);
      setDialogOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_PREFS_EVENT, handler);
    return () => window.removeEventListener(OPEN_COOKIE_PREFS_EVENT, handler);
  }, []);

  const saveConsent = (nextPrefs: boolean, nextAnalytics: boolean) => {
    const next: CookieConsentPreferences = {
      essential: true,
      preferences: nextPrefs,
      analytics: nextAnalytics,
      version: CURRENT_TERMS_VERSION,
      updatedAt: new Date().toISOString(),
    };
    persistCookieConsent(next);
    setSaved(next);
    setPreferences(nextPrefs);
    setAnalytics(nextAnalytics);
    setBannerVisible(false);
    setDialogOpen(false);
  };

  return (
    <>
      {bannerVisible && (
        <aside
          aria-label="Consentimento de cookies"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-4xl rounded-2xl border border-[#cfd4cc] bg-[#f9f8f4]/95 p-4 shadow-xl backdrop-blur-md dark:border-[#2a3b38] dark:bg-[#16211f]/95 md:inset-x-6 md:bottom-5 md:p-5"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e76f51]/12 text-[#dd674f]">
                <Cookie className="h-4 w-4" />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#183432] dark:text-[#eef2ef]">
                  Privacidade e Cookies (LGPD)
                </p>
                <p className="text-xs leading-relaxed text-[#51605a] dark:text-[#b4c2bc]">
                  Usamos cookies essenciais para manter sua sessão autenticada e,
                  com sua permissão, preferências locais (tema e camada ativa) e
                  métricas de estudo.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(true)}
                className="gap-1.5 border-[#cfd4cc] text-xs"
              >
                <Settings2 className="h-3.5 w-3.5" />
                Gerenciar
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => saveConsent(false, false)}
                className="border-[#cfd4cc] text-xs"
              >
                Apenas essenciais
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => saveConsent(true, true)}
                className="bg-[#e76f51] text-white hover:bg-[#cd5d46] text-xs"
              >
                Aceitar todos
              </Button>
            </div>
          </div>
        </aside>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg border-[#d8dad2] bg-[#f9f8f4] text-[#202827]">
          <DialogHeader>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.16em] text-[#dd674f] uppercase">
              <ShieldCheck className="h-3.5 w-3.5" />
              PREFERÊNCIAS DE COOKIES · LGPD
            </span>
            <DialogTitle className="font-['DM_Serif_Display',serif] text-2xl font-normal text-[#183432]">
              Gerenciar consentimento
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-[#5b6963]">
              Escolha quais categorias opcionais deseja habilitar no Portal Trivia.
              Cookies essenciais permanecem sempre ativos para garantir login e
              segurança.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="flex items-start justify-between gap-4 rounded-xl border border-[#e0e3db] bg-white p-3.5">
              <div>
                <p className="text-sm font-semibold text-[#183432]">
                  Cookies essenciais
                </p>
                <p className="text-xs text-[#61706a]">
                  Autenticação de sessão (<code>app_session_id</code>), proteção
                  CSRF e registro do aceite de termos.
                </p>
              </div>
              <Switch checked disabled aria-label="Cookies essenciais sempre ativos" />
            </div>

            <div className="flex items-start justify-between gap-4 rounded-xl border border-[#e0e3db] bg-white p-3.5">
              <div>
                <p className="text-sm font-semibold text-[#183432]">
                  Preferências de interface
                </p>
                <p className="text-xs text-[#61706a]">
                  Lembra tema claro/escuro, camada ativa e posição da barra de
                  estudos no navegador.
                </p>
              </div>
              <Switch
                checked={preferences}
                onCheckedChange={setPreferences}
                aria-label="Ativar cookies de preferências"
              />
            </div>

            <div className="flex items-start justify-between gap-4 rounded-xl border border-[#e0e3db] bg-white p-3.5">
              <div>
                <p className="text-sm font-semibold text-[#183432]">
                  Análise e melhoria pedagógica
                </p>
                <p className="text-xs text-[#61706a]">
                  Métricas agregadas de uso para aprimorar trilhas, simulados e
                  desempenho do portal.
                </p>
              </div>
              <Switch
                checked={analytics}
                onCheckedChange={setAnalytics}
                aria-label="Ativar cookies de análise"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => saveConsent(false, false)}
              className="border-[#cfd4cc] text-[#3d5049]"
            >
              Apenas essenciais
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => saveConsent(preferences, analytics)}
                className="border-[#cfd4cc] text-[#183432]"
              >
                Salvar seleção
              </Button>
              <Button
                type="button"
                onClick={() => saveConsent(true, true)}
                className="bg-[#e76f51] text-white hover:bg-[#cd5d46]"
              >
                Aceitar todos
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
