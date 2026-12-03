import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { openLmsLogin } from "@/lib/lms-auth";
import { trpc } from "@/lib/trpc";
import {
  ArrowUpRight,
  ChevronRight,
  CircleHelp,
  Flame,
  Home as HomeIcon,
  LogOut,
  Menu,
  Search,
  Settings2,
  X,
} from "lucide-react";
import type { AppearancePreferences } from "@/app/appearance";
import { layerMeta } from "@/app/layers";
import { visibleNavGroups } from "@/app/nav";
import { type View, type LearningLayer } from "@/app/types";
import { Mark } from "@/components/Mark";
import { QuickLiquidSurface } from "@/components/QuickLiquidSurface";
import { NotificationCenter } from "@/features/notifications/NotificationCenter";

export function Shell({
  active,
  onChange,
  layer,
  appearance,
  dark,
  onToggleTheme,
  onOpenLanding,
  children,
}: {
  active: View;
  onChange: (v: View) => void;
  layer: LearningLayer;
  onLayerChange: (value: LearningLayer) => void;
  appearance: AppearancePreferences;
  dark: boolean;
  onToggleTheme: () => void;
  onOpenLanding: () => void;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const gamification = trpc.gamification.me.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const questionsSearch = trpc.content.questions.useQuery(undefined, {
    enabled: searchOpen,
  });

  useEffect(() => {
    if (!accountMenuOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", closeOnOutsideClick);
    return () => window.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [accountMenuOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(prev => !prev);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isProfessorOrAdmin =
    user?.role === "professor" || user?.role === "admin";
  const navGroups = visibleNavGroups(user?.role);

  const flatItems = navGroups.flatMap(g => g.items);
  const activeLabel =
    flatItems.find(n => n.id === active)?.label ||
    (active === "profile" ? "Meu perfil" : "Estação");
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

  const openProfile = () => {
    onChange("profile");
    setAccountMenuOpen(false);
    setOpen(false);
  };

  return (
    <div
      className={`new-shell ${dark ? "dark-mode" : ""}`}
      data-palette={appearance.palette}
      data-pattern={appearance.pattern}
      data-effect={appearance.effect}
      data-theme={appearance.theme}
      data-motion={appearance.motion ? "on" : "off"}
      style={
        {
          "--portal-effect-strength": appearance.intensity / 100,
        } as CSSProperties
      }
    >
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

          <QuickLiquidSurface
            as="section"
            className="rail-layer quick-liquid-rail-layer"
            dark
          >
            <span>CAMADA ATIVA</span>
            <b>{layerMeta[layer].label}</b>
            <small>
              {layer === "trivia"
                ? "Base"
                : layer === "180"
                  ? "Prática"
                  : "Aprovação"}
            </small>
          </QuickLiquidSurface>

          <button
            type="button"
            className="rail-user rail-profile-btn"
            onClick={openProfile}
            aria-label={`Abrir perfil de ${displayName}`}
            title="Perfil e configurações"
          >
            <span>{initial}</span>
            <div>
              <b>{firstName}</b>
              <small>{roleBadgeLabel}</small>
            </div>
          </button>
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
        <QuickLiquidSurface
          as="header"
          className="new-header quick-liquid-header"
          dark={dark}
        >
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
            <div className="header-account" ref={accountMenuRef}>
              <button
                type="button"
                className="header-avatar-button"
                onClick={() => setAccountMenuOpen(value => !value)}
                aria-label={`Abrir perfil e configurações de ${displayName}`}
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                title="Perfil e configurações"
              >
                <span className="header-avatar">{initial}</span>
              </button>
              {accountMenuOpen && (
                <div className="account-menu" role="menu">
                  <div className="account-menu-identity">
                    <b>{displayName}</b>
                    <small>{roleBadgeLabel}</small>
                  </div>
                  <button type="button" role="menuitem" onClick={openProfile}>
                    <Settings2 size={15} />
                    <span>Meu perfil e aparência</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </QuickLiquidSurface>

        <div className="new-content-area">
          {[
            "questions",
            "randomQuestions",
            "mock",
            "generator",
            "review",
            "notebook",
            "professor",
            "community",
          ].includes(active) && (
            <p className="question-source">
              Questões de concurso fornecidas por{" "}
              <a href="https://qapi.otunac.com/">QAPI</a>
            </p>
          )}
          {children}
        </div>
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
