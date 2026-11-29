import { useAuth } from "@/_core/hooks/useAuth";
import { LandingPage } from "@/components/LandingPage";
import { openLmsLogin } from "@/lib/lms-auth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  ExternalLink,
  FileText,
  Flame,
  Flag,
  GraduationCap,
  Home as HomeIcon,
  LayoutGrid,
  LogOut,
  Medal,
  Menu,
  MessageCircle,
  MessageSquare,
  Pin,
  Play,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  Trash2,
  Trophy,
  TrendingUp,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";

type View =
  | "home"
  | "route"
  | "questions"
  | "mock"
  | "review"
  | "tutor"
  | "stats"
  | "evolution"
  | "generator"
  | "notebook"
  | "materials"
  | "calendar"
  | "notifications"
  | "community"
  | "plan"
  | "share"
  | "professor"
  | "admin";
type LearningLayer = "180" | "trivia" | "360";
const layerMeta: Record<
  LearningLayer,
  {
    label: string;
    eyebrow: string;
    title: string;
    description: string;
    accent: string;
  }
> = {
  "180": {
    label: "180",
    eyebrow: "CAMADA 180 · PRÁTICA",
    title: "Aprofunde a prática.",
    description:
      "Questões, revisão e ritmo de prova para transformar base em desempenho.",
    accent: "pratica",
  },
  trivia: {
    label: "Trivia",
    eyebrow: "CAMADA TRIVIA · BASE",
    title: "Comece pelo essencial.",
    description:
      "Conteúdo estruturado, aulas e hábito de estudo para abrir sua rota de aprovação.",
    accent: "fundacao",
  },
  "360": {
    label: "360",
    eyebrow: "CAMADA 360 · APROVAÇÃO",
    title: "Avance com visão completa.",
    description:
      "Sua preparação integrada: rota, simulados, desempenho, revisão e consistência em um só lugar.",
    accent: "aprovacao",
  },
};
const nav = [
  { id: "home" as View, label: "Hoje", icon: LayoutGrid },
  { id: "route" as View, label: "Minha rota", icon: BookOpen },
  { id: "questions" as View, label: "Questões", icon: CircleHelp },
  { id: "stats" as View, label: "Estatísticas", icon: BarChart3 },
  { id: "evolution" as View, label: "Evolução", icon: TrendingUp },
  { id: "mock" as View, label: "Simulados", icon: Timer },
  { id: "generator" as View, label: "Montar simulado", icon: Sparkles },
  { id: "review" as View, label: "Revisar", icon: Target },
  { id: "notebook" as View, label: "Caderno de erros", icon: BookOpen },
  { id: "materials" as View, label: "Meus resumos", icon: FileText },
  { id: "calendar" as View, label: "Calendário", icon: Target },
  { id: "notifications" as View, label: "Notificações", icon: Bell },
  { id: "community" as View, label: "Comunidade", icon: MessageCircle },
  { id: "plan" as View, label: "Plano IA", icon: Sparkles },
  { id: "share" as View, label: "Conquistas", icon: Trophy },
];
const demoQuestions = [
  {
    id: 1,
    board: "CEBRASPE",
    subject: "Direito Constitucional",
    topic: "Direitos fundamentais",
    difficulty: "Intermediária",
    prompt:
      "De acordo com a Constituição Federal, qual princípio rege a Administração Pública direta e indireta?",
    options: [
      "Legalidade",
      "Supremacia do interesse privado",
      "Informalidade",
      "Exclusividade",
    ],
    answer: 0,
    explanation:
      "O caput do art. 37 apresenta os princípios LIMPE: legalidade, impessoalidade, moralidade, publicidade e eficiência.",
  },
  {
    id: 2,
    board: "FGV",
    subject: "Português",
    topic: "Regência verbal",
    difficulty: "Básica",
    prompt: "Assinale a alternativa em que a regência verbal está correta.",
    options: [
      "O aluno assistiu o vídeo.",
      "O aluno assistiu ao vídeo.",
      "O aluno assistiu no vídeo.",
      "O aluno assistiu pelo vídeo.",
    ],
    answer: 1,
    explanation:
      "O verbo assistir, no sentido de ver, exige a preposição a: assistir ao vídeo.",
  },
];

const STORAGE_KEYS = {
  layer: "trivia-layer",
  theme: "trivia-theme",
  notebook: "trivia-notebook",
  shareGallery: "trivia-share-gallery",
} as const;

type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

function getStorage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

function readStoredString(key: StorageKey): string | null {
  return getStorage()?.getItem(key) ?? null;
}

