import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  PanelLeft,
  Pin,
  Search,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import type { NavGroup } from "@/app/nav";
import {
  STORAGE_KEYS,
  readStoredJson,
  readStoredString,
  writeStored,
  clearStored,
} from "@/app/storage";
import type { View } from "@/app/types";

const favoritesKey = "favorites";
const groupLabels: Partial<Record<View, string>> = {
  home: "Estudo",
  review: "Revisão",
  stats: "Evolução",
  professor: "Docência",
};
const groupIcons = {
  home: BookOpen,
  review: Target,
  stats: BarChart3,
  professor: ShieldCheck,
};
const panelId = "trivia-study-panel";

export function StudyRail({
  active,
  groups,
  mobileOpen,
  onMobileClose,
  onNavigate,
  onSearch,
  brand,
  actions,
  context,
}: {
  active: View;
  groups: NavGroup[];
  mobileOpen: boolean;
  onMobileClose: () => void;
  onNavigate: (view: View) => void;
  onSearch: () => void;
  brand: ReactNode;
  actions: ReactNode;
  context: ReactNode;
}) {
  const rail = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const [storedDock, setStoredDock] = useState(() =>
    readStoredString(STORAGE_KEYS.railDock)
  );
  const [favorites, setFavorites] = useState<string[]>(() => {
    const stored = readStoredJson<unknown>(STORAGE_KEYS.railFavorites, []);
    return Array.isArray(stored)
      ? stored.filter(id => typeof id === "string")
      : [];
  });
  const destinations = groups.flatMap(group => group.items);
  const sections = groups.map(group => ({
    key: group.items[0].id,
    label: groupLabels[group.items[0].id] ?? group.title,
    title: group.title,
    icon: groupIcons[group.items[0].id as keyof typeof groupIcons] ?? BookOpen,
    items: group.items,
  }));
  const choices = [
    ...sections,
    {
      key: favoritesKey,
      label: "Favoritos",
      title: "Favoritos",
      icon: Pin,
      items: destinations.filter(item => favorites.includes(item.id)),
    },
  ];
  const dock = choices.find(section => section.key === storedDock)?.key;
  const current = choices.find(
    section => section.key === (preview ?? (mobileOpen ? null : dock))
  );
  const docked = Boolean(dock && !mobileOpen && current?.key === dock);

  function cancelClose() {
    window.clearTimeout(closeTimer.current);
  }

  function dismissPreview() {
    cancelClose();
    setPreview(null);
  }

  function delayClose() {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setPreview(null), 240);
  }

  function pinPanel(key: string | null) {
    dismissPreview();
    setStoredDock(key);
    if (key) writeStored(STORAGE_KEYS.railDock, key);
    else clearStored(STORAGE_KEYS.railDock);
  }

  function toggleFavorite(id: View) {
    const next = favorites.includes(id)
      ? favorites.filter(item => item !== id)
      : [...favorites, id];
    setFavorites(next);
    writeStored(STORAGE_KEYS.railFavorites, JSON.stringify(next));
  }

  useEffect(() => {
    dismissPreview();
  }, [active, mobileOpen]);

  useEffect(() => {
    if (mobileOpen)
      rail.current?.querySelector<HTMLButtonElement>("[data-section]")?.focus();
  }, [mobileOpen]);

  useEffect(() => {
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !rail.current?.contains(event.target))
        dismissPreview();
    }
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      cancelClose();
    };
  }, []);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (preview) {
        dismissPreview();
        if (mobileOpen)
          window.requestAnimationFrame(() =>
            rail.current
              ?.querySelector<HTMLButtonElement>(`[data-section="${preview}"]`)
              ?.focus()
          );
      } else if (mobileOpen) {
        onMobileClose();
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [preview, mobileOpen, onMobileClose]);

  return (
    <aside
      ref={rail}
      className={`study-rail ${mobileOpen ? "is-mobile-open" : ""}`}
      data-docked={Boolean(dock)}
      data-panel={Boolean(current)}
      aria-label="Navegação do Trivia"
      onMouseEnter={cancelClose}
      onMouseLeave={() => {
        if (!mobileOpen) delayClose();
      }}
      onBlur={event => {
        if (!mobileOpen && !event.currentTarget.contains(event.relatedTarget))
          dismissPreview();
      }}
    >
      <div className="study-rail-bar">
        <div className="study-rail-brand">
          {brand}
          <button
            className="study-rail-mobile-close"
            type="button"
            aria-label="Fechar navegação"
            onClick={onMobileClose}
          >
            <X size={19} />
          </button>
        </div>
        <nav aria-label="Categorias do Trivia">
          {choices.map(({ key, label, icon: Icon, items }) => (
            <button
              key={key}
              type="button"
              data-section={key}
              data-active={
                key !== favoritesKey && items.some(item => item.id === active)
              }
              aria-expanded={current?.key === key}
              aria-controls={panelId}
              onMouseEnter={() => {
                if (!mobileOpen) {
                  cancelClose();
                  setPreview(key);
                }
              }}
              onFocus={() => {
                if (!mobileOpen) {
                  cancelClose();
                  setPreview(key);
                }
              }}
              onKeyDown={event => {
                if (event.key !== "ArrowRight" || mobileOpen) return;
                event.preventDefault();
                setPreview(key);
                window.requestAnimationFrame(() =>
                  (
                    rail.current?.querySelector<HTMLButtonElement>(
                      ".study-panel-item button"
                    ) ??
                    rail.current?.querySelector<HTMLButtonElement>(
                      ".study-panel-dock"
                    )
                  )?.focus()
                );
              }}
              onClick={() => {
                if (mobileOpen) {
                  setPreview(key);
                  window.requestAnimationFrame(() =>
                    rail.current
                      ?.querySelector<HTMLButtonElement>(".study-panel-back")
                      ?.focus()
                  );
                } else pinPanel(dock === key ? null : key);
              }}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="study-rail-actions">
          <button
            type="button"
            onClick={onSearch}
            aria-label="Buscar no acervo"
          >
            <Search size={19} aria-hidden="true" />
            <span>Busca</span>
          </button>
          {actions}
        </div>
      </div>
      <section
        id={panelId}
        className="study-rail-panel"
        hidden={!current}
        aria-label={current?.label}
      >
        {current && (
          <>
            <header className="study-panel-header">
              <button
                type="button"
                className="study-panel-back"
                aria-label="Voltar às categorias"
                onClick={() => {
                  dismissPreview();
                  window.requestAnimationFrame(() =>
                    rail.current
                      ?.querySelector<HTMLButtonElement>(
                        `[data-section="${current.key}"]`
                      )
                      ?.focus()
                  );
                }}
              >
                <ArrowLeft size={18} />
              </button>
              <h2>{current.title}</h2>
              <span className="study-panel-count">{current.items.length}</span>
              <button
                className="study-panel-dock"
                type="button"
                title={docked ? "Soltar painel" : "Fixar painel"}
                aria-label={docked ? "Soltar painel" : "Fixar painel"}
                aria-pressed={docked}
                onClick={() => pinPanel(docked ? null : current.key)}
              >
                <PanelLeft size={17} />
              </button>
              {!docked && (
                <button
                  className="study-panel-dismiss"
                  type="button"
                  aria-label="Fechar painel"
                  onClick={dismissPreview}
                >
                  <X size={17} />
                </button>
              )}
              <button
                className="study-rail-mobile-close"
                type="button"
                aria-label="Fechar navegação"
                onClick={onMobileClose}
              >
                <X size={19} />
              </button>
            </header>
            <nav className="study-panel-items" aria-label={current.title}>
              {current.items.map(({ id, label, icon: Icon }) => (
                <div className="study-panel-item" key={id}>
                  <button
                    type="button"
                    aria-current={active === id ? "page" : undefined}
                    onClick={() => {
                      dismissPreview();
                      onNavigate(id);
                    }}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                  <button
                    type="button"
                    className="study-panel-favorite"
                    aria-pressed={favorites.includes(id)}
                    aria-label={`Favoritar ${label}`}
                    onClick={() => toggleFavorite(id)}
                  >
                    <Pin size={15} />
                  </button>
                </div>
              ))}
              {current.key === favoritesKey && current.items.length === 0 && (
                <p>
                  Use o alfinete ao lado de um destino para adicioná-lo aqui.
                </p>
              )}
            </nav>
            <div className="study-panel-context">{context}</div>
          </>
        )}
      </section>
    </aside>
  );
}
