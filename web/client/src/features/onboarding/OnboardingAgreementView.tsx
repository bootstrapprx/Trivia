import { useCallback, useEffect, useRef, useState } from "react";
import {
  CURRENT_TERMS_VERSION,
  TRIVIA_PRESENTATION_STEPS,
  USER_AGREEMENT_SECTIONS,
} from "@shared/terms";
import { Mark } from "@/components/Mark";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  LogOut,
  ScrollText,
  Sparkles,
} from "lucide-react";

type OnboardingAgreementViewProps = {
  userName?: string | null;
  dark: boolean;
  onAccept: () => Promise<void>;
  onDecline: () => Promise<void>;
};

export function OnboardingAgreementView({
  userName,
  dark,
  onAccept,
  onDecline,
}: OnboardingAgreementViewProps) {
  const [phase, setPhase] = useState<"presentation" | "agreement">("presentation");
  const [slideIndex, setSlideIndex] = useState(0);
  const [scrolledToEnd, setScrolledToEnd] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const firstName = userName?.trim().split(/\s+/)[0] || "estudante";
  const currentStep = TRIVIA_PRESENTATION_STEPS[slideIndex];
  const isLastSlide = slideIndex === TRIVIA_PRESENTATION_STEPS.length - 1;

  const checkScrollBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const reached = el.scrollTop + el.clientHeight >= el.scrollHeight - 16;
    if (reached) setScrolledToEnd(true);
  }, []);

  useEffect(() => {
    if (phase !== "agreement") return;
    const timer = window.setTimeout(checkScrollBottom, 60);
    return () => window.clearTimeout(timer);
  }, [phase, checkScrollBottom]);

  const handleAccept = async () => {
    if (!scrolledToEnd || !agreed || submitting || declining) return;
    setSubmitting(true);
    setError(null);
    try {
      await onAccept();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível registrar o aceite. Tente novamente."
      );
      setSubmitting(false);
    }
  };

  const handleDecline = async () => {
    if (submitting || declining) return;
    setDeclining(true);
    try {
      await onDecline();
    } finally {
      setDeclining(false);
    }
  };

  return (
    <div
      className={`min-h-screen px-4 py-8 md:py-12 transition-colors ${
        dark
          ? "dark-mode bg-[#111918] text-[#eef2ef]"
          : "bg-[#f5f3ec] text-[#1c2624]"
      }`}
    >
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Mark />
            <div>
              <p className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#dd674f]">
                PRIMEIRO ACESSO · PORTAL TRIVIA
              </p>
              <h1 className="font-['DM_Serif_Display',serif] text-2xl md:text-3xl font-normal">
                Boas-vindas, {firstName}
              </h1>
            </div>
          </div>
          <div
            className={`rounded-full px-3 py-1 text-xs font-semibold border ${
              dark
                ? "border-[#2a3b38] bg-[#182422] text-[#b4c2bc]"
                : "border-[#d8dad2] bg-white text-[#4b5c56]"
            }`}
          >
            {phase === "presentation" ? "Etapa 1 de 2 · Apresentação" : "Etapa 2 de 2 · Acordo"}
          </div>
        </div>

        <div
          className={`rounded-2xl border p-6 md:p-8 shadow-sm ${
            dark
              ? "border-[#263633] bg-[#16211f]"
              : "border-[#d8dad2] bg-[#f9f8f4]"
          }`}
        >
          {phase === "presentation" ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e76f51]/12 px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-[#dd674f] uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  {currentStep.badge}
                </span>
                <div className="flex items-center gap-1.5">
                  {TRIVIA_PRESENTATION_STEPS.map((step, idx) => (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      aria-label={`Ir para apresentação ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === slideIndex
                          ? "w-7 bg-[#e76f51]"
                          : dark
                            ? "w-2 bg-[#334642]"
                            : "w-2 bg-[#cfd4cc]"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h2
                  className={`font-['DM_Serif_Display',serif] text-2xl md:text-3xl font-normal ${
                    dark ? "text-[#f2f5f3]" : "text-[#183432]"
                  }`}
                >
                  {currentStep.title}
                </h2>
                <p
                  className={`text-sm md:text-base leading-relaxed ${
                    dark ? "text-[#b6c3bd]" : "text-[#51605a]"
                  }`}
                >
                  {currentStep.description}
                </p>
              </div>

              <ul className="space-y-2.5 pt-1">
                {currentStep.highlights.map(item => (
                  <li
                    key={item}
                    className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                      dark
                        ? "border-[#253532] bg-[#1b2826] text-[#dce4e0]"
                        : "border-[#e4e6df] bg-white text-[#2b3a36]"
                    }`}
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2a9d8f]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-black/10 dark:border-white/10">
                <Button
                  type="button"
                  variant="outline"
                  disabled={slideIndex === 0}
                  onClick={() => setSlideIndex(i => Math.max(0, i - 1))}
                  className="gap-1.5"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Anterior
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setPhase("agreement")}
                    className="text-xs"
                  >
                    Ir para o Acordo
                  </Button>
                  {isLastSlide ? (
                    <Button
                      type="button"
                      onClick={() => setPhase("agreement")}
                      className="gap-1.5 bg-[#e76f51] text-white hover:bg-[#cd5d46]"
                    >
                      Ler Acordo do Usuário
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={() =>
                        setSlideIndex(i =>
                          Math.min(TRIVIA_PRESENTATION_STEPS.length - 1, i + 1)
                        )
                      }
                      className="gap-1.5 bg-[#183432] text-white hover:bg-[#234744]"
                    >
                      Próximo
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-[#dd674f] uppercase">
                    <FileText className="h-3.5 w-3.5" />
                    ACORDO DO USUÁRIO · VERSÃO {CURRENT_TERMS_VERSION}
                  </span>
                  <h2
                    className={`mt-1 font-['DM_Serif_Display',serif] text-2xl font-normal ${
                      dark ? "text-[#f2f5f3]" : "text-[#183432]"
                    }`}
                  >
                    Termos de Uso e Privacidade
                  </h2>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPhase("presentation")}
                  className="gap-1 text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Rever apresentação
                </Button>
              </div>

              <div
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium ${
                  scrolledToEnd
                    ? "bg-[#2a9d8f]/15 text-[#21867a]"
                    : dark
                      ? "bg-[#24322f] text-[#c5d1cc]"
                      : "bg-[#eceee7] text-[#45544f]"
                }`}
              >
                <ScrollText className="h-4 w-4 shrink-0" />
                <span>
                  {scrolledToEnd
                    ? "Leitura até o final concluída. Marque a confirmação abaixo para prosseguir."
                    : "Role os termos até o final para habilitar o aceite."}
                </span>
              </div>

              <div
                ref={scrollRef}
                onScroll={checkScrollBottom}
                tabIndex={0}
                aria-label="Texto completo do Acordo do Usuário"
                className={`max-h-[320px] overflow-y-auto rounded-xl border p-5 space-y-5 text-sm leading-relaxed ${
                  dark
                    ? "border-[#2a3a37] bg-[#121b19] text-[#d5dfda]"
                    : "border-[#d8dad2] bg-white text-[#2c3835]"
                }`}
              >
                {USER_AGREEMENT_SECTIONS.map(section => (
                  <section key={section.title} className="space-y-2">
                    <h3
                      className={`font-semibold text-sm ${
                        dark ? "text-[#f2f5f3]" : "text-[#183432]"
                      }`}
                    >
                      {section.title}
                    </h3>
                    {section.paragraphs.map((p, idx) => (
                      <p key={idx} className="text-[13px] leading-relaxed opacity-90">
                        {p}
                      </p>
                    ))}
                  </section>
                ))}
                <div className="pt-2 text-center text-xs font-medium opacity-70">
                  — Fim do Acordo do Usuário ({CURRENT_TERMS_VERSION}) —
                </div>
              </div>

              <label
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm transition-opacity ${
                  scrolledToEnd ? "cursor-pointer opacity-100" : "cursor-not-allowed opacity-60"
                } ${
                  dark
                    ? "border-[#283835] bg-[#1b2725]"
                    : "border-[#e1e4dc] bg-white"
                }`}
              >
                <Checkbox
                  checked={agreed}
                  disabled={!scrolledToEnd || submitting || declining}
                  onCheckedChange={value => setAgreed(value === true)}
                  className="mt-0.5"
                />
                <span className="text-[13px] leading-snug">
                  Li os termos até o final e concordo integralmente com o Acordo do Usuário e com o tratamento de dados descrito para uso do Portal Trivia.
                </span>
              </label>

              {error && (
                <p className="text-xs font-medium text-[#c54b34]" role="alert">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleDecline}
                  disabled={submitting || declining}
                  className="gap-1.5"
                >
                  <LogOut className="h-4 w-4" />
                  {declining ? "Saindo..." : "Recusar e sair"}
                </Button>

                <Button
                  type="button"
                  onClick={handleAccept}
                  disabled={!scrolledToEnd || !agreed || submitting || declining}
                  className="gap-1.5 bg-[#e76f51] text-white hover:bg-[#cd5d46]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting ? "Registrando aceite..." : "Aceitar e continuar"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