function readStoredJson<T>(key: StorageKey, fallback: T): T {
  const value = readStoredString(key);
  if (value === null) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function writeStored(key: StorageKey, value: string): void {
  getStorage()?.setItem(key, value);
}

function clearStored(key: StorageKey): void {
  getStorage()?.removeItem(key);
}

function Mark() {
  return (
    <div className="editorial-mark">
      <img
        src="/trivia-logo.png"
        alt="Trivia"
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
    </div>
  );
}
function LayerSwitcher({
  value,
  onChange,
  unlocked = ["trivia", "180", "360"],
  readiness = { "180": 0, trivia: 0, "360": 0 },
}: {
  value: LearningLayer;
  onChange: (value: LearningLayer) => void;
  unlocked?: LearningLayer[];
  readiness?: Record<LearningLayer, number>;
}) {
  return (
    <section className="layer-switcher">
      <div className="layer-switcher-head">
        <span className="new-kicker">SUA JORNADA TRIVIA</span>
        <small>3 camadas · uma mesma evolução</small>
      </div>
      <div className="layer-tabs">
        {(["trivia", "180", "360"] as LearningLayer[]).map((key, index) => (
          <button
            key={key}
            className={`${value === key ? "active" : ""} layer-${layerMeta[key].accent}`}
            disabled={!unlocked.includes(key)}
            onClick={() => {
              onChange(key);
              writeStored(STORAGE_KEYS.layer, key);
            }}
          >
            <span className="layer-number">0{index + 1}</span>
            <span>
              <b>{layerMeta[key].label}</b>
              <small>
                {unlocked.includes(key)
                  ? key === "trivia"
                    ? "Base"
                    : key === "180"
                      ? "Prática"
                      : "Aprovação"
                  : "Bloqueada · conclua a anterior"}
              </small>
            </span>
          </button>
        ))}
      </div>
      <div className="layer-readiness">
        {(["trivia", "180", "360"] as LearningLayer[]).map(key => (
          <span key={key}>
            <b>{layerMeta[key].label}</b>
            <i>
              <em style={{ width: `${readiness[key] || 0}%` }} />
            </i>
            <small>{readiness[key] || 0}%</small>
          </span>
        ))}
      </div>
    </section>
  );
}

function exportStudyPdf(title: string, body: string) {
  const popup = window.open("", "_blank", "width=800,height=700");
  if (!popup) return;
  const doc = popup.document;
  doc.title = title;
  const style = doc.createElement("style");
  style.textContent =
    "body{font-family:Georgia,serif;padding:40px;color:#243f3a}h1{font-size:28px}p{font:14px Arial;line-height:1.6;white-space:pre-wrap}";
  doc.head.replaceChildren(style);
  const h1 = doc.createElement("h1");
  h1.textContent = title;
  const content = doc.createElement("p");
  content.textContent = body;
  const footer = doc.createElement("p");
  footer.textContent = "Exportado da Trivia para estudo offline.";
  doc.body.replaceChildren(h1, content, footer);
  popup.focus();
  popup.print();
}
function NotificationCenter({ onChange }: { onChange?: (view: View) => void }) {
  const { user } = useAuth();
  const query = trpc.notifications.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => query.refetch(),
  });
  const [open, setOpen] = useState(false);
  const unread = (query.data || []).filter(item => !item.readAt).length;
  const label = (type: string) =>
    type === "comment"
      ? "Comentário"
      : type === "reaction"
        ? "Reação"
        : type === "layer_progress"
          ? "Próximo desbloqueio"
          : "Moderação";

  return (
    <div className="header-notification-wrap">
      <button
        type="button"
        className="bell"
        aria-label="Notificações"
        onClick={() => {
          setOpen(prev => !prev);
          if (!open && unread) markRead.mutate();
        }}
      >
        <Bell size={17} />
        {unread > 0 && <i />}
      </button>
      {open && (
        <div className="notification-popover">
          <div className="notification-popover-head">
            <b>{unread ? `${unread} novidades` : "Notificações"}</b>
            <button
              type="button"
              className="popover-close"
              onClick={() => setOpen(false)}
              aria-label="Fechar"
            >
              <X size={13} />
            </button>
          </div>
          {(query.data || []).slice(0, 5).map(item => (
            <p key={item.id}>
              <strong>{label(item.type)}</strong> · {item.message}
            </p>
          ))}
          {!query.data?.length && <p>Você está em dia.</p>}
          {onChange && (
            <button
              type="button"
              className="notification-history-link"
              onClick={() => {
                setOpen(false);
                onChange("notifications");
              }}
            >
              Ver histórico e preferências <ArrowUpRight size={13} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function FocusTimer() {
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(
      () => setSeconds(value => (value > 0 ? value - 1 : 25 * 60)),
      1000
    );
    return () => window.clearInterval(id);
  }, [running]);
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return (
    <div className="pomodoro-card">
      <div>
        <span className="new-kicker">POMODORO · FOCO</span>
        <strong>
          {mins}:{secs}
        </strong>
        <small>Uma sessão sem distrações.</small>
      </div>
      <button onClick={() => setRunning(!running)}>
        {running ? "Pausar" : "Começar"}
      </button>
      <button
        className="pomodoro-reset"
        onClick={() => {
          setRunning(false);
          setSeconds(25 * 60);
        }}
      >
        ↺
      </button>
    </div>
  );
}

function Shell({
  active,
  onChange,
  layer,
  dark,
  onToggleTheme,
  onOpenLanding,
  children,
}: {
  active: View;
  onChange: (v: View) => void;
  layer: LearningLayer;
  onLayerChange: (value: LearningLayer) => void;
  dark: boolean;
  onToggleTheme: () => void;
  onOpenLanding: () => void;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const gamification = trpc.gamification.me.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const questionsSearch = trpc.content.questions.useQuery(undefined, {
    enabled: searchOpen,
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(prev => !prev);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isProfessorOrAdmin =
    user?.role === "professor" || user?.role === "admin";
  const navGroups: Array<{
    title: string;
    items: Array<{ id: View; label: string; icon: typeof LayoutGrid }>;
  }> = [
    {
      title: "ESTUDO",
      items: [
        { id: "home", label: "Hoje", icon: LayoutGrid },
        { id: "route", label: "Minha rota", icon: BookOpen },
        { id: "questions", label: "Questões", icon: CircleHelp },
        { id: "mock", label: "Simulados", icon: Timer },
        { id: "generator", label: "Montar simulado", icon: Sparkles },
      ],
    },
    {
      title: "REVISÃO & IA",
      items: [
        { id: "review", label: "Revisar", icon: Target },
        { id: "notebook", label: "Caderno de erros", icon: BookOpen },
        { id: "tutor", label: "Tutor de estudos", icon: MessageCircle },
        { id: "plan", label: "Plano IA", icon: Sparkles },
      ],
    },
    {
      title: "EVOLUÇÃO & ROTINA",
      items: [
        { id: "stats", label: "Estatísticas", icon: BarChart3 },
        { id: "evolution", label: "Evolução", icon: TrendingUp },
        { id: "materials", label: "Meus resumos", icon: FileText },
        { id: "calendar", label: "Calendário", icon: Clock3 },
        { id: "community", label: "Comunidade", icon: Users },
        { id: "share", label: "Conquistas", icon: Trophy },
        { id: "notifications", label: "Notificações", icon: Bell },
      ],
    },
    ...(isProfessorOrAdmin
      ? [
          {
            title: "DOCÊNCIA & GESTÃO",
            items: [
              {
                id: "professor" as View,
                label: "Painel do Professor",
                icon: GraduationCap,
              },
              ...(user?.role === "admin"
                ? [
                    {
                      id: "admin" as View,
                      label: "Administração",
                      icon: ShieldCheck,
                    },
                  ]
                : []),
            ],
          },
        ]
      : []),
  ];

  const flatItems = navGroups.flatMap(g => g.items);
  const activeLabel = flatItems.find(n => n.id === active)?.label || "Estação";
  const displayName =
    user?.name?.trim() || user?.email?.split("@")[0] || "Visitante";
  const firstName = displayName.split(/\s+/)[0];
  const initial = (displayName[0] || "T").toUpperCase();
  const roleBadgeLabel = !user
    ? "Modo Prévia · Visitante"
    : user.role === "admin"
      ? "Professor · Admin"
      : user.role === "professor"
        ? "Professor · Trivia"
        : "Aluno · Trivia";
  const streakDays = gamification.data?.profile?.streakDays ?? 0;

  const normalizedTerm = searchTerm.trim().toLowerCase();
  const matchedViews = flatItems.filter(
    item => !normalizedTerm || item.label.toLowerCase().includes(normalizedTerm)
  );
  const matchedQuestions = normalizedTerm
    ? (questionsSearch.data || [])
        .filter(
          q =>
            q.topic.toLowerCase().includes(normalizedTerm) ||
            q.prompt.toLowerCase().includes(normalizedTerm) ||
            q.board.toLowerCase().includes(normalizedTerm)
        )
        .slice(0, 5)
    : [];

  const handleLogout = async () => {
    await logout();
    onOpenLanding();
  };

  return (
    <div className={`new-shell ${dark ? "dark-mode" : ""}`}>
      <aside className={`new-rail ${open ? "open" : ""}`}>
        <div className="rail-top-fixed">
          <button
            type="button"
            className="rail-brand-btn"
            onClick={onOpenLanding}
            title="Ver página de apresentação"
          >
            <Mark />
            <span className="rail-brand-copy">
              <strong>Trivia</strong>
              <small>uma via para cada conquista</small>
            </span>
          </button>

          <div className="rail-layer">
            <span>CAMADA ATIVA</span>
            <b>{layerMeta[layer].label}</b>
            <small>
              {layer === "trivia"
                ? "Base"
                : layer === "180"
                  ? "Prática"
                  : "Aprovação"}
            </small>
          </div>

          <div className="rail-user">
            <span>{initial}</span>
            <div>
              <b>{firstName}</b>
              <small>{roleBadgeLabel}</small>
            </div>
          </div>
        </div>

        <nav className="rail-nav-scroll" aria-label="Menu da estação de estudo">
          {navGroups.map(group => (
            <div className="rail-group" key={group.title}>
              <div className="rail-section">{group.title}</div>
              {group.items.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={active === item.id ? "active" : ""}
                    onClick={() => {
                      onChange(item.id);
                      setOpen(false);
                    }}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                    {item.id === "review" && <i />}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="rail-bottom">
          <div className="rail-streak">
            <Flame size={15} />
            <div>
              <b>{streakDays ? `${streakDays} dias` : "Dia 01"}</b>
              <small>
                {streakDays ? "de consistência" : "comece sua sequência"}
              </small>
            </div>
          </div>

          <div className="rail-footer-actions">
            <button
              type="button"
              className="rail-util-btn"
              onClick={onOpenLanding}
              title="Abrir página inicial"
            >
              <HomeIcon size={14} />
              <span>Apresentação</span>
            </button>
            {user ? (
              <button
                type="button"
                className="rail-util-btn danger"
                onClick={handleLogout}
                title="Encerrar sessão"
              >
                <LogOut size={14} />
                <span>Sair</span>
              </button>
            ) : (
              <button
                type="button"
                className="rail-util-btn accent"
                onClick={() => openLmsLogin()}
              >
                <ArrowUpRight size={14} />
                <span>Entrar</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          className="rail-overlay"
          onClick={() => setOpen(false)}
          aria-label="Fechar menu"
        />
      )}

      <main className="new-main">
        <header className="new-header">
          <div className="header-left">
            <button
              type="button"
              className="mobile-trigger"
              onClick={() => setOpen(true)}
              aria-label="Abrir menu"
            >
              <Menu size={20} />
            </button>
            <div className="new-breadcrumb">
              <span>TRIVIA</span>
              <ChevronRight size={13} />
              <b>{activeLabel}</b>
            </div>
          </div>

          <div className="header-tools">
            {isProfessorOrAdmin && (
              <button
                type="button"
                className="period-chip"
                onClick={() =>
                  onChange(active === "professor" ? "home" : "professor")
                }
              >
                {active === "professor"
                  ? "Minha página pessoal"
                  : "Painel do Professor"}
              </button>
            )}
            {!user && (
              <button
                type="button"
                className="period-chip accent-chip"
                onClick={() => openLmsLogin()}
              >
                Entrar na conta
              </button>
            )}
            <button
              type="button"
              className="header-search"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={15} />
              <span>Buscar no acervo</span>
              <kbd>⌘ K</kbd>
            </button>
            <NotificationCenter onChange={onChange} />
            <button
              type="button"
              className="theme-toggle"
              onClick={onToggleTheme}
              aria-label="Alternar modo escuro"
              title="Alternar tema"
            >
              {dark ? "☼" : "◐"}
            </button>
            <span className="header-avatar" title={displayName}>
              {initial}
            </span>
          </div>
        </header>

        <div className="new-content-area">{children}</div>
      </main>

      {searchOpen && (
        <div
          className="quick-search-backdrop"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="quick-search-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="quick-search-input-row">
              <Search size={17} />
              <input
                autoFocus
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Ir para seção ou buscar tópico/banca no acervo..."
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Fechar busca"
              >
                <X size={16} />
              </button>
            </div>
            <div className="quick-search-results">
              <span className="quick-search-label">NAVEGAÇÃO RÁPIDA</span>
              {matchedViews.slice(0, 7).map(v => {
                const Icon = v.icon;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      onChange(v.id);
                      setSearchOpen(false);
                      setSearchTerm("");
                    }}
                  >
                    <Icon size={15} />
                    <span>{v.label}</span>
                    <ArrowUpRight size={13} />
                  </button>
                );
              })}
              {matchedQuestions.length > 0 && (
                <>
                  <span className="quick-search-label">
                    QUESTÕES ENCONTRADAS
                  </span>
                  {matchedQuestions.map(q => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        onChange("questions");
                        setSearchOpen(false);
                        setSearchTerm("");
                      }}
                    >
                      <CircleHelp size={15} />
                      <span>
                        <b>{q.topic}</b> · {q.board}
                      </span>
                      <ArrowUpRight size={13} />
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Header({
  kicker,
  title,
  description,
  action,
}: {
  kicker: string;
  title: React.ReactNode;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="new-page-head">
      <div>
        <div className="new-kicker">{kicker}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
function DashboardView({
  onChange,
  layer,
  onLayerChange,
  unlocked,
  readiness,
}: {
  onChange: (v: View) => void;
  layer: LearningLayer;
  onLayerChange: (value: LearningLayer) => void;
  unlocked: LearningLayer[];
  readiness: Record<LearningLayer, number>;
}) {
  const { user } = useAuth();
  const [today] = useState(() => new Date());
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  const startDate = useMemo(() => {
    const date = new Date(today);
    const mondayOffset = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - mondayOffset);
    return iso(date);
  }, [today]);
  const endDate = useMemo(() => {
    const date = new Date(`${startDate}T00:00:00`);
    date.setDate(date.getDate() + 6);
    return iso(date);
  }, [startDate]);
  const weekly = trpc.goals.weekly.useQuery(
    { startDate, endDate, layer },
    { enabled: Boolean(user) }
  );
  const attempts = trpc.attempts.list.useQuery(
    { layer },
    { enabled: Boolean(user) }
  );
  const gamification = trpc.gamification.me.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const planned = weekly.data?.plannedMinutes ?? 0;
  const completed = weekly.data?.completedMinutes ?? 0;
  const weeklyPercent = planned
    ? Math.min(100, Math.round((completed / planned) * 100))
    : 0;
  const attemptRows = attempts.data || [];
  const totalQuestions = attemptRows.reduce((sum, item) => sum + item.total, 0);
  const totalCorrect = attemptRows.reduce((sum, item) => sum + item.correct, 0);
  const studyMinutes = attemptRows.reduce((sum, item) => sum + item.minutes, 0);
  const successRate = totalQuestions
    ? (totalCorrect / totalQuestions) * 100
    : 0;
  const weekStart = new Date(`${startDate}T00:00:00`).getTime();
  const weeklyQuestions = attemptRows
    .filter(item => new Date(item.createdAt).getTime() >= weekStart)
    .reduce((sum, item) => sum + item.total, 0);
  const streak = gamification.data?.profile?.streakDays ?? 0;
  const xp = gamification.data?.profile?.xp ?? 0;
  const level = gamification.data?.profile?.level ?? 1;
  const first =
    user?.name?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "estudante";
  const currentLayer = layerMeta[layer];
  return (
    <div className="new-page">
      <Header
        kicker={currentLayer.eyebrow}
        title={
          <>
            Bom dia, {first}. <em>{currentLayer.title}</em>
          </>
        }
        description={currentLayer.description}
        action={
          <Button
            className="new-primary"
            onClick={() =>
              onChange(
                layer === "trivia"
                  ? "route"
                  : layer === "180"
                    ? "questions"
                    : "tutor"
              )
            }
          >
            <MessageCircle size={16} />{" "}
            {layer === "trivia"
              ? "Começar base"
              : layer === "180"
                ? "Praticar agora"
                : "Perguntar ao tutor"}
          </Button>
        }
      />
      <LayerSwitcher
        value={layer}
        onChange={onLayerChange}
        unlocked={unlocked}
        readiness={readiness}
      />
      <div className="today-layout">
        <section className="route-card">
          <div className="route-top">
            <div>
              <span className="route-label">
                <span /> ROTA PRINCIPAL · TCU
              </span>
              <h2>Direito Constitucional</h2>
              <p>
                Organização do Estado <b>·</b> módulo 03 de 12
              </p>
            </div>
            <div className="route-percent">
              68<small>%</small>
            </div>
          </div>
          <div className="route-line">
            <Progress value={68} />
            <span>rota em andamento</span>
          </div>
          <div className="route-next">
            <div className="route-next-icon">
              <Play size={14} fill="currentColor" />
            </div>
            <div>
              <small>PRÓXIMA SESSÃO</small>
              <b>Aula 03 · Organização do Estado</b>
            </div>
            <button onClick={() => onChange("route")}>
              <ArrowUpRight size={18} />
            </button>
          </div>
          <div className="route-orbit orbit-a" />
          <div className="route-orbit orbit-b" />
        </section>
        <aside className="focus-card">
          <div className="focus-head">
            <span>FOCO DE HOJE</span>
            <Target size={17} />
          </div>
          <div className="focus-number">
            25<small>min</small>
          </div>
          <p>
            de estudo para manter
            <br />a sua sequência viva.
          </p>
          <Progress value={52} />
          <div className="focus-foot">
            <span>13 min feitos</span>
            <b>12 min faltam</b>
          </div>
          <button className="focus-button" onClick={() => onChange("route")}>
            Começar agora <ArrowUpRight size={15} />
          </button>
        </aside>
      </div>
      <section className="weekly-goal-card">
        <div>
          <span className="new-kicker">
            META SEMANAL · {startDate.slice(5).replace("-", "/")} —{" "}
            {endDate.slice(5).replace("-", "/")}
          </span>
          <h2>{weeklyPercent}% do caminho percorrido.</h2>
          <p>
            {planned
              ? `${completed} de ${planned} minutos planejados já foram concluídos.`
              : "Crie metas no calendário para acompanhar seu avanço real."}
          </p>
        </div>
        <div className="weekly-goal-value">
          <b>{weeklyPercent}%</b>
          <small>
            {weekly.data?.completedGoals ?? 0}/{weekly.data?.goalCount ?? 0}{" "}
            metas
          </small>
        </div>
        <div className="weekly-goal-bar">
          <Progress value={weeklyPercent} />
          <span>
            {planned
              ? `${Math.max(0, planned - completed)} min restantes`
              : "Nenhuma meta cadastrada"}
          </span>
        </div>
        <button className="paper-button" onClick={() => onChange("calendar")}>
          Ajustar semana <ArrowUpRight size={14} />
        </button>
      </section>
      <div className="signal-row">
        <div>
          <span className="signal-index">01</span>
          <span>
            <b>Consistência</b>
            <small>
              {streak ? `${streak} dias seguidos` : "comece sua sequência"}
            </small>
          </span>
          <strong>{streak ? `${streak}d` : "—"}</strong>
        </div>
        <div>
          <span className="signal-index">02</span>
          <span>
            <b>Aproveitamento</b>
            <small>
              {totalQuestions
                ? "nas tentativas salvas"
                : "aguardando seu primeiro simulado"}
            </small>
          </span>
          <strong>{totalQuestions ? `${successRate.toFixed(1)}%` : "—"}</strong>
        </div>
        <div>
          <span className="signal-index">03</span>
          <span>
            <b>Questões</b>
            <small>nesta semana</small>
          </span>
          <strong>+{weeklyQuestions}</strong>
        </div>
        <div className="signal-note">
          <Sparkles size={15} />
          <span>
            Seu melhor horário é<br />
            <b>antes das 11h.</b>
          </span>
        </div>
      </div>
      <div className="gamification-strip">
        <div className="level-badge">
          <Trophy size={18} />
          <span>
            <small>NÍVEL {String(level).padStart(2, "0")}</small>
            <b>Rumo à aprovação</b>
          </span>
        </div>
        <div className="xp-progress">
          <div>
            <span>{xp.toLocaleString("pt-BR")} XP</span>
            <b>de {(level * 500).toLocaleString("pt-BR")} XP</b>
          </div>
          <Progress value={Math.min(100, (xp % 500) / 5)} />
        </div>
        <div className="achievement">
          <span>✦</span>
          <div>
            <small>CONQUISTA RECENTE</small>
            <b>
              {streak
                ? `${streak} dias de consistência`
                : "Sua primeira conquista começa hoje"}
            </b>
          </div>
        </div>
        <button onClick={() => onChange("review")}>
          <ArrowUpRight size={16} />
        </button>
      </div>
      <FocusTimer />
      <div className="home-columns">
        <section className="paper-section">
          <div className="section-head">
            <div>
              <span className="new-kicker">A AGENDA DE HOJE</span>
              <h3>Uma sessão de cada vez.</h3>
            </div>
            <button className="under-link" onClick={() => onChange("calendar")}>
              Ver plano completo <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="agenda-list">
            <Agenda
              time="08:30"
              title="Direito Constitucional"
              detail="Organização do Estado · Aula 03"
              duration="25 min"
              icon={<BookOpen size={16} />}
              active
              onClick={() => onChange("route")}
            />
            <Agenda
              time="10:15"
              title="Questões de Português"
              detail="Regência e concordância"
              duration="15 questões"
              icon={<CircleHelp size={16} />}
              done
              onClick={() => onChange("questions")}
            />
            <Agenda
              time="19:00"
              title="Simulado semanal"
              detail="Conhecimentos gerais"
              duration="40 min"
              icon={<Timer size={16} />}
              onClick={() => onChange("mock")}
            />
          </div>
        </section>
        <section className="paper-section evolution">
          <div className="section-head">
            <div>
              <span className="new-kicker">TRAJETÓRIA</span>
              <h3>Sua evolução</h3>
            </div>
            <button className="period-chip">
              30 dias <ChevronRight size={13} />
            </button>
          </div>
          <div className="evo-value">
            <b>{totalQuestions ? `${successRate.toFixed(1)}%` : "—"}</b>
            <span>
              <ArrowUpRight size={13} />{" "}
              {totalQuestions
                ? `${studyMinutes} min estudados`
                : "sem tentativas"}
            </span>
            <small>média de acertos</small>
          </div>
          <div className="bars">
            {[32, 40, 38, 49, 45, 62, 55, 73, 68, 81, 76, 88].map(
              (height, i) => (
                <i
                  key={i}
                  style={{ height: `${height}%` }}
                  className={i === 11 ? "today" : ""}
                />
              )
            )}
          </div>
          <div className="bar-labels">
            <span>05 ago</span>
            <span>Hoje</span>
          </div>
        </section>
      </div>
      <div className="quote-strip">
        <span className="quote-mark">“</span>
        <p>
          Não estude para terminar a matéria.
          <br />
          <b>Estude para dominar a prova.</b>
        </p>
        <span className="quote-author">— seu plano de estudos</span>
      </div>
    </div>
  );
}
function Agenda({
  time,
  title,
  detail,
  duration,
  icon,
  active,
  done,
  onClick,
}: {
  time: string;
  title: string;
  detail: string;
  duration: string;
  icon: React.ReactNode;
  active?: boolean;
  done?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`agenda-row ${active ? "active" : ""}`}
      onClick={onClick}
    >
      <time>{time}</time>
      <span className={`agenda-icon ${done ? "done" : ""}`}>
        {done ? <Check size={15} /> : icon}
      </span>
      <span className="agenda-copy">
        <b>{title}</b>
        <small>{detail}</small>
      </span>
      <span className="agenda-duration">{duration}</span>
      <ChevronRight size={15} />
    </button>
  );
}
function RouteView({
  onChange,
  layer,
}: {
  onChange: (v: View) => void;
  layer: LearningLayer;
}) {
  const track = trpc.content.primaryTrack.useQuery({ layer });
  const modules = track.data?.modules || [];
  const totalMinutes = modules.reduce(
    (sum, item) => sum + item.durationMinutes,
    0
  );
  const completedModules = Math.min(2, modules.length);
  const routePercent = modules.length
    ? Math.round((completedModules / modules.length) * 100)
    : 0;
  return (
    <div className="new-page">
      <Header
        kicker="MINHA ROTA · TCU"
        title="O caminho até a prova."
        description={
          track.data?.track?.description ||
          "Uma sequência pensada para transformar conteúdo em segurança."
        }
        action={
          <Button className="new-primary" onClick={() => onChange("questions")}>
            <CircleHelp size={16} /> Praticar questões
          </Button>
        }
      />
      <div className="route-intro">
        <div className="route-intro-main">
          <span className="route-label">
            <span /> TRILHA PRINCIPAL
          </span>
          <h2>
            {track.data?.track?.title || "Carregando trilha curricular..."}
          </h2>
          <p>
            {modules.length} módulos <b>·</b> {Math.floor(totalMinutes / 60)}h{" "}
            {totalMinutes % 60}min de conteúdo
          </p>
          <Progress value={routePercent} />
        </div>
        <div className="route-intro-score">
          <b>{routePercent}%</b>
          <small>da rota concluída</small>
        </div>
      </div>
      <div className="module-rail">
        {modules.map((m: any, i: number) => (
          <button
            key={m.id}
            className={`module-card ${i < completedModules ? "done" : i === completedModules ? "current" : ""}`}
            onClick={() => i === completedModules && onChange("tutor")}
          >
            <span className="module-step">
              {i < completedModules ? (
                <Check size={15} />
              ) : (
                String(i + 1).padStart(2, "0")
              )}
            </span>
            <span>
              <small>
                {i < completedModules
                  ? "CONCLUÍDO"
                  : i === completedModules
                    ? "AGORA"
                    : "A SEGUIR"}{" "}
                · {m.type}
              </small>
              <b>{m.title}</b>
              <em>
                <Clock3 size={12} /> {m.durationMinutes} min
              </em>
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
      {!modules.length && (
        <div className="materials-empty">
          <BookOpen size={22} />
          <b>Catálogo em preparação.</b>
          <p>
            Os módulos curriculares aparecerão aqui assim que a trilha estiver
            disponível.
          </p>
        </div>
      )}
    </div>
  );
}
function QuestionsView({ onChange }: { onChange: (v: View) => void }) {
  const { user } = useAuth();
  const isProfessor = user?.role === "professor" || user?.role === "admin";
  const query = trpc.content.questions.useQuery({});
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const review = trpc.review.add.useMutation();
  const list = (query.data || []).map(q => ({
    ...q,
    board: q.board,
    subject:
      subjectsQuery.data?.find(subject => subject.id === q.subjectId)?.name ||
      "Disciplina",
    options: JSON.parse(q.options) as string[],
    answer: q.answerIndex,
  }));
  const [selected, setSelected] = useState(0);
  const [answered, setAnswered] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const addComment = trpc.comments.add.useMutation({
    onSuccess: () => {
      commentsQuery.refetch();
      setComment("");
    },
  });
  const pinComment = trpc.professor.pinComment.useMutation({
    onSuccess: () => commentsQuery.refetch(),
  });
  const [board, setBoard] = useState("Todas");
  const [subject, setSubject] = useState("Todas");
  const [difficulty, setDifficulty] = useState("Todas");
  const filteredList = list.filter(
    (item: any) =>
      (board === "Todas" || item.board === board) &&
      (subject === "Todas" || item.subject === subject) &&
      (difficulty === "Todas" || item.difficulty === difficulty)
  );
  const commentsQuery = trpc.comments.list.useQuery(
    { questionId: Number(filteredList[selected]?.id || 0) },
    { enabled: Boolean(filteredList[selected]?.id) }
  );
  const q: any = filteredList[selected] || filteredList[0];
  const submitComment = () => {
    if (q?.id && comment.trim())
      addComment.mutate({ questionId: q.id, body: comment.trim() });
  };
  return (
    <div className="new-page">
      <Header
        kicker="BANCO DE QUESTÕES"
        title="Treine com intenção."
        description="Questões reais por banca, disciplina e dificuldade, com explicação para cada alternativa."
        action={
          <Button className="new-primary" onClick={() => onChange("mock")}>
            <Timer size={16} /> Simulado rápido
          </Button>
        }
      />
      <div className="advanced-filters">
        <span>FILTRAR POR</span>
        <select
          value={board}
          onChange={e => {
            setBoard(e.target.value);
            setSelected(0);
          }}
        >
          <option>Todas</option>
          <option>CEBRASPE</option>
          <option>FGV</option>
          <option>FCC</option>
          <option>VUNESP</option>
        </select>
        <select
          value={subject}
          onChange={e => {
            setSubject(e.target.value);
            setSelected(0);
          }}
        >
          <option>Todas</option>
          {(subjectsQuery.data || []).map(item => (
            <option key={item.id}>{item.name}</option>
          ))}
        </select>
        <select
          value={difficulty}
          onChange={e => {
            setDifficulty(e.target.value);
            setSelected(0);
          }}
        >
          <option>Todas</option>
          <option>Básica</option>
          <option>Intermediária</option>
          <option>Avançada</option>
        </select>
      </div>
      <div className="questions-layout">
        {filteredList.length ? (
          <>
            <aside className="question-index">
              <div className="index-top">
                <b>{filteredList.length}</b>
                <span>questões neste filtro</span>
              </div>
              {filteredList.map((item: any, i: number) => (
                <button
                  key={item.id}
                  className={i === selected ? "selected" : ""}
                  onClick={() => {
                    setSelected(i);
                    setAnswered(null);
                  }}
                >
                  <small>
                    0{i + 1} · {item.subject}
                  </small>
                  <b>{item.topic}</b>
                </button>
              ))}
            </aside>
            <section className="question-paper">
              <div className="paper-meta">
                <span>{q?.subject}</span>
                <small>
                  QUESTÃO {String(q?.id).padStart(3, "0")} · {q?.board} ·{" "}
                  {q?.difficulty}
                </small>
              </div>
              <h2>{q?.prompt}</h2>
              <div className="answers">
                {q?.options.map((option: string, i: number) => (
                  <button
                    key={option}
                    className={`${answered !== null && i === q.answer ? "correct" : ""} ${answered === i && i !== q.answer ? "wrong" : ""}`}
                    onClick={() => setAnswered(i)}
                  >
                    <i>{String.fromCharCode(65 + i)}</i>
                    <span>{option}</span>
                    {answered !== null && i === q.answer && <Check size={17} />}
                  </button>
                ))}
              </div>
              {answered !== null && (
                <div
                  className={`answer-note ${answered === q.answer ? "right" : "wrong-note"}`}
                >
                  <b>
                    {answered === q.answer ? "Você acertou." : "Vale revisar."}
                  </b>
                  <p>{q.explanation}</p>
                  <button
                    onClick={() => {
                      review.mutate({ questionId: q.id });
                      onChange("review");
                    }}
                  >
                    Salvar na revisão <Plus size={14} />
                  </button>
                </div>
              )}
              <div className="paper-footer">
                <span>
                  <Clock3 size={14} /> tempo médio 1min 20s
                </span>
                <span>
                  <Trophy size={14} /> vale 10 pontos
                </span>
              </div>
              <div className="question-comments">
                <div className="section-head">
                  <div>
                    <span className="new-kicker">COMUNIDADE & PROFESSORES</span>
                    <h3>Dicas, resoluções e mnemônicos</h3>
                  </div>
                  <span>{commentsQuery.data?.length || 0} contribuições</span>
                </div>
                {commentsQuery.data?.length ? (
                  commentsQuery.data.map((item: any) => (
                    <p key={item.id}>
                      <b>
                        {item.author || "Aluno Trivia"}
                        {item.authorRole === "professor" ||
                        item.authorRole === "admin"
                          ? " · Professor"
                          : ""}
                        {item.isPinned ? " · ★ Resolução fixada" : ""}
                      </b>
                      {item.body}
                      {isProfessor && (
                        <button
                          className="under-link"
                          style={{ marginLeft: 8 }}
                          onClick={() =>
                            pinComment.mutate({
                              commentId: item.id,
                              pinned: !item.isPinned,
                            })
                          }
                        >
                          {item.isPinned ? "Desafixar" : "Fixar explicação"}
                        </button>
                      )}
                    </p>
                  ))
                ) : (
                  <p>Seja o primeiro a registrar uma dica para esta questão.</p>
                )}
                <div className="comment-form">
                  <input
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder={
                      isProfessor
                        ? "Registrar resolução ou dica como Professor..."
                        : "Compartilhe uma dica para esta questão..."
                    }
                  />
                  <button
                    onClick={submitComment}
                    disabled={addComment.isPending}
                  >
                    <Send size={15} />
                  </button>
                </div>
              </div>
            </section>
          </>
        ) : (
          <div className="materials-empty">
            <CircleHelp size={22} />
            <b>Nenhuma questão encontrada.</b>
            <p>Ajuste os filtros ou aguarde o carregamento do catálogo.</p>
          </div>
        )}
      </div>
    </div>
  );
}
function MockView({ layer }: { layer: LearningLayer }) {
  const attempt = trpc.attempts.record.useMutation();
  const attempts = trpc.attempts.list.useQuery({ layer });
  const [started, setStarted] = useState(false);
  const [seconds, setSeconds] = useState(40 * 60);
  useEffect(() => {
    if (!started) return;
    const id = window.setInterval(
      () => setSeconds(value => (value > 0 ? value - 1 : 0)),
      1000
    );
    return () => window.clearInterval(id);
  }, [started]);
  const finish = () => {
    attempt.mutate({
      title: "Desafio da semana",
      correct: 7,
      total: 50,
      minutes: 40,
      subjectBreakdown: {
        "Direito Constitucional": { correct: 7, total: 10 },
        Português: { correct: 0, total: 10 },
        "Raciocínio Lógico": { correct: 0, total: 10 },
        "Administração Pública": { correct: 0, total: 20 },
      },
      incorrectQuestionIds: [2],
      layer,
    });
    setStarted(false);
    setSeconds(40 * 60);
    attempts.refetch();
  };
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  const history = attempts.data?.length
    ? attempts.data.slice(0, 3)
    : [
        {
          title: "Ainda não há tentativas salvas",
          correct: 0,
          total: 0,
          createdAt: new Date(),
        },
      ];
  return (
    <div className="new-page">
      <Header
        kicker="SIMULADOS"
        title="Conheça o dia da prova."
        description="Pressão controlada. Resultado mensurável. Evolução real."
        action={
          <Button
            className="paper-button"
            onClick={() =>
              exportStudyPdf(
                "Simulados Trivia",
                history
                  .map(
                    row =>
                      `${row.title} · ${row.total ? Math.round((row.correct / row.total) * 100) : 0}%`
                  )
                  .join("\n")
              )
            }
          >
            Exportar simulados em PDF
          </Button>
        }
      />
      {!started ? (
        <>
          <div className="mock-feature">
            <div>
              <span className="route-label">
                <span /> DESAFIO DA SEMANA
              </span>
              <h2>Conhecimentos Gerais</h2>
              <p>50 questões selecionadas para testar suas áreas de atenção.</p>
              <div className="mock-meta">
                <span>
                  <Timer size={15} /> 40 min
                </span>
                <span>
                  <CircleHelp size={15} /> 50 questões
                </span>
                <span>
                  <BarChart3 size={15} /> 4 disciplinas
                </span>
              </div>
              <Button
                className="paper-button"
                onClick={() => {
                  setSeconds(40 * 60);
                  setStarted(true);
                }}
              >
                Começar simulado <ArrowUpRight size={16} />
              </Button>
            </div>
            <div className="mock-index">
              08<small>set</small>
            </div>
          </div>
          <div className="section-head mock-history">
            <div>
              <span className="new-kicker">HISTÓRICO DE TENTATIVAS</span>
              <h3>Você já chegou até aqui.</h3>
            </div>
          </div>
          <div className="attempts">
            {history.map((row: any, index: number) => (
              <div key={`${row.title}-${index}`}>
                <b>
                  {row.total
                    ? `${Math.round((row.correct / row.total) * 100)}%`
                    : "—"}
                </b>
                <span>
                  {row.title}
                  {row.total ? ` · ${row.correct}/${row.total} acertos` : ""}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="mock-running">
          <span className="route-label">
            <span /> SIMULADO EM ANDAMENTO · {minutes}:{secs}
          </span>
          <h2>
            Questão 08 <small>de 50</small>
          </h2>
          <Progress value={16} />
          <p>
            Sobre direitos e garantias fundamentais previstos na Constituição
            Federal, assinale a alternativa correta.
          </p>
          {[
            "A liberdade de expressão é absoluta em qualquer circunstância.",
            "A casa é asilo inviolável do indivíduo, salvo hipóteses previstas na Constituição.",
            "O direito de reunião depende sempre de autorização prévia.",
            "A propriedade não deve atender a nenhuma função social.",
          ].map((x, i) => (
            <button key={x}>
              <i>{String.fromCharCode(65 + i)}</i>
              {x}
            </button>
          ))}
          <div className="mock-actions">
            <Button variant="outline" className="new-outline" onClick={finish}>
              Salvar e sair
            </Button>
            <Button
              className="new-primary"
              onClick={() => setSeconds(value => Math.max(0, value - 45))}
            >
              Próxima <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
function ReviewView({ onChange }: { onChange: (v: View) => void }) {
  const review = trpc.review.list.useQuery();
  const items = review.data?.length
    ? review.data
    : [
        {
          id: "demo-1",
          topic: "Competências legislativas",
          difficulty: "Intermediária",
        },
        {
          id: "demo-2",
          topic: "Equivalências lógicas",
          difficulty: "Avançada",
        },
        { id: "demo-3", topic: "Regência verbal", difficulty: "Básica" },
      ];
  return (
    <div className="new-page">
      <Header
        kicker="REVISÃO INTELIGENTE"
        title="Volte onde importa."
        description="A memória melhora quando você revisita o que quase esqueceu."
        action={
          <Button className="new-primary" onClick={() => onChange("questions")}>
            <Target size={16} /> Revisar agora
          </Button>
        }
      />
      <div className="review-hero">
        <div>
          <span className="route-label">
            <span /> CICLO ATUAL
          </span>
          <h2>{items.length} questões pedem sua atenção.</h2>
          <p>Priorizadas pelo seu desempenho e pelo intervalo de retenção.</p>
        </div>
        <div>
          <b>{items.length ? "74%" : "—"}</b>
          <small>retenção média</small>
        </div>
      </div>
      <div className="review-grid">
        <div className="review-list">
          <span className="new-kicker">PRIORIDADE ALTA</span>
          <h3>Comece por aqui.</h3>
          {items.slice(0, 6).map((item: any, i: number) => (
            <button key={item.id} onClick={() => onChange("questions")}>
              <span>0{i + 1}</span>
              <b>{item.topic}</b>
              <small>{item.difficulty} · revisar agora</small>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
        <div className="review-note">
          <Sparkles size={18} />
          <span>INSIGHT</span>
          <h3>
            Seu próximo ganho está em revisar um pouco, não em estudar muito.
          </h3>
          <p>
            Uma revisão curta hoje tende a render mais que uma sessão longa de
            conteúdo novo.
          </p>
        </div>
      </div>
    </div>
  );
}
function TutorView() {
  const { user } = useAuth();
  const firstName =
    user?.name?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "estudante";
  const tutor = trpc.tutor.ask.useMutation();
  const [input, setInput] = useState("");
  const [suggestedTopic, setSuggestedTopic] = useState(
    "Direito Constitucional"
  );
  const [messages, setMessages] = useState([
    {
      role: "tutor",
      text: `Olá, ${firstName}. Que parte da sua rota você quer destravar hoje?`,
    },
    {
      role: "user",
      text: "Qual a diferença entre competência privativa e concorrente?",
    },
    {
      role: "tutor",
      text: "A competência privativa é atribuída exclusivamente a um ente. A concorrente permite que União, Estados e Distrito Federal legislem sobre o mesmo tema, respeitando as normas gerais.\n\nDepois desta explicação, recomendo revisar o artigo 24 e resolver cinco questões.",
    },
  ]);
  const send = async () => {
    if (!input.trim() || tutor.isPending) return;
    const value = input.trim();
    setInput("");
    setMessages(m => [...m, { role: "user", text: value }]);
    try {
      const result = await tutor.mutateAsync({ question: value });
      setSuggestedTopic(result.suggestedTopic);
      setMessages(m => [...m, { role: "tutor", text: result.answer }]);
    } catch {
      setMessages(m => [
        ...m,
        {
          role: "tutor",
          text: "Neste momento estou em modo demonstração. Recomendo revisar a disciplina com menor aproveitamento e praticar cinco questões.",
        },
      ]);
    }
  };
  return (
    <div className="new-page">
      <Header
        kicker="TUTOR TRIVIA"
        title="Estude conversando."
        description="Uma explicação boa chega no momento certo."
      />
      <div className="tutor-layout-new">
        <section className="tutor-paper">
          <div className="tutor-head">
            <div className="tutor-mark">
              <Sparkles size={18} />
            </div>
            <div>
              <b>Tutor de estudos</b>
              <small>Direito Constitucional · online</small>
            </div>
          </div>
          <div className="chat-flow">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "chat user" : "chat"}>
                <span>{m.role === "user" ? "Você" : "Tutor"}</span>
                <p>{m.text}</p>
              </div>
            ))}
          </div>
          <div className="chat-input-new">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && send()}
              placeholder="Pergunte sobre a matéria..."
            />
            <button onClick={send}>
              <Send size={16} />
            </button>
          </div>
        </section>
        <aside className="tutor-suggestion">
          <span className="new-kicker">PRÓXIMO PASSO</span>
          <h3>Revisar {suggestedTopic}</h3>
          <p>
            O próximo tópico é calculado a partir do seu histórico de
            tentativas.
          </p>
          <button>
            Ir para revisão <ArrowUpRight size={14} />
          </button>
        </aside>
      </div>
    </div>
  );
}
function EvolutionView({
  layer,
  onLayerChange,
  unlocked,
}: {
  layer: LearningLayer;
  onLayerChange: (value: LearningLayer) => void;
  unlocked: LearningLayer[];
}) {
  const progress = trpc.layers.progress.useQuery();
  const attempts = trpc.attempts.list.useQuery({ layer });
  const track = trpc.content.primaryTrack.useQuery({ layer });
  const goals = trpc.goals.list.useQuery({ layer });
  const rows = attempts.data || [];
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const correct = rows.reduce((sum, row) => sum + row.correct, 0);
  const average = total ? Math.round((correct / total) * 100) : 0;
  const readiness = progress.data?.readiness?.[layer] ?? average;
  const nextLayer =
    layer === "180" ? "trivia" : layer === "trivia" ? "360" : undefined;
  const remaining = Math.max(0, 70 - readiness);
  const bars = rows
    .slice(0, 8)
    .reverse()
    .map(row => (row.total ? Math.round((row.correct / row.total) * 100) : 0));
  const subjectTotals = rows.reduce(
    (result, row) => {
      if (!row.subjectBreakdown) return result;
      try {
        const breakdown = JSON.parse(row.subjectBreakdown) as Record<
          string,
          { correct: number; total: number }
        >;
        Object.entries(breakdown).forEach(([name, value]) => {
          result[name] = {
            correct: (result[name]?.correct || 0) + value.correct,
            total: (result[name]?.total || 0) + value.total,
          };
        });
      } catch {
        /* ignore legacy rows */
      }
      return result;
    },
    {} as Record<string, { correct: number; total: number }>
  );
  const subjectRows = Object.entries(subjectTotals)
    .map(([name, value]) => ({
      name,
      value: value.total ? Math.round((value.correct / value.total) * 100) : 0,
      total: value.total,
    }))
    .sort((a, b) => b.value - a.value);
  const moduleRows = (track.data?.modules || []).map(module => {
    const related = (goals.data || []).filter(
      goal => goal.moduleId === module.id
    );
    const planned = related.length;
    const completed = related.filter(goal => goal.completed).length;
    return {
      ...module,
      planned,
      completed,
      progress: planned ? Math.round((completed / planned) * 100) : 0,
    };
  });
  return (
    <div className="new-page">
      <Header
        kicker="EVOLUÇÃO POR CAMADA"
        title={
          <>
            Veja a conquista <em>antes de avançar.</em>
          </>
        }
        description="Acompanhe seus acertos, entenda o próximo desbloqueio e escolha onde colocar energia agora."
      />
      <div className="evolution-tabs">
        {(["trivia", "180", "360"] as LearningLayer[]).map(key => (
          <button
            key={key}
            className={layer === key ? "active" : ""}
            disabled={!unlocked.includes(key)}
            onClick={() => onLayerChange(key)}
          >
            <b>{layerMeta[key].label}</b>
            <small>
              {key === "trivia"
                ? "Base"
                : key === "180"
                  ? "Prática"
                  : "Aprovação"}
            </small>
          </button>
        ))}
      </div>
      <div className="evolution-hero">
        <div>
          <span className="route-label">
            <span /> {layerMeta[layer].eyebrow}
          </span>
          <h2>{readiness}% de prontidão nesta camada.</h2>
          <p>
            {nextLayer
              ? readiness >= 70
                ? `Você já atingiu o marco para liberar ${layerMeta[nextLayer].label}.`
                : `Faltam ${remaining} pontos para alcançar os 70% necessários para liberar ${layerMeta[nextLayer].label}.`
              : "Você está na camada final: mantenha consistência e refine suas lacunas."}
          </p>
        </div>
        <div className="evolution-score">
          <b>{rows.length ? `${average}%` : "—"}</b>
          <small>média nas tentativas</small>
        </div>
      </div>
      <div className="evolution-metrics">
        <div>
          <small>TENTATIVAS</small>
          <b>{rows.length}</b>
          <span>registradas nesta camada</span>
        </div>
        <div>
          <small>QUESTÕES</small>
          <b>{total}</b>
          <span>{correct} acertos acumulados</span>
        </div>
        <div>
          <small>TRILHA ATIVA</small>
          <b>{track.data?.modules?.length || 0}</b>
          <span>módulos de {layerMeta[layer].label}</span>
        </div>
      </div>
      <div className="evolution-grid">
        <section className="evolution-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">HISTÓRICO DE ACERTOS</span>
              <h3>Seu ritmo nesta camada.</h3>
            </div>
            <span className="period-chip">Dados persistidos</span>
          </div>
          {bars.length ? (
            <>
              <div className="evolution-chart">
                {bars.map((height, index) => (
                  <i
                    key={index}
                    style={{ height: `${Math.max(height, 5)}%` }}
                    className={index === bars.length - 1 ? "latest" : ""}
                  />
                ))}
              </div>
              <div className="chart-labels">
                <span>mais antigo</span>
                <span>mais recente</span>
              </div>
            </>
          ) : (
            <div className="evolution-empty">
              <TrendingUp size={22} />
              <b>Seu primeiro marco começa aqui.</b>
              <p>
                Faça um simulado nesta camada para alimentar o histórico real.
              </p>
            </div>
          )}
          <div className="evolution-attempts">
            {rows.slice(0, 6).map(row => (
              <div key={row.id}>
                <span>
                  <b>{row.title}</b>
                  <small>
                    {new Date(row.createdAt).toLocaleDateString("pt-BR")} ·{" "}
                    {row.minutes} min
                  </small>
                </span>
                <strong>{Math.round((row.correct / row.total) * 100)}%</strong>
                <small>
                  {row.correct}/{row.total} acertos
                </small>
              </div>
            ))}
          </div>
        </section>
        <aside className="evolution-unlock">
          <span className="new-kicker">REQUISITO DE DESBLOQUEIO</span>
          <h3>
            {nextLayer
              ? `Liberar a camada ${layerMeta[nextLayer].label}.`
              : "Camada 360 liberada."}
          </h3>
          <p>
            {nextLayer
              ? "Mantenha uma média mínima de 70% nas tentativas desta camada."
              : "Agora o foco é transformar desempenho em aprovação com simulados e revisão."}
          </p>
          <div className="unlock-progress">
            <div>
              <span>Prontidão atual</span>
              <b>{readiness}%</b>
            </div>
            <i>
              <em style={{ width: `${Math.min(100, readiness)}%` }} />
            </i>
            <small>
              {nextLayer
                ? `${Math.min(100, readiness)} de 70 pontos necessários`
                : "Marco final alcançado"}
            </small>
          </div>
          {nextLayer && (
            <div className={`unlock-callout ${readiness >= 70 ? "ready" : ""}`}>
              <span>{readiness >= 70 ? "✓" : "→"}</span>
              <p>
                {readiness >= 70
                  ? `Próxima camada desbloqueada: ${layerMeta[nextLayer].label}.`
                  : `Continue em ${layerMeta[layer].label} até chegar ao marco.`}
              </p>
            </div>
          )}
        </aside>
      </div>
      <div className="evolution-breakdown">
        <section className="evolution-breakdown-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">DESEMPENHO POR DISCIPLINA</span>
              <h3>Onde o conhecimento está firme.</h3>
            </div>
            <span className="period-chip">Acertos agregados</span>
          </div>
          {subjectRows.length ? (
            <div className="evolution-subject-list">
              {subjectRows.map((item, index) => (
                <div key={item.name}>
                  <div>
                    <span>{item.name}</span>
                    <b>{item.value}%</b>
                  </div>
                  <i>
                    <em
                      className={index % 2 ? "green" : "coral"}
                      style={{ width: `${item.value}%` }}
                    />
                  </i>
                  <small>{item.total} questões consideradas</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="breakdown-empty">
              Faça um simulado com breakdown por disciplina para visualizar esta
              evolução.
            </div>
          )}
        </section>
        <section className="evolution-breakdown-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">PROGRESSO POR MÓDULO</span>
              <h3>O que já virou hábito.</h3>
            </div>
            <span className="period-chip">Metas vinculadas</span>
          </div>
          {moduleRows.length ? (
            <div className="evolution-module-list">
              {moduleRows.map(module => (
                <div key={module.id}>
                  <div className="module-line">
                    <span>
                      <b>{module.title}</b>
                      <small>
                        {module.subjectName || "Trilha TCU"} ·{" "}
                        {module.completed}/{module.planned} metas
                      </small>
                    </span>
                    <strong>
                      {module.planned ? `${module.progress}%` : "—"}
                    </strong>
                  </div>
                  <i>
                    <em style={{ width: `${module.progress}%` }} />
                  </i>
                </div>
              ))}
            </div>
          ) : (
            <div className="breakdown-empty">
              Nenhum módulo encontrado nesta trilha.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
function StatsView({ layer }: { layer: LearningLayer }) {
  const attempts = trpc.attempts.list.useQuery({ layer });
  const rows = attempts.data || [];
  const totalQuestions = rows.reduce((sum, row) => sum + row.total, 0);
  const totalCorrect = rows.reduce((sum, row) => sum + row.correct, 0);
  const totalMinutes = rows.reduce((sum, row) => sum + row.minutes, 0);
  const average = totalQuestions ? (totalCorrect / totalQuestions) * 100 : 0;
  const subjectTotals = rows.reduce(
    (result, row) => {
      if (!row.subjectBreakdown) return result;
      try {
        const breakdown = JSON.parse(row.subjectBreakdown) as Record<
          string,
          { correct: number; total: number }
        >;
        Object.entries(breakdown).forEach(([name, value]) => {
          result[name] = {
            correct: (result[name]?.correct || 0) + value.correct,
            total: (result[name]?.total || 0) + value.total,
          };
        });
      } catch {
        /* legacy rows may not have metadata */
      }
      return result;
    },
    {} as Record<string, { correct: number; total: number }>
  );
  const subjectRows = Object.entries(subjectTotals)
    .map(([name, value]) => ({
      name,
      value: value.total ? Math.round((value.correct / value.total) * 100) : 0,
    }))
    .sort((a, b) => b.value - a.value);
  const bars = rows
    .slice(0, 10)
    .reverse()
    .map(row => (row.total ? Math.round((row.correct / row.total) * 100) : 0));
  return (
    <div className="new-page">
      <Header
        kicker="PAINEL DE ESTATÍSTICAS"
        title="Veja a prova antes de chegar nela."
        description="Seus dados mostram onde insistir, onde consolidar e qual é o próximo ganho."
      />
      <div className="stats-summary">
        <div>
          <small>MÉDIA GERAL</small>
          <b>{totalQuestions ? `${average.toFixed(1)}%` : "—"}</b>
          <span>
            {rows.length
              ? `${rows.length} tentativas salvas`
              : "Faça seu primeiro simulado"}
          </span>
        </div>
        <div>
          <small>QUESTÕES RESOLVIDAS</small>
          <b>{totalQuestions}</b>
          <span>
            {rows.length ? "em tentativas persistidas" : "ainda sem registros"}
          </span>
        </div>
        <div>
          <small>TEMPO DE ESTUDO</small>
          <b>
            {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}min
          </b>
          <span>
            {totalMinutes
              ? "tempo registrado em simulados"
              : "começa no próximo simulado"}
          </span>
        </div>
      </div>
      <div className="stats-grid">
        <section className="stats-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">DESEMPENHO POR DISCIPLINA</span>
              <h3>Onde você já domina.</h3>
            </div>
            <span className="period-chip">Dados persistidos</span>
          </div>
          <div className="subject-bars">
            {(subjectRows.length
              ? subjectRows
              : [{ name: "Sem breakdown por disciplina", value: 0 }]
            ).map((item, index) => (
              <div key={item.name}>
                <div>
                  <span>{item.name}</span>
                  <b>{item.value ? `${item.value}%` : "—"}</b>
                </div>
                <div
                  className={`subject-track ${index % 2 ? "green" : "coral"}`}
                >
                  <i style={{ width: `${item.value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="stats-panel history-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">HISTÓRICO DE ACERTOS</span>
              <h3>Seu ritmo ao longo do tempo.</h3>
            </div>
          </div>
          <div className="history-chart">
            {(bars.length ? bars : [0]).map((height, i) => (
              <i
                key={i}
                style={{ height: `${Math.max(height, 3)}%` }}
                className={i === bars.length - 1 ? "latest" : ""}
              />
            ))}
          </div>
          <div className="chart-labels">
            <span>
              {rows.length ? "tentativas anteriores" : "primeiro simulado"}
            </span>
            <span>Agora</span>
          </div>
        </section>
      </div>
      <section className="stats-panel attempts-table">
        <div className="section-head">
          <div>
            <span className="new-kicker">TENTATIVAS RECENTES</span>
            <h3>O histórico que move a rota.</h3>
          </div>
        </div>
        {rows.length ? (
          rows.map((row: any) => (
            <div className="attempt-line" key={`${row.id}-${row.title}`}>
              <span>{row.title}</span>
              <b>{Math.round((row.correct / row.total) * 100)}%</b>
              <small>
                {row.correct}/{row.total} acertos · {row.minutes} min
              </small>
            </div>
          ))
        ) : (
          <div className="attempt-line">
            <span>Nenhuma tentativa registrada</span>
            <small>Comece um simulado para alimentar suas estatísticas.</small>
          </div>
        )}
      </section>
    </div>
  );
}
function GeneratorView({ onChange }: { onChange: (v: View) => void }) {
  const [board, setBoard] = useState("CEBRASPE");
  const [subjects, setSubjects] = useState<string[]>([
    "Direito Constitucional",
  ]);
  const [difficulty, setDifficulty] = useState("Mista");
  const [generated, setGenerated] = useState(false);
  const generate = trpc.content.generateExam.useQuery(
    {
      board,
      subjects,
      difficulty:
        difficulty === "Mista"
          ? undefined
          : (difficulty as "Básica" | "Intermediária" | "Avançada"),
    },
    { enabled: false }
  );
  const toggle = (name: string) =>
    setSubjects(current =>
      current.includes(name)
        ? current.filter(item => item !== name)
        : [...current, name]
    );
  return (
    <div className="new-page">
      <Header
        kicker="GERADOR DE SIMULADOS"
        title="Monte uma prova que pareça com a sua."
        description="Escolha o perfil do exame e deixe a Trivia montar o próximo desafio."
      />
      <div className="generator-layout">
        <section className="generator-form">
          <span className="new-kicker">01 · PERFIL DA PROVA</span>
          <h2>Personalize seu simulado</h2>
          <label>
            Banca examinadora
            <select value={board} onChange={e => setBoard(e.target.value)}>
              <option>CEBRASPE</option>
              <option>FGV</option>
              <option>FCC</option>
              <option>VUNESP</option>
            </select>
          </label>
          <label>
            Nível de dificuldade
            <select
              value={difficulty}
              onChange={e => setDifficulty(e.target.value)}
            >
              <option>Mista</option>
              <option>Básica</option>
              <option>Intermediária</option>
              <option>Avançada</option>
            </select>
          </label>
          <label>Disciplinas</label>
          <div className="subject-pills">
            {[
              "Direito Constitucional",
              "Português",
              "Raciocínio Lógico",
              "Administração Pública",
            ].map(name => (
              <button
                key={name}
                className={subjects.includes(name) ? "selected" : ""}
                onClick={() => toggle(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <Button
            className="new-primary generator-button"
            onClick={async () => {
              await generate.refetch();
              setGenerated(true);
            }}
          >
            <Sparkles size={16} /> Gerar simulado
          </Button>
        </section>
        <aside className={`generator-result ${generated ? "ready" : ""}`}>
          {generated ? (
            <>
              <span className="route-label">
                <span /> SIMULADO PRONTO
              </span>
              <h2>Desafio {board}</h2>
              <p>
                {subjects.length || 1} disciplinas · {difficulty.toLowerCase()}{" "}
                · {generate.data?.length || 0} questões encontradas
              </p>
              <div className="generated-meta">
                <b>40</b>
                <small>questões</small>
                <b>45</b>
                <small>minutos</small>
              </div>
              <Button className="paper-button" onClick={() => onChange("mock")}>
                Começar agora <ArrowUpRight size={16} />
              </Button>
            </>
          ) : (
            <>
              <Sparkles size={24} />
              <h3>
                Seu próximo treino
                <br />
                começa aqui.
              </h3>
              <p>
                Ao gerar, vamos combinar questões do seu perfil e equilibrar as
                disciplinas escolhidas.
              </p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
function NotebookView({ onChange }: { onChange: (v: View) => void }) {
  const [saved, setSaved] = useState<number[]>(() =>
    readStoredJson<number[]>(STORAGE_KEYS.notebook, [1])
  );
  const items = demoQuestions.filter(q => saved.includes(q.id));
  const toggle = (id: number) =>
    setSaved(current => {
      const next = current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id];
      writeStored(STORAGE_KEYS.notebook, JSON.stringify(next));
      return next;
    });
  return (
    <div className="new-page">
      <Header
        kicker="CADERNO DE ERROS"
        title="Volte exatamente onde doeu."
        description="Favoritos, erros e questões que merecem uma segunda leitura."
        action={
          <div className="header-actions">
            <Button
              className="paper-button"
              onClick={() =>
                exportStudyPdf(
                  "Caderno de erros",
                  items.map(item => item.topic + ": " + item.prompt).join("\n")
                )
              }
            >
              Exportar PDF
            </Button>
            <Button
              className="new-primary"
              onClick={() => onChange("questions")}
            >
              <BookOpen size={16} /> Revisar caderno
            </Button>
          </div>
        }
      />
      <div className="notebook-hero">
        <div>
          <span className="route-label">
            <span /> REVISÃO FUTURA
          </span>
          <h2>{items.length} questões guardadas para você.</h2>
          <p>O caderno fica salvo neste dispositivo e acompanha sua rota.</p>
        </div>
        <div className="notebook-count">
          {items.length}
          <small>itens</small>
        </div>
      </div>
      <div className="notebook-list">
        {items.map(q => (
          <article key={q.id}>
            <button className="notebook-star" onClick={() => toggle(q.id)}>
              ★
            </button>
            <div>
              <span>{q.subject}</span>
              <h3>{q.topic}</h3>
              <p>{q.prompt}</p>
              <small>
                {q.difficulty} · {q.board}
              </small>
            </div>
            <button
              className="under-link"
              onClick={() => onChange("questions")}
            >
              Resolver <ArrowUpRight size={14} />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
function NotificationHistoryView() {
  const { user } = useAuth();
  const notifications = trpc.notifications.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const preferences = trpc.notifications.preferences.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => notifications.refetch(),
  });
  const updatePreference = trpc.notifications.updatePreference.useMutation({
    onSuccess: () => preferences.refetch(),
  });
  const label = (type: string) =>
    type === "comment"
      ? "Comentário"
      : type === "reaction"
        ? "Reação"
        : type === "layer_progress"
          ? "Próximo desbloqueio"
          : "Moderação";
  return (
    <div className="new-page">
      <Header
        kicker="CENTRAL DE NOTIFICAÇÕES"
        title="Tudo que merece a sua atenção."
        description="Consulte seu histórico e escolha em quais camadas a Trivia deve avisar sobre a proximidade do próximo desbloqueio."
        action={
          <Button className="paper-button" onClick={() => markRead.mutate()}>
            Marcar tudo como lido
          </Button>
        }
      />
      <div className="notifications-layout">
        <section className="notification-history-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">HISTÓRICO</span>
              <h3>Suas notificações</h3>
            </div>
            <span className="period-chip">
              {notifications.data?.length || 0} registros
            </span>
          </div>
          {notifications.data?.length ? (
            notifications.data.map(item => (
              <article
                className={`notification-history-row ${item.readAt ? "read" : "unread"}`}
                key={item.id}
              >
                <span className="notification-history-icon">
                  <Bell size={15} />
                </span>
                <div>
                  <b>{label(item.type)}</b>
                  <p>{item.message}</p>
                  <small>
                    {new Date(item.createdAt).toLocaleString("pt-BR")}
                  </small>
                </div>
                {!item.readAt && <i>nova</i>}
              </article>
            ))
          ) : (
            <div className="notification-history-empty">
              <Bell size={22} />
              <b>Você está em dia.</b>
              <p>Novos alertas de interação e progresso aparecerão aqui.</p>
            </div>
          )}
        </section>
        <aside className="notification-preferences">
          <span className="new-kicker">PREFERÊNCIAS</span>
          <h3>Alertas por camada</h3>
          <p>
            Ative ou pause os avisos de proximidade sem alterar seu progresso.
          </p>
          {(
            preferences.data ||
            (["trivia", "180", "360"] as LearningLayer[]).map(layer => ({
              layer,
              enabled: 1,
            }))
          ).map(item => (
            <button
              className={`preference-row ${item.enabled ? "enabled" : "disabled"}`}
              key={item.layer}
              onClick={() =>
                updatePreference.mutate({
                  layer: item.layer as LearningLayer,
                  enabled: !item.enabled,
                })
              }
            >
              <span>
                <b>{layerMeta[item.layer as LearningLayer].label}</b>
                <small>
                  {item.layer === "180"
                    ? "Base e hábito"
                    : item.layer === "trivia"
                      ? "Prática e desafios"
                      : "Aprovação integrada"}
                </small>
              </span>
              <strong>
                {item.enabled ? "Ativo" : "Pausado"}
                <em>{item.enabled ? "✓" : "—"}</em>
              </strong>
            </button>
          ))}
          <small className="preference-note">
            Você continuará recebendo comentários, reações e avisos de
            moderação.
          </small>
        </aside>
      </div>
    </div>
  );
}
function CalendarView({ layer }: { layer: LearningLayer }) {
  const { user } = useAuth();
  const [selected, setSelected] = useState(() => new Date().getDate());
  const [newTitle, setNewTitle] = useState("");
  const [minutes, setMinutes] = useState(25);
  const [activityType, setActivityType] = useState<
    "aula" | "revisao" | "questoes"
  >("aula");
  const [moduleId, setModuleId] = useState<number | undefined>();
  const [editingId, setEditingId] = useState<number | null>(null);
  const goals = trpc.goals.list.useQuery({ layer }, { enabled: Boolean(user) });
  const track = trpc.content.primaryTrack.useQuery({ layer });
  const trackModules = track.data?.modules || [];
  useEffect(() => {
    setModuleId(undefined);
    setActivityType("aula");
    setEditingId(null);
    setNewTitle("");
    setMinutes(25);
  }, [layer]);
  const resetForm = () => {
    setNewTitle("");
    setModuleId(undefined);
    setActivityType("aula");
    setMinutes(25);
    setEditingId(null);
  };
  const add = trpc.goals.add.useMutation({
    onSuccess: () => {
      goals.refetch();
      resetForm();
    },
  });
  const update = trpc.goals.update.useMutation({
    onSuccess: () => {
      goals.refetch();
      resetForm();
    },
  });
  const toggle = trpc.goals.toggle.useMutation({
    onSuccess: () => goals.refetch(),
  });
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, "0");
  const selectedDate = `${year}-${month}-${String(selected).padStart(2, "0")}`;
  const selectedGoals = (goals.data || []).filter(
    goal => goal.goalDate === selectedDate
  );
  const days = Array.from({ length: 30 }, (_, i) => i + 1);
  const typeLabel = (type: string) =>
    type === "revisao" ? "Revisão" : type === "questoes" ? "Questões" : "Aula";
  const beginEdit = (goal: any) => {
    setEditingId(goal.id);
    setNewTitle(goal.title);
    setMinutes(goal.minutes);
    setActivityType(goal.activityType || "aula");
    setModuleId(goal.moduleId || undefined);
  };
  const submit = () => {
    if (!newTitle.trim() || add.isPending || update.isPending) return;
    const input = {
      goalDate: selectedDate,
      title: newTitle.trim(),
      minutes,
      layer,
      moduleId,
      activityType,
    };
    if (editingId) update.mutate({ goalId: editingId, ...input });
    else add.mutate(input);
  };
  return (
    <div className="new-page">
      <Header
        kicker="CALENDÁRIO DE ESTUDOS"
        title="Planeje para não depender da memória."
        description="Defina uma pequena meta por dia, edite o plano quando a semana mudar e acompanhe o que já virou hábito."
      />
      <div className="calendar-layout">
        <section className="calendar-panel">
          <div className="calendar-title">
            <div>
              <span className="new-kicker">
                {new Date()
                  .toLocaleDateString("pt-BR", { month: "long" })
                  .toUpperCase()}{" "}
                {year}
              </span>
              <h2>Metas da semana</h2>
            </div>
            <div>
              <button>‹</button>
              <button>›</button>
            </div>
          </div>
          <div className="calendar-week">
            {["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"].map(day => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="calendar-grid">
            {days.map(day => {
              const date = `${year}-${month}-${String(day).padStart(2, "0")}`;
              const dayGoals = (goals.data || []).filter(
                goal => goal.goalDate === date
              );
              return (
                <button
                  key={day}
                  className={`${day === selected ? "selected" : ""} ${dayGoals.some(goal => goal.completed) ? "done" : ""}`}
                  onClick={() => setSelected(day)}
                >
                  {day}
                  <i />
                </button>
              );
            })}
          </div>
          <div className="calendar-legend">
            <span>
              <i className="legend-done" /> meta concluída
            </span>
            <span>
              <i className="legend-open" /> meta planejada
            </span>
          </div>
        </section>
        <aside className="day-plan">
          <span className="route-label">
            <span /> {selectedDate.split("-").reverse().join("/")}
          </span>
          <h2>
            {selectedGoals.length
              ? `${selectedGoals.reduce((sum, goal) => sum + goal.minutes, 0)} minutos planejados.`
              : "Um pequeno passo hoje."}
          </h2>
          <p>
            {selectedGoals.length
              ? "Marque as metas concluídas para alimentar seu progresso e XP."
              : "Cadastre uma meta para que ela apareça no painel principal."}
          </p>
          {selectedGoals.map(goal => (
            <label
              key={goal.id}
              className={goal.completed ? "goal-complete" : ""}
            >
              <input
                type="checkbox"
                checked={Boolean(goal.completed)}
                onChange={() => toggle.mutate({ goalId: goal.id })}
              />
              <span>
                <b>{goal.title}</b>
                {goal.moduleTitle && (
                  <small className="goal-module-tag">{goal.moduleTitle}</small>
                )}
                <small className="goal-type-tag">
                  {typeLabel(goal.activityType)} · {goal.minutes} min
                </small>
              </span>
              <button
                className="goal-edit"
                type="button"
                onClick={() => beginEdit(goal)}
                aria-label={`Editar ${goal.title}`}
              >
                <FileText size={13} />
              </button>
            </label>
          ))}
          <div className="goal-form-title">
            <span className="new-kicker">
              {editingId ? "EDITAR META" : "NOVA META"}
            </span>
            {editingId && <button onClick={resetForm}>Cancelar</button>}
          </div>
          <div className="goal-form-options">
            <label>
              Tipo
              <select
                value={activityType}
                onChange={e =>
                  setActivityType(
                    e.target.value as "aula" | "revisao" | "questoes"
                  )
                }
              >
                <option value="aula">Aula</option>
                <option value="revisao">Revisão</option>
                <option value="questoes">Questões</option>
              </select>
            </label>
            <label>
              Duração
              <input
                type="number"
                min={5}
                max={480}
                step={5}
                value={minutes}
                onChange={e =>
                  setMinutes(
                    Math.min(480, Math.max(5, Number(e.target.value) || 5))
                  )
                }
              />
              <small>min</small>
            </label>
          </div>
          <select
            className="goal-module"
            value={moduleId ?? ""}
            onChange={e =>
              setModuleId(e.target.value ? Number(e.target.value) : undefined)
            }
          >
            <option value="">Vincular a um módulo (opcional)</option>
            {trackModules.map(module => (
              <option key={module.id} value={module.id}>
                {module.title}
              </option>
            ))}
          </select>
          <div className="goal-add">
            <input
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => e.key === "Enter" && submit()}
              placeholder={
                editingId ? "Atualizar meta de estudo" : "Nova meta de estudo"
              }
            />
            <button
              aria-label={editingId ? "Salvar edição" : "Adicionar meta"}
              disabled={!newTitle.trim() || add.isPending || update.isPending}
              onClick={submit}
            >
              {editingId ? <Check size={15} /> : <Plus size={15} />}
            </button>
          </div>
          <button
            className="new-primary"
            disabled={!newTitle.trim() || add.isPending || update.isPending}
            onClick={submit}
          >
            {editingId
              ? update.isPending
                ? "Atualizando..."
                : "Atualizar meta"
              : add.isPending
                ? "Salvando..."
                : "Salvar meta"}{" "}
            <Check size={15} />
          </button>
        </aside>
      </div>
    </div>
  );
}
function onChangePlaceholder() {
  return undefined;
}
function CommunityView() {
  const { user } = useAuth();
  const query = trpc.community.list.useQuery();
  const leaderboard = trpc.community.leaderboard.useQuery();
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const replies = trpc.community.replies.useQuery(
    { postId: expanded || 0 },
    { enabled: expanded !== null }
  );
  const create = trpc.community.create.useMutation({
    onSuccess: () => {
      query.refetch();
      leaderboard.refetch();
      setDraft("");
    },
  });
  const reply = trpc.community.reply.useMutation({
    onSuccess: () => {
      replies.refetch();
      query.refetch();
      leaderboard.refetch();
      setReplyDraft("");
    },
  });
  const fallback = [
    {
      id: "demo-1",
      author: "Camila R.",
      title: "Como vocês revisam competências legislativas?",
      body: "Montei um mapa mental com LIMPE e consegui lembrar dos princípios na hora da prova.",
      tag: "Direito Constitucional",
      replyCount: 8,
    },
    {
      id: "demo-2",
      author: "Rafael M.",
      title: "Material: resumos de Português para FGV",
      body: "Compartilhei meu método de revisão de regência e concordância.",
      tag: "Português",
      replyCount: 14,
    },
  ];
  const posts = query.data?.length
    ? query.data.map(post => ({
        ...post,
        author: post.author || "Aluno Trivia",
        replyCount: Number(post.replyCount || 0),
      }))
    : fallback;
  const board = leaderboard.data?.length
    ? leaderboard.data
    : [
        { position: 1, name: "Camila R.", posts: 18, comments: 31, score: 116 },
        { position: 2, name: "Rafael M.", posts: 14, comments: 24, score: 90 },
        { position: 3, name: "Você", posts: 8, comments: 12, score: 48 },
      ];
  const publish = () => {
    if (!draft.trim() || create.isPending) return;
    create.mutate({
      title: "Nova contribuição da comunidade",
      body: draft.trim(),
      tag: "Dica de estudo",
    });
  };
  const publishReply = () => {
    if (
      !replyDraft.trim() ||
      expanded === null ||
      typeof expanded !== "number" ||
      reply.isPending
    )
      return;
    reply.mutate({ postId: expanded, body: replyDraft.trim() });
  };
  return (
    <div className="new-page">
      <Header
        kicker="COMUNIDADE TRIVIA"
        title="Ninguém estuda sozinho."
        description="Tire dúvidas, compartilhe materiais e encontre quem está atravessando a mesma rota."
      />
      <div className="community-layout">
        <section className="community-feed">
          <div className="community-compose">
            <textarea
              value={draft}
              onChange={e => setDraft(e.target.value)}
              placeholder={
                user
                  ? "Compartilhe uma dúvida, dica ou material..."
                  : "Entre para publicar na comunidade..."
              }
            />
            <button className="new-primary" onClick={publish} disabled={!user}>
              {create.isPending ? "Publicando..." : "Publicar contribuição"}
            </button>
          </div>
          {posts.map((post: any) => {
            const isOpen = expanded === post.id;
            const postProf =
              post.authorRole === "professor" || post.authorRole === "admin";
            return (
              <article className="community-post" key={post.id || post.title}>
                <div className="post-avatar">{post.author[0]}</div>
                <div className="post-body">
                  <small>
                    {post.author}
                    {postProf
                      ? " · Professor Trivia"
                      : " · contribuição da comunidade"}
                  </small>
                  <h3>{post.title}</h3>
                  <p>{post.body}</p>
                  <div className="post-meta">
                    <span>
                      {post.tag} · {post.replyCount} respostas
                    </span>
                    <button
                      className="under-link"
                      onClick={() => {
                        setExpanded(
                          typeof post.id === "number"
                            ? isOpen
                              ? null
                              : post.id
                            : null
                        );
                        setReplyDraft("");
                      }}
                    >
                      {isOpen ? "Fechar conversa" : "Ver conversa"}{" "}
                      <MessageCircle size={14} />
                    </button>
                  </div>
                  {isOpen && (
                    <div className="community-replies">
                      <div className="reply-list">
                        {replies.data?.length ? (
                          replies.data.map((item: any) => (
                            <p key={item.id}>
                              <b>
                                {item.author || "Aluno Trivia"}
                                {item.authorRole === "professor" ||
                                item.authorRole === "admin"
                                  ? " · Professor"
                                  : ""}
                              </b>
                              {item.body}
                            </p>
                          ))
                        ) : (
                          <p className="reply-empty">
                            Ainda não há respostas. Seja o primeiro a
                            contribuir.
                          </p>
                        )}
                      </div>
                      {user ? (
                        <div className="comment-form">
                          <input
                            value={replyDraft}
                            onChange={e => setReplyDraft(e.target.value)}
                            placeholder="Escreva uma resposta útil..."
                          />
                          <button
                            onClick={publishReply}
                            disabled={reply.isPending}
                          >
                            <Send size={15} />
                          </button>
                        </div>
                      ) : (
                        <small>Entre na conta para responder.</small>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>
        <aside className="community-aside">
          <span className="new-kicker">RANKING DE CONTRIBUIÇÃO</span>
          <h3>Quem faz a comunidade avançar.</h3>
          <p>
            Pontuação por posts publicados e respostas úteis. Quanto mais você
            ajuda, mais sobe.
          </p>
          <div className="leaderboard">
            {board.slice(0, 5).map((item: any) => (
              <div
                className={`leaderboard-row ${item.name === "Você" ? "current" : ""}`}
                key={`${item.position}-${item.name}`}
              >
                <span className="leaderboard-position">
                  {item.position === 1 ? (
                    <Medal size={16} />
                  ) : (
                    `0${item.position}`
                  )}
                </span>
                <span>
                  <b>{item.name || "Aluno Trivia"}</b>
                  <small>
                    {item.posts} posts · {item.comments} respostas
                  </small>
                </span>
                <strong>{item.score} pts</strong>
              </div>
            ))}
          </div>
          <h3>Em alta</h3>
          <p>
            Direito Constitucional, Português e controle externo estão entre os
            tópicos mais discutidos.
          </p>
        </aside>
      </div>
    </div>
  );
}
function MaterialsView() {
  const { user } = useAuth();
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const materials = trpc.materials.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const recommended = trpc.materials.recommended.useQuery({});
  const upload = trpc.materials.upload.useMutation({
    onSuccess: () => {
      materials.refetch();
      setFile(null);
      setTitle("");
    },
  });
  const [subjectId, setSubjectId] = useState("");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const subjectOptions = subjectsQuery.data?.length
    ? subjectsQuery.data
    : [
        { id: 1, name: "Direito Constitucional" },
        { id: 2, name: "Português" },
        { id: 3, name: "Raciocínio Lógico" },
      ];
  const sendFile = () => {
    setError("");
    if (!file || !subjectId || !title.trim()) {
      setError("Preencha o título, a disciplina e escolha um PDF.");
      return;
    }
    if (
      !/\.pdf$/i.test(file.name) ||
      (file.type && file.type !== "application/pdf")
    ) {
      setError("Envie somente arquivos PDF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("O resumo deve ter no máximo 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result || "");
      upload.mutate({
        subjectId: Number(subjectId),
        title: title.trim(),
        fileName: file.name,
        fileType: "application/pdf",
        fileBase64: base64,
      });
    };
    reader.readAsDataURL(file);
  };
  return (
    <div className="new-page">
      <Header
        kicker="BIBLIOTECA PESSOAL & CURADORIA"
        title="Seus resumos, na sua rota."
        description="Envie materiais em PDF, vincule cada um à disciplina certa e consulte apostilas e orientações publicadas pelos professores."
      />
      {(recommended.data?.length || 0) > 0 && (
        <section className="moderation-panel" style={{ marginBottom: 24 }}>
          <div className="section-head">
            <div>
              <span className="new-kicker">CURADORIA DOS PROFESSORES</span>
              <h3>Apostilas, avisos e guias recomendados</h3>
            </div>
            <span className="period-chip">
              {recommended.data?.length || 0} materiais
            </span>
          </div>
          <div className="materials-list">
            {(recommended.data || []).map((item: any) => (
              <article className="material-row" key={item.id}>
                <span className="material-icon">
                  <GraduationCap size={17} />
                </span>
                <span style={{ flex: 1 }}>
                  <b>
                    {item.title}
                    {item.pinned ? " · ★ Destaque" : ""}
                  </b>
                  <small>
                    {item.subjectName || "Geral"} · Camada{" "}
                    {String(item.layer).toUpperCase()} · {item.kind}
                  </small>
                  <p style={{ margin: "4px 0 0", fontSize: 13 }}>
                    {item.description}
                  </p>
                </span>
                {item.contentUrl && (
                  <a
                    className="under-link"
                    href={item.contentUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Abrir <ExternalLink size={14} />
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      <div className="materials-layout">
        <section className="material-upload-card">
          <span className="route-label">
            <span /> NOVO MATERIAL
          </span>
          <h2>Adicione um resumo à sua biblioteca.</h2>
          <p>
            Arquivos de até 5 MB ficam disponíveis para estudo offline dentro da
            sua rota.
          </p>
          <label>
            Título do resumo
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Ex.: Mapa mental — Organização do Estado"
            />
          </label>
          <label>
            Disciplina
            <select
              value={subjectId}
              onChange={e => setSubjectId(e.target.value)}
            >
              <option value="">Selecione uma disciplina</option>
              {subjectOptions.map(subject => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
          <label className="file-drop">
            <Upload size={18} />
            <span>
              {file ? file.name : "Escolha um PDF do seu dispositivo"}
              <small>PDF · até 5 MB</small>
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={e => setFile(e.target.files?.[0] || null)}
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button
            className="new-primary"
            onClick={sendFile}
            disabled={upload.isPending}
          >
            {upload.isPending ? "Enviando resumo..." : "Salvar na biblioteca"}{" "}
            <ArrowUpRight size={15} />
          </button>
        </section>
        <section className="materials-list">
          <div className="section-head">
            <div>
              <span className="new-kicker">MEUS ARQUIVOS</span>
              <h3>Revisão feita sob medida.</h3>
            </div>
            <span className="material-count">
              {materials.data?.length || 0} PDFs
            </span>
          </div>
          {materials.data?.length ? (
            materials.data.map(material => (
              <a
                className="material-row"
                href={material.fileUrl}
                target="_blank"
                rel="noreferrer"
                key={material.id}
              >
                <span className="material-icon">
                  <FileText size={17} />
                </span>
                <span>
                  <b>{material.title}</b>
                  <small>
                    {material.subject || "Disciplina"} ·{" "}
                    {(material.fileSize / 1024 / 1024).toFixed(1)} MB
                  </small>
                </span>
                <ArrowUpRight size={15} />
              </a>
            ))
          ) : (
            <div className="materials-empty">
              <FileText size={22} />
              <b>Sua biblioteca começa aqui.</b>
              <p>
                Envie o primeiro resumo para encontrá-lo junto da disciplina
                correspondente.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
function AdaptivePlanView({ layer }: { layer: LearningLayer }) {
  const tutor = trpc.tutor.ask.useMutation();
  const attempts = trpc.attempts.list.useQuery({ layer });
  const average = attempts.data?.length
    ? Math.round(
        attempts.data.reduce(
          (sum, item) => sum + (item.correct / item.total) * 100,
          0
        ) / attempts.data.length
      )
    : 0;
  const [plan, setPlan] = useState<string[]>(
    layer === "180"
      ? [
          "Fundamentos de Direito Constitucional · 25 min",
          "Português essencial · 25 min",
          "Revisão da semana · 15 min",
        ]
      : layer === "trivia"
        ? [
            "Sprint de 15 questões · Constitucional",
            "Desafio de Português · 15 min",
            "Simulado relâmpago · 25 min",
          ]
        : [
            "Revisar Direito Constitucional · 25 min",
            "Resolver 15 questões de Português",
            "Simulado misto · 40 min",
          ]
  );
  const generate = async () => {
    try {
      const result = await tutor.mutateAsync({
        question: `Estou na camada ${layer}. Com base no meu aproveitamento médio de ${average}%, crie um plano de estudos adaptativo para os próximos 7 dias, priorizando as atividades adequadas a esta camada.`,
      });
      setPlan([
        result.answer,
        "Revisão espaçada das questões erradas",
        "Simulado de consolidação · 40 min",
      ]);
    } catch {
      setPlan([
        "Reforçar Direito Constitucional · 25 min",
        "Resolver 15 questões da disciplina mais fraca",
        "Simulado misto e revisão dos erros",
      ]);
    }
  };
  return (
    <div className="new-page">
      <Header
        kicker="PLANO ADAPTATIVO COM IA"
        title="Seu plano acompanha sua evolução."
        description="A IA reorganiza a próxima semana a partir do que seus simulados revelam."
        action={
          <Button className="new-primary" onClick={generate}>
            <Sparkles size={16} /> Recalcular plano
          </Button>
        }
      />
      <div className="adaptive-hero">
        <span className="route-label">
          <span /> LEITURA DO SEU DESEMPENHO
        </span>
        <h2>
          Você está forte em Português. O próximo ganho está em Constitucional.
        </h2>
        <p>
          Seu plano foi ajustado para equilibrar revisão, prática e um simulado
          de consolidação.
        </p>
      </div>
      <div className="plan-list">
        {plan.map((item, i) => (
          <div key={i}>
            <span>0{i + 1}</span>
            <b>{item}</b>
            <small>
              {i === 2 ? "sexta · 40 min" : "próxima sessão · 25 min"}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}
async function generateShareCard(
  kind: "result" | "progress",
  payload: {
    score: number;
    correct: number;
    total: number;
    title: string;
    minutes: number;
    streak: number;
  },
  format: "story" | "linkedin" | "whatsapp" | "twitter",
  theme:
    | "editorial"
    | "celebratory"
    | "minimal"
    | "achievement"
    | "ranking"
    | "seasonal",
  customMessage: string,
  primaryColor: string,
  accentColor: string
) {
  const dimensions =
    format === "story" || format === "whatsapp"
      ? { width: 1080, height: 1920 }
      : format === "twitter"
        ? { width: 1600, height: 900 }
        : { width: 1200, height: 627 };
  const canvas = document.createElement("canvas");
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");
  const isVertical = dimensions.height > dimensions.width;
  const left = isVertical ? 92 : 82;
  const top = isVertical ? 120 : 78;
  const palette =
    theme === "celebratory"
      ? {
          start: primaryColor,
          end: accentColor,
          ink: "#fff",
          soft: "#f5ca82",
          accent: accentColor,
        }
      : theme === "achievement"
        ? {
            start: "#4b2b5e",
            end: "#d36b52",
            ink: "#fff",
            soft: "#f7dba6",
            accent: "#f0bd63",
          }
        : theme === "ranking"
          ? {
              start: "#203f5c",
              end: "#5c8fb1",
              ink: "#fff",
              soft: "#d5e8f1",
              accent: "#f0bd63",
            }
          : theme === "seasonal"
            ? {
                start: "#6c3246",
                end: "#db7057",
                ink: "#fff",
                soft: "#ffe0b9",
                accent: "#f4b35f",
              }
            : theme === "minimal"
              ? {
                  start: "#f7f4ed",
                  end: "#eee9dc",
                  ink: primaryColor,
                  soft: "#68766f",
                  accent: accentColor,
                }
              : {
                  start: primaryColor,
                  end: accentColor,
                  ink: "#fff",
                  soft: "#c8ddd5",
                  accent: "#e6b36c",
                };
  const gradient = ctx.createLinearGradient(
    0,
    0,
    dimensions.width,
    dimensions.height
  );
  gradient.addColorStop(0, palette.start);
  gradient.addColorStop(1, palette.end);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, dimensions.width, dimensions.height);
  ctx.globalAlpha = theme === "minimal" ? 0.08 : 0.2;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2;
  [180, 390, 640].forEach((radius, index) => {
    ctx.beginPath();
    ctx.arc(
      dimensions.width - 40 - index * 100,
      40 + index * 170,
      radius * (isVertical ? 1.55 : 1),
      0,
      Math.PI * 2
    );
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#db7057";
  ctx.beginPath();
  ctx.arc(left + 28, top, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "700 25px Arial";
  ctx.fillText("α", left + 19, top + 9);
  ctx.font = "700 26px Arial";
  ctx.fillText("Trivia", left + 71, top + 5);
  ctx.fillStyle = palette.soft;
  ctx.font = "600 13px Arial";
  ctx.fillText("uma via para cada conquista", left + 72, top + 29);
  const sectionY = isVertical ? 390 : 168;
  ctx.fillStyle = palette.accent;
  ctx.font = "700 18px Arial";
  ctx.fillText(
    kind === "result" ? "RESULTADO DO SIMULADO" : "PROGRESSO SEMANAL",
    left,
    sectionY
  );
  ctx.fillStyle = palette.ink;
  ctx.font = `700 ${isVertical ? 72 : 62}px Georgia`;
  ctx.fillText(
    kind === "result"
      ? `${payload.score}% de acerto`
      : `${payload.streak} dias de consistência`,
    left,
    sectionY + (isVertical ? 130 : 102)
  );
  ctx.font = `400 ${isVertical ? 30 : 28}px Arial`;
  ctx.fillStyle = palette.soft;
  ctx.fillText(
    kind === "result"
      ? payload.title
      : "Minha rota de aprovação está avançando.",
    left + 2,
    sectionY + (isVertical ? 190 : 154)
  );
  ctx.font = `700 ${isVertical ? 34 : 30}px Arial`;
  ctx.fillStyle = palette.ink;
  if (kind === "result") {
    ctx.fillText(
      `${payload.correct}/${payload.total} questões`,
      left,
      sectionY + (isVertical ? 310 : 232)
    );
    ctx.fillText(
      `${payload.minutes} min de foco`,
      left,
      sectionY + (isVertical ? 370 : 282)
    );
  } else
    ctx.fillText(
      "A consistência vence a ansiedade.",
      left,
      sectionY + (isVertical ? 310 : 232)
    );
  if (customMessage.trim()) {
    ctx.font = `italic ${isVertical ? 29 : 25}px Georgia`;
    ctx.fillStyle = palette.ink;
    const words = customMessage.trim().split(/\s+/);
    let line = "";
    let y = sectionY + (isVertical ? 500 : 370);
    const max = isVertical ? 850 : 900;
    for (const word of words) {
      const test = `${line} ${word}`.trim();
      if (ctx.measureText(test).width > max) {
        ctx.fillText(line, left, y);
        line = word;
        y += isVertical ? 42 : 36;
      } else line = test;
    }
    if (line) ctx.fillText(line, left, y);
  }
  if (theme === "celebratory") {
    ctx.fillStyle = palette.accent;
    [0, 1, 2, 3, 4, 5].forEach(i => {
      ctx.beginPath();
      ctx.arc(
        left + 20 + i * 150,
        sectionY - 70 + (i % 2) * 30,
        5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    });
  }
  const badgeY = isVertical ? dimensions.height - 250 : dimensions.height - 105;
  ctx.fillStyle = theme === "minimal" ? palette.accent : "#db7057";
  ctx.beginPath();
  ctx.roundRect(left, badgeY, 190, 54, 27);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "700 17px Arial";
  ctx.fillText("#TRIVIA", left + 32, badgeY + 34);
  ctx.fillStyle = palette.soft;
  ctx.font = "400 18px Arial";
  ctx.fillText("Estude com direção · Trivia", left, dimensions.height - 48);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      blob =>
        blob
          ? resolve(blob)
          : reject(new Error("Não foi possível gerar a imagem")),
      "image/png"
    )
  );
}

function FeedPost({
  post,
  user,
  reactPost,
}: {
  post: any;
  user: any;
  reactPost: any;
}) {
  const comments = trpc.shareCards.comments.useQuery({ postId: post.id });
  const add = trpc.shareCards.comment.useMutation({
    onSuccess: () => {
      comments.refetch();
      setDraft("");
      setReplyTo(undefined);
    },
  });
  const report = trpc.shareCards.report.useMutation({
    onSuccess: () => setReported(true),
  });
  const [draft, setDraft] = useState("");
  const [show, setShow] = useState(false);
  const [replyTo, setReplyTo] = useState<number>();
  const [reported, setReported] = useState(false);
  return (
    <article>
      <img src={post.imageData} alt={`Card público de ${post.title}`} />
      <div>
        <b>{post.title}</b>
        <small>
          {post.score}% de acerto · {post.streak} dias
        </small>
        <div className="feed-actions">
          <button
            onClick={() =>
              user
                ? reactPost.mutate({ postId: post.id, type: "like" })
                : openLmsLogin()
            }
          >
            ♥ {post.likes}
          </button>
          <button
            onClick={() =>
              user
                ? reactPost.mutate({ postId: post.id, type: "celebrate" })
                : openLmsLogin()
            }
          >
            ✦ {post.celebrates}
          </button>
          <button onClick={() => setShow(!show)}>
            <MessageSquare size={12} /> {comments.data?.length || 0}
          </button>
          <button
            onClick={() =>
              user
                ? report.mutate({
                    postId: post.id,
                    reason: "Conteúdo inadequado",
                  })
                : openLmsLogin()
            }
          >
            <Flag size={12} /> {reported ? "Enviada" : "Denunciar"}
          </button>
        </div>
        {show && (
          <div className="feed-comments">
            {comments.data?.map(item => (
              <div
                className={`feed-comment ${item.parentId ? "nested" : ""}`}
                key={item.id}
              >
                <p>
                  <b>{item.author || "Aluno"}</b>
                  {item.body}
                </p>
                {user && (
                  <button
                    className="reply-link"
                    onClick={() => {
                      setReplyTo(item.id);
                      setDraft(`@${(item.author || "aluno").split(" ")[0]} `);
                    }}
                  >
                    Responder
                  </button>
                )}
              </div>
            ))}
            {user ? (
              <div className="feed-comment-form">
                <input
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  placeholder={
                    replyTo
                      ? "Responder com @menção..."
                      : "Comente com @nome para mencionar"
                  }
                />
                <button
                  disabled={draft.trim().length < 2}
                  onClick={() =>
                    add.mutate({
                      postId: post.id,
                      parentId: replyTo,
                      body: draft.trim(),
                    })
                  }
                >
                  <Send size={13} />
                </button>
              </div>
            ) : (
              <small>Entre na conta para comentar.</small>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
function FrappeSyncPanel() {
  const status = trpc.frappeLms.status.useQuery();
  const preview = trpc.frappeLms.preview.useQuery(
    { maxCourses: 10 },
    { enabled: false }
  );
  const sync = trpc.frappeLms.syncTrivia.useMutation();
  return (
    <section className="moderation-panel frappe-sync-panel">
      <div className="section-head">
        <div>
          <span className="new-kicker">ALIMENTADOR MASTER · KODOO.ONLINE</span>
          <h3>Frappe LMS & Trivia Sync</h3>
        </div>
        <span>{status.data?.configured ? "Conectado" : "Não configurado"}</span>
      </div>
      <p>
        {status.data?.message || "Verificando o conector seguro do servidor…"}
      </p>
      <div className="frappe-sync-actions">
        <Button
          className="paper-button"
          disabled={!status.data?.configured || preview.isFetching}
          onClick={() => preview.refetch()}
        >
          {preview.isFetching ? "Consultando…" : "Pré-visualizar acervo"}
        </Button>
        <Button
          className="new-primary"
          disabled={!status.data?.configured || sync.isPending}
          onClick={() => sync.mutate({ maxCourses: 30 })}
        >
          {sync.isPending ? "Sincronizando…" : "Sincronizar de kodoo.online"}
        </Button>
        {status.data?.studioUrl && (
          <a
            className="paper-button"
            href={status.data.studioUrl}
            target="_blank"
            rel="noreferrer"
          >
            Abrir kodoo.online <ExternalLink size={14} />
          </a>
        )}
      </div>
      {preview.data && (
        <p className="admin-success">
          Prévia: {preview.data.courses} cursos, {preview.data.modules} módulos,{" "}
          {preview.data.questions ?? 0} questões e {preview.data.materials ?? 0}{" "}
          materiais encontrados.
        </p>
      )}
      {sync.data && (
        <p className="admin-success">
          Sincronizado: {sync.data.tracksCreated} trilhas,{" "}
          {sync.data.modulesCreated} módulos, {sync.data.questionsCreated}{" "}
          questões e {sync.data.materialsCreated ?? 0} materiais novos.
        </p>
      )}
    </section>
  );
}

function ProfessorDashboardView({ onChange }: { onChange: (v: View) => void }) {
  const overview = trpc.professor.overview.useQuery();
  const bridge = trpc.professor.kodooBridge.useQuery();
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const materialsQuery = trpc.professor.materials.useQuery({});
  const syncKodoo = trpc.professor.syncFromKodoo.useMutation({
    onSuccess: () => {
      overview.refetch();
      bridge.refetch();
      materialsQuery.refetch();
    },
  });
  const publishMaterial = trpc.professor.publishMaterial.useMutation({
    onSuccess: () => {
      materialsQuery.refetch();
      overview.refetch();
      bridge.refetch();
      setMatTitle("");
      setMatDesc("");
      setMatUrl("");
      setMatPinned(false);
    },
  });
  const removeMaterial = trpc.professor.removeMaterial.useMutation({
    onSuccess: () => {
      materialsQuery.refetch();
      overview.refetch();
      bridge.refetch();
    },
  });
  const pinComment = trpc.professor.pinComment.useMutation({
    onSuccess: () => overview.refetch(),
  });

  const [matTitle, setMatTitle] = useState("");
  const [matDesc, setMatDesc] = useState("");
  const [matKind, setMatKind] = useState<
    "apostila" | "resumo" | "aviso" | "video"
  >("apostila");
  const [matLayer, setMatLayer] = useState<LearningLayer>("trivia");
  const [matSubjectId, setMatSubjectId] = useState("");
  const [matUrl, setMatUrl] = useState("");
  const [matPinned, setMatPinned] = useState(false);

  const stats = overview.data;
  const studioUrl =
    bridge.data?.studioUrl || "https://kodoo.online/app/concursos";
  const canSubmitMat =
    matTitle.trim().length >= 3 &&
    matDesc.trim().length >= 3 &&
    !publishMaterial.isPending;

  const handlePublishMaterial = () => {
    if (!canSubmitMat) return;
    publishMaterial.mutate({
      title: matTitle.trim(),
      description: matDesc.trim(),
      kind: matKind,
      layer: matLayer,
      subjectId: matSubjectId ? Number(matSubjectId) : undefined,
      contentUrl: matUrl.trim() ? matUrl.trim() : undefined,
      pinned: matPinned,
    });
  };

  return (
    <div className="new-page">
      <Header
        kicker="ACESSO EXCLUSIVO · PAINEL DO PROFESSOR"
        title={
          <>
            Acompanhe a turma e <em>oriente cada camada.</em>
          </>
        }
        description="Você mantém sua estação pessoal idêntica à dos alunos para vivenciar a plataforma, somada a este painel exclusivo de acompanhamento pedagógico e integração com kodoo.online."
        action={
          <div
            className="header-actions"
            style={{ display: "flex", gap: 10, flexWrap: "wrap" }}
          >
            <Button className="paper-button" onClick={() => onChange("home")}>
              <LayoutGrid size={15} /> Minha página pessoal
            </Button>
            <a
              className="new-primary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 16px",
                borderRadius: 999,
                textDecoration: "none",
              }}
              href={studioUrl}
              target="_blank"
              rel="noreferrer"
            >
              Estúdio kodoo.online <ExternalLink size={15} />
            </a>
          </div>
        }
      />

      {/* Ponte Editorial com kodoo.online */}
      <section className="moderation-panel frappe-sync-panel">
        <div className="section-head">
          <div>
            <span className="new-kicker">PONTE EDITORIAL · KODOO.ONLINE</span>
            <h3>Acervo sincronizado entre o backoffice e o Trivia</h3>
          </div>
          <span>
            {bridge.data?.configured
              ? "Conectado a kodoo.online"
              : "Aguardando credenciais"}
          </span>
        </div>
        <p>
          Cursos:{" "}
          <b>{bridge.data?.counts?.courses ?? stats?.catalog?.courses ?? 0}</b>{" "}
          · Módulos:{" "}
          <b>{bridge.data?.counts?.modules ?? stats?.catalog?.modules ?? 0}</b>{" "}
          · Questões aprovadas:{" "}
          <b>
            {bridge.data?.counts?.questions ?? stats?.catalog?.questions ?? 0}
          </b>{" "}
          · Materiais:{" "}
          <b>
            {bridge.data?.counts?.materials ?? stats?.catalog?.materials ?? 0}
          </b>
        </p>
        <div className="frappe-sync-actions">
          <Button
            className="new-primary"
            disabled={!bridge.data?.configured || syncKodoo.isPending}
            onClick={() =>
              syncKodoo.mutate({ maxCourses: 40, maxQuestions: 1500 })
            }
          >
            {syncKodoo.isPending
              ? "Sincronizando acervo…"
              : "Sincronizar questões, cursos e materiais"}
          </Button>
          <a
            className="paper-button"
            href={studioUrl}
            target="_blank"
            rel="noreferrer"
          >
            Alimentar questões e cursos em kodoo.online{" "}
            <ExternalLink size={14} />
          </a>
        </div>
        {syncKodoo.data && (
          <p className="admin-success">
            Sincronização concluída: +{syncKodoo.data.tracksCreated} cursos, +
            {syncKodoo.data.modulesCreated} módulos, +
            {syncKodoo.data.questionsCreated} questões e +
            {syncKodoo.data.materialsCreated ?? 0} materiais.
          </p>
        )}
        {syncKodoo.error && (
          <p className="form-error">{syncKodoo.error.message}</p>
        )}
      </section>

      {/* KPIs da Turma */}
      <div className="stats-summary">
        <div>
          <small>ALUNOS NA PLATAFORMA</small>
          <b>{stats?.totalStudents ?? 0}</b>
          <span>{stats?.activeStudents7d ?? 0} ativos nos últimos 7 dias</span>
        </div>
        <div>
          <small>APROVEITAMENTO DA TURMA</small>
          <b>{stats?.totalAttempts ? `${stats.averageAccuracy}%` : "—"}</b>
          <span>em {stats?.totalAttempts ?? 0} simulados realizados</span>
        </div>
        <div>
          <small>PRONTIDÃO POR CAMADA</small>
          <b>
            {stats?.layerReadiness?.trivia ?? 0}% ·{" "}
            {stats?.layerReadiness?.["180"] ?? 0}% ·{" "}
            {stats?.layerReadiness?.["360"] ?? 0}%
          </b>
          <span>Trivia (Base) · 180 (Prática) · 360 (Aprovação)</span>
        </div>
      </div>

      {/* Desempenho por Disciplina & Radar de Questões Críticas */}
      <div className="stats-grid">
        <section className="stats-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">TERMÔMETRO POR DISCIPLINA</span>
              <h3>Onde a turma precisa de reforço.</h3>
            </div>
            <span className="period-chip">Menor acerto primeiro</span>
          </div>
          <div className="subject-bars">
            {(stats?.subjectPerformance?.length
              ? stats.subjectPerformance
              : [
                  {
                    name: "Aguardando tentativas dos alunos",
                    accuracy: 0,
                    totalQuestions: 0,
                  },
                ]
            ).map((item, index) => (
              <div key={item.name}>
                <div>
                  <span>{item.name}</span>
                  <b>{item.totalQuestions ? `${item.accuracy}%` : "—"}</b>
                </div>
                <div
                  className={`subject-track ${index % 2 ? "green" : "coral"}`}
                >
                  <i style={{ width: `${item.accuracy}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="stats-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">RADAR PEDAGÓGICO</span>
              <h3>Questões e tópicos mais errados.</h3>
            </div>
            <Button
              className="paper-button"
              onClick={() => onChange("questions")}
            >
              Abrir questões <ArrowUpRight size={14} />
            </Button>
          </div>
          {stats?.hardestQuestions?.length ? (
            <div className="attempts-table">
              {stats.hardestQuestions.map(q => (
                <div className="attempt-line" key={q.id}>
                  <span>
                    <b>{q.topic}</b> · {q.subject} ({q.board})
                  </span>
                  <b>{q.errors} erros</b>
                  <small>{q.difficulty}</small>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: "var(--muted-foreground)", fontSize: 14 }}>
              Assim que os alunos concluírem simulados, os pontos de maior erro
              aparecerão aqui para orientar revisões.
            </p>
          )}
        </section>
      </div>

      {/* Publicação de Materiais/Avisos pelo Professor & Dúvidas Recentes */}
      <div className="admin-layout" style={{ marginTop: 24 }}>
        <section className="admin-import-panel">
          <span className="new-kicker">PUBLICAR PARA OS ALUNOS</span>
          <h3>Novo material, apostila ou orientação</h3>
          <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
            <input
              value={matTitle}
              onChange={e => setMatTitle(e.target.value)}
              placeholder="Título (ex.: Caderno comentado — Controle Externo)"
            />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 8,
              }}
            >
              <select
                value={matKind}
                onChange={e => setMatKind(e.target.value as typeof matKind)}
              >
                <option value="apostila">Apostila</option>
                <option value="resumo">Resumo</option>
                <option value="aviso">Aviso pedagógico</option>
                <option value="video">Vídeo / Aula</option>
              </select>
              <select
                value={matLayer}
                onChange={e => setMatLayer(e.target.value as LearningLayer)}
              >
                <option value="trivia">Camada Trivia</option>
                <option value="180">Camada 180</option>
                <option value="360">Camada 360</option>
              </select>
              <select
                value={matSubjectId}
                onChange={e => setMatSubjectId(e.target.value)}
              >
                <option value="">Todas as disciplinas</option>
                {(subjectsQuery.data || []).map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={matUrl}
              onChange={e => setMatUrl(e.target.value)}
              placeholder="Link opcional do PDF ou aula (https://...)"
            />
            <textarea
              className="admin-payload"
              style={{ minHeight: 90 }}
              value={matDesc}
              onChange={e => setMatDesc(e.target.value)}
              placeholder="Orientação de estudo ou resumo que aparecerá na biblioteca dos alunos..."
            />
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 13,
              }}
            >
              <input
                type="checkbox"
                checked={matPinned}
                onChange={e => setMatPinned(e.target.checked)}
              />
              Destacar no topo da biblioteca dos alunos
            </label>
            <Button
              className="new-primary"
              disabled={!canSubmitMat}
              onClick={handlePublishMaterial}
            >
              {publishMaterial.isPending
                ? "Publicando…"
                : "Publicar para a turma"}
            </Button>
          </div>
        </section>

        <aside className="admin-preview">
          <span className="new-kicker">
            MATERIAIS PUBLICADOS ({materialsQuery.data?.length || 0})
          </span>
          {materialsQuery.data?.length ? (
            <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
              {materialsQuery.data.slice(0, 6).map((item: any) => (
                <div
                  key={item.id}
                  className="report-row"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <div>
                    <b>
                      {item.title}
                      {item.pinned ? " ★" : ""}
                    </b>
                    <small style={{ display: "block" }}>
                      {item.subjectName || "Geral"} ·{" "}
                      {String(item.layer).toUpperCase()} ·{" "}
                      {item.source === "frappe-lms"
                        ? "kodoo.online"
                        : item.authorName || "Professor"}
                    </small>
                  </div>
                  <button
                    className="danger-action"
                    onClick={() => removeMaterial.mutate({ id: item.id })}
                    title="Remover material"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p>
              Publique uma orientação aqui ou sincronize apostilas aprovadas do
              kodoo.online.
            </p>
          )}
        </aside>
      </div>

      {/* Últimas interações dos alunos em questões */}
      <section className="moderation-panel" style={{ marginTop: 24 }}>
        <div className="section-head">
          <div>
            <span className="new-kicker">INTERAÇÃO NAS QUESTÕES</span>
            <h3>Comentários e dúvidas recentes</h3>
          </div>
          <Button
            className="paper-button"
            onClick={() => onChange("community")}
          >
            Ir para Comunidade <ArrowUpRight size={14} />
          </Button>
        </div>
        {stats?.recentStudentComments?.length ? (
          stats.recentStudentComments.map(c => (
            <article className="report-row" key={c.id}>
              <div>
                <b>
                  {c.author} · {c.topic} {c.isPinned ? "★ Fixado" : ""}
                </b>
                <p>{c.body}</p>
              </div>
              <div className="gallery-actions">
                <button
                  onClick={() =>
                    pinComment.mutate({ commentId: c.id, pinned: !c.isPinned })
                  }
                >
                  <Pin size={13} /> {c.isPinned ? "Desafixar" : "Fixar"}
                </button>
                <button onClick={() => onChange("questions")}>
                  Ver questão
                </button>
              </div>
            </article>
          ))
        ) : (
          <div className="gallery-empty">
            <p>Nenhum comentário registrado nas questões ainda.</p>
          </div>
        )}
      </section>
    </div>
  );
}
function AdminView() {
  const [format, setFormat] = useState<"json" | "yaml">("json");
  const [payload, setPayload] = useState("");
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<any>(null);
  const [status, setStatus] = useState<
    "all" | "pending" | "reviewed" | "removed" | "dismissed"
  >("pending");
  const [reason, setReason] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const reportInput = useMemo(
    () => ({
      status: status === "all" ? undefined : status,
      reason: reason || undefined,
      from: from ? new Date(`${from}T00:00:00`) : undefined,
      to: to ? new Date(`${to}T23:59:59`) : undefined,
    }),
    [status, reason, from, to]
  );
  const importContent = trpc.content.import.useMutation();
  const reports = trpc.moderation.reports.useQuery(reportInput);
  const review = trpc.moderation.review.useMutation({
    onSuccess: () => reports.refetch(),
  });
  const permissions = trpc.adminAccess.list.useQuery();
  const updatePermission = trpc.adminAccess.update.useMutation({
    onSuccess: () => permissions.refetch(),
  });
  const inspect = (text: string, next = format) => {
    setPayload(text);
    setFormat(next);
    try {
      const d = next === "json" ? JSON.parse(text) : null;
      setPreview(
        d
          ? {
              subjects: (d.subjects || []).length,
              tracks: (d.tracks || d.courses || []).length,
              questions: (d.questions || []).length,
            }
          : { yaml: true }
      );
    } catch {
      setPreview(null);
    }
  };
  const pick = (file: File) => {
    const next = /\.ya?ml$/i.test(file.name) ? "yaml" : "json";
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => inspect(String(reader.result || ""), next);
    reader.readAsText(file);
  };
  return (
    <div className="new-page">
      <Header
        kicker="ADMINISTRAÇÃO · ACERVO"
        title={
          <>
            Administre com <em>permissão e contexto.</em>
          </>
        }
        description="Importe conteúdo, controle capacidades da equipe e revise denúncias com filtros precisos."
      />
      <FrappeSyncPanel />
      <div className="admin-layout">
        <section className="admin-import-panel">
          <span className="new-kicker">IMPORTAÇÃO</span>
          <label className="admin-dropzone">
            <Upload size={22} />
            <b>{fileName || "Selecione JSON ou YAML"}</b>
            <small>Até 7 MB · clique ou arraste um arquivo</small>
            <input
              type="file"
              accept=".json,.yaml,.yml"
              onChange={e => e.target.files?.[0] && pick(e.target.files[0])}
            />
          </label>
          <div className="admin-format">
            <button
              className={format === "json" ? "selected" : ""}
              onClick={() => setFormat("json")}
            >
              JSON
            </button>
            <button
              className={format === "yaml" ? "selected" : ""}
              onClick={() => setFormat("yaml")}
            >
              YAML
            </button>
          </div>
          <textarea
            className="admin-payload"
            value={payload}
            onChange={e => inspect(e.target.value)}
            placeholder="Cole o conteúdo aqui para pré-visualizar..."
          />
          <Button
            className="new-primary"
            disabled={!payload || importContent.isPending}
            onClick={() => importContent.mutate({ format, payload })}
          >
            {importContent.isPending ? "Importando..." : "Importar conteúdo"}
          </Button>
          {importContent.data && (
            <p className="admin-success">
              Importado: {importContent.data.questionsCreated} questões,{" "}
              {importContent.data.modulesCreated} módulos e{" "}
              {importContent.data.tracksCreated} trilhas.
            </p>
          )}
        </section>
        <aside className="admin-preview">
          <span className="new-kicker">PRÉ-VISUALIZAÇÃO</span>
          <h2>{preview ? "Conteúdo reconhecido" : "Aguardando arquivo"}</h2>
          {preview ? (
            <div className="admin-metrics">
              <b>
                {preview.subjects ?? "—"}
                <small>disciplinas</small>
              </b>
              <b>
                {preview.tracks ?? "—"}
                <small>trilhas/cursos</small>
              </b>
              <b>
                {preview.questions ?? "—"}
                <small>questões</small>
              </b>
            </div>
          ) : (
            <p>O resumo do catálogo aparecerá aqui antes da importação.</p>
          )}
        </aside>
      </div>
      <section className="moderation-panel">
        <div className="section-head">
          <div>
            <span className="new-kicker">MODERAÇÃO</span>
            <h3>Fila de denúncias</h3>
          </div>
          <span>{reports.data?.length || 0} resultados</span>
        </div>
        <div className="moderation-filters">
          <select
            value={status}
            onChange={e => setStatus(e.target.value as typeof status)}
          >
            <option value="pending">Pendentes</option>
            <option value="reviewed">Revisadas</option>
            <option value="dismissed">Arquivadas</option>
            <option value="removed">Removidas</option>
            <option value="all">Todos os status</option>
          </select>
          <input
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Buscar motivo..."
          />
          <input
            type="date"
            value={from}
            onChange={e => setFrom(e.target.value)}
          />
          <input type="date" value={to} onChange={e => setTo(e.target.value)} />
        </div>
        {reports.data?.length ? (
          reports.data.map(item => (
            <article className="report-row" key={item.id}>
              <div>
                <b>{item.title}</b>
                <p>{item.reason}</p>
                <small>
                  {item.status} ·{" "}
                  {new Date(item.createdAt).toLocaleDateString("pt-BR")}
                </small>
              </div>
              {item.status === "pending" && (
                <div className="gallery-actions">
                  <button
                    onClick={() =>
                      review.mutate({
                        reportId: item.id,
                        decision: "dismissed",
                      })
                    }
                  >
                    Arquivar
                  </button>
                  <button
                    className="danger-action"
                    onClick={() =>
                      review.mutate({ reportId: item.id, decision: "removed" })
                    }
                  >
                    Remover card
                  </button>
                </div>
              )}
            </article>
          ))
        ) : (
          <div className="gallery-empty">
            <p>Nenhuma denúncia corresponde aos filtros.</p>
          </div>
        )}
      </section>
      <section className="moderation-panel">
        <div className="section-head">
          <div>
            <span className="new-kicker">ACESSO DA EQUIPE</span>
            <h3>Permissões granulares</h3>
          </div>
          <span>Importação · moderação</span>
        </div>
        {permissions.data?.length ? (
          permissions.data.map(item => (
            <div className="permission-row" key={item.userId}>
              <div>
                <b>{item.name || item.email || `Usuário ${item.userId}`}</b>
                <small>{item.email || ""}</small>
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={item.canImportContent === 1}
                  onChange={e =>
                    updatePermission.mutate({
                      userId: item.userId,
                      canImportContent: e.target.checked,
                      canModerateFeed: item.canModerateFeed === 1,
                    })
                  }
                />{" "}
                importar
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={item.canModerateFeed === 1}
                  onChange={e =>
                    updatePermission.mutate({
                      userId: item.userId,
                      canImportContent: item.canImportContent === 1,
                      canModerateFeed: e.target.checked,
                    })
                  }
                />{" "}
                moderar
              </label>
            </div>
          ))
        ) : (
          <p className="gallery-empty">
            Nenhum override cadastrado. Administradores sem override possuem as
            duas capacidades.
          </p>
        )}
      </section>
    </div>
  );
}
function ShareView() {
  type Format = "story" | "linkedin" | "whatsapp" | "twitter";
  type Theme =
    | "editorial"
    | "celebratory"
    | "minimal"
    | "achievement"
    | "ranking"
    | "seasonal";
  type GalleryItem = {
    id: number | string;
    imageData: string;
    format: Format;
    theme: Theme;
    primaryColor: string;
    accentColor: string;
    customMessage: string;
    createdAt: string | Date;
    title: string;
    score?: number;
    correct?: number;
    total?: number;
    streak?: number;
  };
  const { user } = useAuth();
  const gamification = trpc.gamification.me.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const attempts = trpc.attempts.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const cardsQuery = trpc.shareCards.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const feedQuery = trpc.shareCards.feed.useQuery();
  const publishPost = trpc.shareCards.publish.useMutation({
    onSuccess: () => feedQuery.refetch(),
  });
  const reactPost = trpc.shareCards.react.useMutation({
    onSuccess: () => feedQuery.refetch(),
  });
  const createCard = trpc.shareCards.create.useMutation({
    onSuccess: () => cardsQuery.refetch(),
  });
  const updateCard = trpc.shareCards.update.useMutation({
    onSuccess: () => {
      cardsQuery.refetch();
      setEditingId(null);
      setCopied("updated");
      window.setTimeout(() => setCopied(""), 2200);
    },
  });
  const duplicateCard = trpc.shareCards.duplicate.useMutation({
    onSuccess: () => {
      cardsQuery.refetch();
      setCopied("duplicated");
      window.setTimeout(() => setCopied(""), 2200);
    },
  });
  const removeCard = trpc.shareCards.remove.useMutation({
    onSuccess: () => cardsQuery.refetch(),
  });
  const [copied, setCopied] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [format, setFormat] = useState<Format>("linkedin");
  const [theme, setTheme] = useState<Theme>("editorial");
  const [customMessage, setCustomMessage] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#153d38");
  const [accentColor, setAccentColor] = useState("#2d6258");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filterFormat, setFilterFormat] = useState<Format | "all">("all");
  const [filterTheme, setFilterTheme] = useState<Theme | "all">("all");
  const [filterPeriod, setFilterPeriod] = useState<"all" | "7" | "30" | "90">(
    "all"
  );
  const [localGallery, setLocalGallery] = useState<GalleryItem[]>(() => {
    try {
      return readStoredJson<GalleryItem[]>(STORAGE_KEYS.shareGallery, []);
    } catch {
      return [];
    }
  });
  const streak = gamification.data?.profile?.streakDays || 0;
  const latest = attempts.data?.[0];
  const payload = {
    score: latest ? Math.round((latest.correct / latest.total) * 100) : 0,
    correct: latest?.correct || 0,
    total: latest?.total || 0,
    title: latest?.title || "Faça seu primeiro simulado",
    minutes: latest?.minutes || 0,
    streak,
  };
  const resultText = latest
    ? `Consegui ${latest.correct}/${latest.total} (${Math.round((latest.correct / latest.total) * 100)}%) no simulado \"${latest.title}\" pela Trivia.`
    : "Estou me preparando para concursos públicos com a Trivia.";
  const progressText = `Completei ${streak} dias de consistência na minha rota de aprovação com a Trivia.`;
  const gallery: GalleryItem[] = user
    ? ((cardsQuery.data || []) as GalleryItem[])
    : localGallery;
  const filteredGallery = gallery.filter(item => {
    const age = (Date.now() - new Date(item.createdAt).getTime()) / 86400000;
    return (
      (filterFormat === "all" || item.format === filterFormat) &&
      (filterTheme === "all" || item.theme === filterTheme) &&
      (filterPeriod === "all" || age <= Number(filterPeriod))
    );
  });
  useEffect(() => {
    let active = true;
    setImageUrl("");
    generateShareCard(
      "result",
      payload,
      format,
      theme,
      customMessage,
      primaryColor,
      accentColor
    )
      .then(blob => {
        if (!active) return;
        setImageBlob(blob);
        setImageUrl(URL.createObjectURL(blob));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [
    latest?.id,
    streak,
    format,
    theme,
    customMessage,
    primaryColor,
    accentColor,
  ]);
  useEffect(() => {
    if (!user || cardsQuery.isLoading || !localGallery.length) return;
    let cancelled = false;
    const migrate = async () => {
      for (const item of localGallery) {
        const imageData = item.imageData || (item as any).url;
        if (!imageData) continue;
        await createCard.mutateAsync({
          title: item.title || "Meu progresso",
          format: item.format,
          theme: item.theme,
          primaryColor: item.primaryColor || "#153d38",
          accentColor: item.accentColor || "#2d6258",
          customMessage: item.customMessage || "",
          score: item.score || 0,
          correct: item.correct || 0,
          total: item.total || 0,
          streak: item.streak || 0,
          imageData,
        });
      }
      if (!cancelled) {
        setLocalGallery([]);
        clearStored(STORAGE_KEYS.shareGallery);
        setCopied("migrated");
        window.setTimeout(() => setCopied(""), 2400);
      }
    };
    migrate().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user?.id, cardsQuery.isLoading]);
  const formatLabel =
    format === "story"
      ? "Instagram Story"
      : format === "whatsapp"
        ? "WhatsApp Status"
        : format === "twitter"
          ? "X/Twitter"
          : "LinkedIn";
  const blobToData = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  const saveGallery = async () => {
    if (!imageBlob) return;
    const imageData = await blobToData(imageBlob);
    const input = {
      title: latest?.title || "Meu progresso",
      format,
      theme,
      primaryColor,
      accentColor,
      customMessage,
      score: payload.score,
      correct: payload.correct,
      total: payload.total,
      streak: payload.streak,
      imageData,
    };
    if (user) {
      if (editingId)
        updateCard.mutate({
          id: editingId,
          title: input.title,
          format: input.format,
          theme: input.theme,
          primaryColor,
          accentColor,
          customMessage,
          imageData,
        });
      else createCard.mutate(input);
    } else {
      const item: GalleryItem = {
        id: `${Date.now()}`,
        imageData,
        format,
        theme,
        primaryColor,
        accentColor,
        customMessage,
        createdAt: new Date().toISOString(),
        title: input.title,
        score: payload.score,
        correct: payload.correct,
        total: payload.total,
        streak: payload.streak,
      };
      const next = [item, ...localGallery].slice(0, 12);
      setLocalGallery(next);
      writeStored(STORAGE_KEYS.shareGallery, JSON.stringify(next));
      setCopied("saved");
      window.setTimeout(() => setCopied(""), 2200);
    }
  };
  const editCard = (item: GalleryItem) => {
    setEditingId(typeof item.id === "number" ? item.id : null);
    setFormat(item.format);
    setTheme(item.theme);
    setPrimaryColor(item.primaryColor);
    setAccentColor(item.accentColor);
    setCustomMessage(item.customMessage || "");
    setCopied("editing");
    window.setTimeout(() => setCopied(""), 1800);
  };
  const duplicate = (item: GalleryItem) => {
    if (user && typeof item.id === "number")
      duplicateCard.mutate({ id: item.id });
    else {
      const copy = {
        ...item,
        id: `${Date.now()}`,
        createdAt: new Date().toISOString(),
        title: `${item.title} · cópia`,
      };
      const next = [copy, ...localGallery].slice(0, 12);
      setLocalGallery(next);
      writeStored(STORAGE_KEYS.shareGallery, JSON.stringify(next));
      setCopied("duplicated");
      window.setTimeout(() => setCopied(""), 2200);
    }
  };
  const publish = (item: GalleryItem) => {
    if (user && typeof item.id === "number") {
      if (item.theme === "ranking" || item.theme === "achievement")
        publishPost.mutate({ id: item.id });
      else {
        setCopied("ranking-only");
        window.setTimeout(() => setCopied(""), 2200);
      }
    }
  };
  const remove = (item: GalleryItem) => {
    if (user && typeof item.id === "number") removeCard.mutate({ id: item.id });
    else {
      const next = localGallery.filter(card => card.id !== item.id);
      setLocalGallery(next);
      writeStored(STORAGE_KEYS.shareGallery, JSON.stringify(next));
    }
  };
  const shareText = async (kind: "result" | "progress") => {
    const text = kind === "result" ? resultText : progressText;
    if (navigator.share)
      await navigator.share({
        title:
          kind === "result"
            ? "Meu resultado na Trivia"
            : "Meu progresso na Trivia",
        text,
      });
    else {
      await navigator.clipboard?.writeText(text);
      setCopied(`${kind}-text`);
      window.setTimeout(() => setCopied(""), 2200);
    }
  };
  const shareImage = async () => {
    if (!imageBlob) return shareText("result");
    const file = new File([imageBlob], `resultado-Trivia-${format}.png`, {
      type: "image/png",
    });
    if (navigator.share && navigator.canShare?.({ files: [file] }))
      await navigator.share({
        title: "Meu resultado na Trivia",
        text: resultText,
        files: [file],
      });
    else {
      await navigator.clipboard?.writeText(resultText);
      setCopied("image-text");
      window.setTimeout(() => setCopied(""), 2200);
    }
  };
  return (
    <div className="new-page">
      <Header
        kicker="COMPARTILHE SUA EVOLUÇÃO"
        title="Faça seu progresso circular."
        description="Escolha o formato, o tema, as cores e sua mensagem para criar um card pronto para cada rede."
      />
      <div className="share-controls">
        <label>
          FORMATO
          <select
            value={format}
            onChange={e => {
              setEditingId(null);
              setFormat(e.target.value as Format);
            }}
          >
            <option value="linkedin">LinkedIn · horizontal</option>
            <option value="twitter">X/Twitter · paisagem</option>
            <option value="story">Instagram Story · vertical</option>
            <option value="whatsapp">WhatsApp Status · vertical</option>
          </select>
        </label>
        <label>
          TEMA
          <select
            value={theme}
            onChange={e => setTheme(e.target.value as Theme)}
          >
            <option value="editorial">Editorial · Trivia</option>
            <option value="celebratory">Comemorativo · conquista</option>
            <option value="achievement">Conquista especial · medalha</option>
            <option value="ranking">Ranking · destaque</option>
            <option value="seasonal">Sazonal · celebração</option>
            <option value="minimal">Minimalista · foco</option>
          </select>
        </label>
        <label className="color-control">
          COR PRINCIPAL
          <input
            type="color"
            value={primaryColor}
            onChange={e => setPrimaryColor(e.target.value)}
          />
        </label>
        <label className="color-control">
          COR DE DESTAQUE
          <input
            type="color"
            value={accentColor}
            onChange={e => setAccentColor(e.target.value)}
          />
        </label>
      </div>
      <div className="share-message-control">
        <label>
          SUA MENSAGEM <span>{customMessage.length}/120</span>
        </label>
        <textarea
          maxLength={120}
          value={customMessage}
          onChange={e => setCustomMessage(e.target.value)}
          placeholder="Ex.: Mais uma etapa vencida na minha rota!"
        />
      </div>
      <div className="share-grid">
        <div className="share-card share-result-card">
          <div
            className={`share-image-preview ${format === "story" || format === "whatsapp" ? "story-preview" : ""}`}
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={`Card ${formatLabel} do resultado do simulado`}
              />
            ) : (
              <div className="share-image-loading">Gerando seu card...</div>
            )}
          </div>
          <span className="route-label">
            <span /> {editingId ? "EDITANDO CARD" : "RESULTADO DO SIMULADO"} ·{" "}
            {formatLabel.toUpperCase()}
          </span>
          <h2>
            {latest
              ? `${latest.correct}/${latest.total} acertos`
              : "Seu próximo resultado"}
          </h2>
          <p>
            {latest
              ? `${latest.title} · ${latest.minutes} minutos registrados.`
              : "Faça um simulado para liberar um cartão de resultado real."}
          </p>
          <div className="share-actions">
            <Button className="new-primary" onClick={shareImage}>
              {copied === "image-text"
                ? "Mensagem copiada"
                : "Compartilhar imagem"}
            </Button>
            <Button className="paper-button" onClick={saveGallery}>
              {copied === "updated"
                ? "Card atualizado"
                : copied === "saved"
                  ? "Salvo na galeria"
                  : editingId
                    ? "Salvar edição"
                    : "Salvar na galeria"}
            </Button>
            {imageUrl && (
              <a
                className="paper-button share-download"
                href={imageUrl}
                download={`resultado-Trivia-${format}.png`}
              >
                Baixar PNG
              </a>
            )}
          </div>
        </div>
        <div className="share-card share-week">
          <div className="share-orbit">
            {streak}
            <small>dias</small>
          </div>
          <span className="route-label">
            <span /> PROGRESSO SEMANAL
          </span>
          <h2>{streak} dias de consistência</h2>
          <p>
            Compartilhe seu marco semanal e incentive outras pessoas a manterem
            a rota.
          </p>
          <div className="share-actions">
            <Button
              className="new-primary"
              onClick={() => shareText("progress")}
            >
              {copied === "progress-text"
                ? "Progresso copiado"
                : "Compartilhar progresso"}
            </Button>
            <Button
              className="paper-button"
              onClick={() => shareText("progress")}
            >
              Copiar mensagem
            </Button>
          </div>
        </div>
      </div>
      <section className="share-gallery">
        <div className="section-head">
          <div>
            <span className="new-kicker">MEUS CARDS</span>
            <h3>Galeria sincronizada</h3>
          </div>
          <span>
            {gallery.length}/30 salvos
            {user ? " · conta conectada" : " · modo local"}
          </span>
        </div>
        <div className="gallery-filters">
          <select
            value={filterFormat}
            onChange={e => setFilterFormat(e.target.value as Format | "all")}
          >
            <option value="all">Todos os formatos</option>
            <option value="linkedin">LinkedIn</option>
            <option value="twitter">X/Twitter</option>
            <option value="story">Instagram Story</option>
            <option value="whatsapp">WhatsApp Status</option>
          </select>
          <select
            value={filterTheme}
            onChange={e => setFilterTheme(e.target.value as Theme | "all")}
          >
            <option value="all">Todos os temas</option>
            <option value="ranking">Ranking</option>
            <option value="achievement">Conquista</option>
            <option value="seasonal">Sazonal</option>
            <option value="editorial">Editorial</option>
            <option value="celebratory">Comemorativo</option>
            <option value="minimal">Minimalista</option>
          </select>
          <select
            value={filterPeriod}
            onChange={e =>
              setFilterPeriod(e.target.value as "all" | "7" | "30" | "90")
            }
          >
            <option value="all">Qualquer período</option>
            <option value="7">Últimos 7 dias</option>
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
          </select>
        </div>
        {!user && (
          <p className="gallery-login-note">
            Entre na conta para sincronizar seus cards em qualquer dispositivo.
          </p>
        )}
        {filteredGallery.length ? (
          <div className="gallery-grid">
            {filteredGallery.map(item => (
              <article key={item.id}>
                <img
                  src={item.imageData || (item as any).url}
                  alt={`Card salvo ${item.format}`}
                />
                <div>
                  <b>
                    {item.format === "twitter"
                      ? "X/Twitter"
                      : item.format === "whatsapp"
                        ? "WhatsApp Status"
                        : item.format === "story"
                          ? "Instagram Story"
                          : "LinkedIn"}
                  </b>
                  <small>
                    {item.theme} ·{" "}
                    {new Date(item.createdAt).toLocaleDateString("pt-BR")}
                  </small>
                  <div className="gallery-actions">
                    <button onClick={() => editCard(item)}>Editar</button>
                    <button onClick={() => duplicate(item)}>Duplicar</button>
                    {(item.theme === "ranking" ||
                      item.theme === "achievement") && (
                      <button onClick={() => publish(item)}>Publicar</button>
                    )}
                    <button onClick={() => remove(item)}>Remover</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="gallery-empty">
            <FileText size={20} />
            <p>
              Seus cards salvos aparecerão aqui para revisitar, editar e
              duplicar.
            </p>
          </div>
        )}
        <section className="ranking-feed">
          <div className="section-head">
            <div>
              <span className="new-kicker">FEED DA COMUNIDADE</span>
              <h3>Conquistas em destaque</h3>
            </div>
            <span>Ranking público</span>
          </div>
          {(feedQuery.data || []).length ? (
            <div className="ranking-feed-grid">
              {(feedQuery.data || []).map(post => (
                <FeedPost
                  key={post.id}
                  post={post}
                  user={user}
                  reactPost={reactPost}
                />
              ))}
            </div>
          ) : (
            <div className="gallery-empty">
              <p>
                Os cards de ranking publicados aparecerão aqui para a
                comunidade.
              </p>
            </div>
          )}
        </section>
      </section>
    </div>
  );
}
export default function Home({
  forceLanding = false,
}: {
  forceLanding?: boolean;
}) {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [previewMode, setPreviewMode] = useState(false);
  const [dark, setDark] = useState(
    () =>
      typeof window !== "undefined" &&
      readStoredString(STORAGE_KEYS.theme) === "dark"
  );
  const toggleTheme = () =>
    setDark(value => {
      const next = !value;
      writeStored(STORAGE_KEYS.theme, next ? "dark" : "light");
      return next;
    });

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark-mode", dark);
    document.body.classList.toggle("dark-mode", dark);
  }, [dark]);

  const [active, setActive] = useState<View>("home");
  const [layer, setLayer] = useState<LearningLayer>(() => {
    const saved = readStoredString(STORAGE_KEYS.layer);
    return saved === "180" || saved === "trivia" || saved === "360"
      ? saved
      : "trivia";
  });
  const layerProgress = trpc.layers.progress.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const unlocked = (layerProgress.data?.unlocked || [
    "trivia",
    "180",
    "360",
  ]) as LearningLayer[];

  useEffect(() => {
    const recommended = layerProgress.data?.recommendedLayer as
      | LearningLayer
      | undefined;
    if (
      recommended &&
      unlocked.includes(recommended) &&
      (!unlocked.includes(layer) ||
        ["trivia", "180", "360"].indexOf(recommended) >
          ["trivia", "180", "360"].indexOf(layer))
    ) {
      setLayer(recommended);
      writeStored(STORAGE_KEYS.layer, recommended);
    }
  }, [layerProgress.data?.recommendedLayer, layer, unlocked.join(",")]);

  if (loading && !forceLanding && !previewMode) {
    return (
      <div className={`portal-boot-screen ${dark ? "dark-mode" : ""}`}>
        <div className="portal-boot-card">
          <Mark />
          <span>Preparando sua estação Trivia…</span>
        </div>
      </div>
    );
  }

  const showLanding = forceLanding || (!user && !previewMode);
  if (showLanding) {
    return (
      <LandingPage
        isAuthenticated={Boolean(user)}
        userName={user?.name || user?.email}
        dark={dark}
        onToggleTheme={toggleTheme}
        onEnterPreview={() => {
          setPreviewMode(true);
          if (forceLanding) setLocation("/");
        }}
        onGoToPortal={() => {
          setPreviewMode(false);
          setLocation("/");
        }}
      />
    );
  }

  return (
    <Shell
      active={active}
      onChange={setActive}
      layer={layer}
      onLayerChange={setLayer}
      dark={dark}
      onToggleTheme={toggleTheme}
      onOpenLanding={() => {
        if (user) {
          setLocation("/apresentacao");
        } else {
          setPreviewMode(false);
        }
      }}
    >
      {active === "home" && (
        <DashboardView
          onChange={setActive}
          layer={layer}
          onLayerChange={setLayer}
          unlocked={unlocked}
          readiness={
            (layerProgress.data?.readiness || {
              "180": 0,
              trivia: 0,
              "360": 0,
            }) as Record<LearningLayer, number>
          }
        />
      )}
      {active === "route" && <RouteView onChange={setActive} layer={layer} />}
      {active === "questions" && <QuestionsView onChange={setActive} />}
      {active === "mock" && <MockView layer={layer} />}
      {active === "review" && <ReviewView onChange={setActive} />}
      {active === "tutor" && <TutorView />}
      {active === "stats" && <StatsView layer={layer} />}
      {active === "evolution" && (
        <EvolutionView
          layer={layer}
          onLayerChange={setLayer}
          unlocked={unlocked}
        />
      )}
      {active === "generator" && <GeneratorView onChange={setActive} />}
      {active === "notebook" && <NotebookView onChange={setActive} />}
      {active === "materials" && <MaterialsView />}
      {active === "calendar" && <CalendarView layer={layer} />}
      {active === "notifications" && <NotificationHistoryView />}
      {active === "community" && <CommunityView />}
      {active === "plan" && <AdaptivePlanView layer={layer} />}
      {active === "share" && <ShareView />}
      {active === "professor" && (
        <ProfessorDashboardView onChange={setActive} />
      )}
      {active === "admin" && <AdminView />}
    </Shell>
  );
}
