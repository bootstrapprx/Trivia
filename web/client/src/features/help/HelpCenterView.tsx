import { useMemo, useState, type FormEvent } from "react";
import {
  HELP_ARTICLES,
  HELP_CATEGORIES,
  SUPPORT_TICKET_CATEGORIES,
  type HelpCategoryId,
  type SupportTicketCategory,
} from "@shared/helpCenter";
import { hasAcceptedCurrentTerms } from "@shared/terms";
import { useAuth } from "@/_core/hooks/useAuth";
import { type View } from "@/app/types";
import { openCookiePreferences } from "@/components/CookieConsent";
import { Mark } from "@/components/Mark";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { openLmsLogin } from "@/lib/lms-auth";
import { trpc } from "@/lib/trpc";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  LifeBuoy,
  MessageSquarePlus,
  Search,
  Send,
} from "lucide-react";
import { toast } from "sonner";

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  open: {
    label: "Aberto",
    className: "bg-[#e76f51]/15 text-[#cd5d46]",
  },
  in_progress: {
    label: "Em atendimento",
    className: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  resolved: {
    label: "Resolvido",
    className: "bg-[#2a9d8f]/15 text-[#21867a]",
  },
};

export function HelpCenterView({
  standalone = false,
  dark = false,
  onNavigate,
  onBackToLanding,
}: {
  standalone?: boolean;
  dark?: boolean;
  onNavigate?: (view: View) => void;
  onBackToLanding?: () => void;
}) {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const canQueryUserTickets = Boolean(user) && hasAcceptedCurrentTerms(user);

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<HelpCategoryId | "all">("all");
  const [openArticleId, setOpenArticleId] = useState<string | null>(
    HELP_ARTICLES[0]?.id ?? null
  );

  const [name, setName] = useState(() => user?.name ?? "");
  const [email, setEmail] = useState(() => user?.email ?? "");
  const [category, setCategory] = useState<SupportTicketCategory>("acesso");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submittedTicketId, setSubmittedTicketId] = useState<number | null>(null);

  const myTicketsQuery = trpc.help.myTickets.useQuery(undefined, {
    enabled: canQueryUserTickets,
  });

  const submitMutation = trpc.help.submitTicket.useMutation({
    onSuccess: async data => {
      setSubmittedTicketId(data.ticket.id);
      setSubject("");
      setMessage("");
      toast.success("Chamado enviado! Nossa equipe responderá por e-mail.");
      if (canQueryUserTickets) {
        await utils.help.myTickets.invalidate();
      }
    },
    onError: error => {
      toast.error(error.message || "Não foi possível enviar o chamado.");
    },
  });

  const filteredArticles = useMemo(() => {
    const q = normalizeText(query.trim());
    return HELP_ARTICLES.filter(article => {
      if (selectedCategory !== "all" && article.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeText(
        `${article.question} ${article.answer} ${article.tags.join(" ")}`
      );
      return haystack.includes(q);
    });
  }, [query, selectedCategory]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const effectiveName = (name || user?.name || "").trim();
    const effectiveEmail = (email || user?.email || "").trim();
    await submitMutation.mutateAsync({
      name: effectiveName,
      email: effectiveEmail,
      category,
      subject: subject.trim(),
      message: message.trim(),
      platform: "web",
    });
  };

  const handleArticleAction = (
    actionView?: "route" | "questions" | "mock" | "review" | "profile" | "cookies"
  ) => {
    if (!actionView) return;
    if (actionView === "cookies") {
      openCookiePreferences();
      return;
    }
    if (onNavigate) {
      onNavigate(actionView);
    } else {
      openLmsLogin();
    }
  };

  const content = (
    <div className="space-y-8">
      {!standalone ? (
        <PageHeader
          kicker="CENTRAL DE AJUDA · SUPORTE TRIVIA"
          title="Como podemos ajudar?"
          description="Pesquise dúvidas sobre as 3 camadas, simulados, conta LMS e privacidade, ou abra um chamado direto com a equipe."
        />
      ) : (
        <div className="space-y-2">
          <span className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#dd674f]">
            CENTRAL DE AJUDA · SUPORTE TRIVIA
          </span>
          <h1
            className={`font-['DM_Serif_Display',serif] text-3xl md:text-4xl font-normal ${
              dark ? "text-[#f2f5f3]" : "text-[#183432]"
            }`}
          >
            Como podemos ajudar?
          </h1>
          <p
            className={`text-sm md:text-base max-w-2xl ${
              dark ? "text-[#b4c2bc]" : "text-[#51605a]"
            }`}
          >
            Pesquise dúvidas sobre acesso LMS, camadas Trivia → 180 → 360, simulados e privacidade, ou envie uma mensagem para nossa equipe.
          </p>
        </div>
      )}

      <div
        className={`rounded-2xl border p-4 md:p-5 space-y-4 ${
          dark
            ? "border-[#263633] bg-[#16211f]"
            : "border-[#d8dad2] bg-[#f9f8f4]"
        }`}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#73827b]" />
          <Input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Buscar por login, camada 180, simulados, cookies, professor..."
            aria-label="Buscar na Central de Ajuda"
            className={`pl-10 ${
              dark
                ? "border-[#2d3e3a] bg-[#111918] text-[#eef2ef]"
                : "border-[#cfd4cc] bg-white text-[#1c2624]"
            }`}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === "all"
                ? "bg-[#183432] text-white"
                : dark
                  ? "bg-[#1f2d2a] text-[#c5d1cc] hover:bg-[#273834]"
                  : "bg-white text-[#41514b] border border-[#d8dad2] hover:bg-[#f0efe9]"
            }`}
          >
            Todas ({HELP_ARTICLES.length})
          </button>
          {HELP_CATEGORIES.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === cat.id
                  ? "bg-[#e76f51] text-white"
                  : dark
                    ? "bg-[#1f2d2a] text-[#c5d1cc] hover:bg-[#273834]"
                    : "bg-white text-[#41514b] border border-[#d8dad2] hover:bg-[#f0efe9]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
        <section className="space-y-3" aria-label="Perguntas frequentes">
          <div className="flex items-center justify-between">
            <h2
              className={`font-['DM_Serif_Display',serif] text-2xl font-normal ${
                dark ? "text-[#f2f5f3]" : "text-[#183432]"
              }`}
            >
              Perguntas frequentes
            </h2>
            <span className="text-xs text-[#6f7e77]">
              {filteredArticles.length} tópico(s)
            </span>
          </div>

          {filteredArticles.length === 0 ? (
            <div
              className={`rounded-2xl border p-6 text-center space-y-2 ${
                dark
                  ? "border-[#263633] bg-[#16211f]"
                  : "border-[#d8dad2] bg-white"
              }`}
            >
              <LifeBuoy className="mx-auto h-6 w-6 text-[#e76f51]" />
              <p className="text-sm font-semibold">
                Nenhum tópico encontrado para "{query}"
              </p>
              <p className="text-xs text-[#6f7e77]">
                Tente outro termo ou envie sua dúvida pelo formulário de suporte ao lado.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredArticles.map(article => {
                const isOpen = openArticleId === article.id;
                const categoryMeta = HELP_CATEGORIES.find(
                  c => c.id === article.category
                );
                return (
                  <article
                    key={article.id}
                    className={`rounded-xl border transition-colors ${
                      dark
                        ? "border-[#263633] bg-[#16211f]"
                        : "border-[#d8dad2] bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenArticleId(isOpen ? null : article.id)
                      }
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                    >
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold tracking-[0.12em] uppercase text-[#dd674f]">
                          {categoryMeta?.label}
                        </span>
                        <h3
                          className={`text-sm font-semibold ${
                            dark ? "text-[#eef2ef]" : "text-[#183432]"
                          }`}
                        >
                          {article.question}
                        </h3>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#6f7e77] transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div
                        className={`border-t px-4 py-3.5 space-y-3 text-[13px] leading-relaxed ${
                          dark
                            ? "border-[#243330] text-[#c5d1cc]"
                            : "border-[#eceee7] text-[#45544f]"
                        }`}
                      >
                        <p>{article.answer}</p>
                        {article.actionLabel && article.actionView && (
                          <div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleArticleAction(article.actionView)
                              }
                              className="text-xs"
                            >
                              {article.actionLabel}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              dark
                ? "border-[#263633] bg-[#16211f]"
                : "border-[#d8dad2] bg-[#f9f8f4]"
            }`}
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.15em] uppercase text-[#dd674f]">
                <MessageSquarePlus className="h-3.5 w-3.5" />
                ABRIR CHAMADO
              </span>
              <h2
                className={`font-['DM_Serif_Display',serif] text-2xl font-normal ${
                  dark ? "text-[#f2f5f3]" : "text-[#183432]"
                }`}
              >
                Fale com o suporte
              </h2>
              <p className="text-xs text-[#6f7e77]">
                Não encontrou o que precisava? Envie os detalhes e responderemos no seu e-mail.
              </p>
            </div>

            {submittedTicketId !== null && (
              <div className="flex items-start gap-2 rounded-xl bg-[#2a9d8f]/15 p-3 text-xs text-[#21867a]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Chamado <strong>#{submittedTicketId}</strong> registrado com sucesso.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="help-name" className="text-xs font-semibold">
                  Nome
                </Label>
                <Input
                  id="help-name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Seu nome completo"
                  required
                  minLength={2}
                  maxLength={140}
                  disabled={submitMutation.isPending}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="help-email" className="text-xs font-semibold">
                  E-mail para resposta
                </Label>
                <Input
                  id="help-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  required
                  maxLength={320}
                  disabled={submitMutation.isPending}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="help-category" className="text-xs font-semibold">
                  Categoria
                </Label>
                <select
                  id="help-category"
                  value={category}
                  onChange={e =>
                    setCategory(e.target.value as SupportTicketCategory)
                  }
                  disabled={submitMutation.isPending}
                  className={`flex h-9 w-full rounded-md border px-3 py-1 text-sm ${
                    dark
                      ? "border-[#2d3e3a] bg-[#111918] text-[#eef2ef]"
                      : "border-[#cfd4cc] bg-white text-[#1c2624]"
                  }`}
                >
                  {SUPPORT_TICKET_CATEGORIES.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="help-subject" className="text-xs font-semibold">
                  Assunto
                </Label>
                <Input
                  id="help-subject"
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="Ex.: Erro ao acessar camada 180"
                  required
                  minLength={4}
                  maxLength={180}
                  disabled={submitMutation.isPending}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="help-message" className="text-xs font-semibold">
                  Mensagem
                </Label>
                <Textarea
                  id="help-message"
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Descreva o que aconteceu e, se possível, a tela ou disciplina..."
                  rows={4}
                  required
                  minLength={10}
                  maxLength={2000}
                  disabled={submitMutation.isPending}
                />
              </div>

              <Button
                type="submit"
                disabled={submitMutation.isPending}
                className="w-full gap-1.5 bg-[#e76f51] text-white hover:bg-[#cd5d46]"
              >
                <Send className="h-4 w-4" />
                {submitMutation.isPending ? "Enviando..." : "Enviar chamado"}
              </Button>
            </form>
          </div>

          {canQueryUserTickets && (
            <div
              className={`rounded-2xl border p-5 space-y-3 ${
                dark
                  ? "border-[#263633] bg-[#16211f]"
                  : "border-[#d8dad2] bg-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#2a9d8f]" />
                <h3 className="text-sm font-semibold">Meus chamados</h3>
              </div>

              {myTicketsQuery.isLoading ? (
                <p className="text-xs text-[#6f7e77]">Carregando chamados...</p>
              ) : !myTicketsQuery.data || myTicketsQuery.data.length === 0 ? (
                <p className="text-xs text-[#6f7e77]">
                  Você ainda não enviou nenhum chamado.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {myTicketsQuery.data.map(ticket => {
                    const badge = STATUS_LABELS[ticket.status] ?? STATUS_LABELS.open;
                    return (
                      <div
                        key={ticket.id}
                        className={`rounded-xl border p-3 space-y-1 ${
                          dark
                            ? "border-[#253532] bg-[#111918]"
                            : "border-[#eceee7] bg-[#f9f8f4]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold truncate">
                            #{ticket.id} · {ticket.subject}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6f7e77] line-clamp-2">
                          {ticket.message}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );

  if (!standalone) {
    return content;
  }

  return (
    <div
      className={`min-h-screen px-4 py-6 md:py-10 ${
        dark
          ? "dark-mode bg-[#111918] text-[#eef2ef]"
          : "bg-[#f5f3ec] text-[#1c2624]"
      }`}
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Mark />
            <span className="font-semibold text-sm">Trivia Concursos</span>
          </div>
          <div className="flex items-center gap-2">
            {onBackToLanding && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onBackToLanding}
                className="gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar à apresentação
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => openLmsLogin()}
              className="bg-[#e76f51] text-white hover:bg-[#cd5d46]"
            >
              Entrar no Portal
            </Button>
          </div>
        </header>
        {content}
      </div>
    </div>
  );
}
