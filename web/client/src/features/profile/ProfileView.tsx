import { Check, Moon, Palette, RotateCcw, Sparkles, Sun } from "lucide-react";
import {
  BACKGROUND_PATTERNS,
  COLOR_PALETTES,
  SURFACE_EFFECTS,
} from "@/app/appearance";
import { QuickLiquidSurface } from "@/components/QuickLiquidSurface";
import { useAppearance } from "@/contexts/AppearanceContext";

export function ProfileView({
  name,
  email,
  role,
}: {
  name: string;
  email: string | null;
  role: string;
}) {
  const { preferences, updatePreferences, resetPreferences } = useAppearance();
  const initial = (name.trim()[0] || "T").toUpperCase();

  return (
    <div className="appearance-page">
      <header className="appearance-page-heading">
        <div>
          <span className="appearance-kicker">ESPAÇO DO ALUNO</span>
          <h1>Seu espaço. Seu jeito.</h1>
          <p>
            Ajuste o ambiente de estudo para combinar com você. As mudanças são
            aplicadas na hora e ficam salvas neste navegador.
          </p>
        </div>
        <button
          type="button"
          className="appearance-reset"
          onClick={resetPreferences}
        >
          <RotateCcw size={15} />
          Restaurar padrão
        </button>
      </header>

      <section className="appearance-profile-card" aria-label="Perfil do aluno">
        <div className="appearance-profile-avatar" aria-hidden="true">
          {initial}
        </div>
        <div className="appearance-profile-copy">
          <span className="appearance-kicker">SEU PERFIL</span>
          <h2>{name}</h2>
          <p>{email || "Conta em modo prévia"}</p>
        </div>
        <span className="appearance-role-pill">{role}</span>
      </section>

      <div className="appearance-layout">
        <div className="appearance-settings-column">
          <section className="appearance-panel">
            <div className="appearance-panel-heading">
              <span className="appearance-panel-icon">
                <Palette size={18} />
              </span>
              <div>
                <h2>Cores</h2>
                <p>Escolha uma paleta para os tons principais do portal.</p>
              </div>
            </div>
            <div className="appearance-choice-grid palette-choice-grid">
              {COLOR_PALETTES.map(palette => (
                <button
                  key={palette.id}
                  type="button"
                  className={`appearance-choice palette-choice ${preferences.palette === palette.id ? "selected" : ""}`}
                  onClick={() => updatePreferences({ palette: palette.id })}
                  aria-pressed={preferences.palette === palette.id}
                >
                  <span
                    className="appearance-palette-swatches"
                    aria-hidden="true"
                  >
                    {palette.swatches.map(color => (
                      <i key={color} style={{ backgroundColor: color }} />
                    ))}
                  </span>
                  <span className="appearance-choice-text">
                    <b>{palette.label}</b>
                    <small>{palette.description}</small>
                  </span>
                  {preferences.palette === palette.id && (
                    <Check size={16} className="appearance-choice-check" />
                  )}
                </button>
              ))}
            </div>
          </section>

          <section className="appearance-panel">
            <div className="appearance-panel-heading">
              <span className="appearance-panel-icon">
                <Sparkles size={18} />
              </span>
              <div>
                <h2>Efeito das superfícies</h2>
                <p>
                  Use um visual por vez. O original é o padrão de quem ainda não
                  personalizou.
                </p>
              </div>
            </div>
            <div className="appearance-choice-grid effect-choice-grid">
              {SURFACE_EFFECTS.map(effect => (
                <button
                  key={effect.id}
                  type="button"
                  className={`appearance-choice effect-choice effect-preview-${effect.id} ${preferences.effect === effect.id ? "selected" : ""}`}
                  onClick={() => updatePreferences({ effect: effect.id })}
                  aria-pressed={preferences.effect === effect.id}
                >
                  <span className="effect-preview-sample" aria-hidden="true" />
                  <span className="appearance-choice-text">
                    <b>{effect.label}</b>
                    <small>{effect.description}</small>
                  </span>
                  {preferences.effect === effect.id && (
                    <Check size={16} className="appearance-choice-check" />
                  )}
                </button>
              ))}
            </div>
            <label className="appearance-range-control">
              <span>
                <b>Intensidade</b>
                <small>{preferences.intensity}%</small>
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={preferences.intensity}
                onChange={event =>
                  updatePreferences({
                    intensity: Number(event.currentTarget.value),
                  })
                }
                aria-label="Intensidade dos efeitos e padrões"
              />
              <span className="appearance-range-ends">
                <small>Sutil</small>
                <small>Marcante</small>
              </span>
            </label>
          </section>

          <section className="appearance-panel">
            <div className="appearance-panel-heading">
              <span className="appearance-panel-icon">
                <span className="appearance-pattern-glyph" />
              </span>
              <div>
                <h2>Fundo</h2>
                <p>
                  Adicione uma textura discreta atrás das páginas de estudo.
                </p>
              </div>
            </div>
            <div className="appearance-pattern-grid">
              {BACKGROUND_PATTERNS.map(pattern => (
                <button
                  key={pattern.id}
                  type="button"
                  className={`appearance-pattern-choice pattern-sample-${pattern.id} ${preferences.pattern === pattern.id ? "selected" : ""}`}
                  onClick={() => updatePreferences({ pattern: pattern.id })}
                  aria-pressed={preferences.pattern === pattern.id}
                >
                  <span
                    className="appearance-pattern-sample"
                    aria-hidden="true"
                  />
                  <b>{pattern.label}</b>
                  <small>{pattern.description}</small>
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className="appearance-preview-column">
          <section className="appearance-panel appearance-preview-panel">
            <div className="appearance-panel-heading">
              <span className="appearance-panel-icon">
                {preferences.theme === "dark" ? (
                  <Moon size={18} />
                ) : (
                  <Sun size={18} />
                )}
              </span>
              <div>
                <h2>Tema e movimento</h2>
                <p>Defina a iluminação e o comportamento das animações.</p>
              </div>
            </div>
            <div
              className="appearance-theme-toggle"
              role="group"
              aria-label="Tema de cores"
            >
              <button
                type="button"
                className={preferences.theme === "light" ? "selected" : ""}
                onClick={() => updatePreferences({ theme: "light" })}
                aria-pressed={preferences.theme === "light"}
              >
                <Sun size={15} /> Claro
              </button>
              <button
                type="button"
                className={preferences.theme === "dark" ? "selected" : ""}
                onClick={() => updatePreferences({ theme: "dark" })}
                aria-pressed={preferences.theme === "dark"}
              >
                <Moon size={15} /> Escuro
              </button>
            </div>
            <label className="appearance-motion-toggle">
              <span>
                <b>Movimento suave</b>
                <small>Permitir animações lentas e luz dinâmica.</small>
              </span>
              <input
                type="checkbox"
                checked={preferences.motion}
                onChange={event =>
                  updatePreferences({ motion: event.currentTarget.checked })
                }
              />
            </label>
            <p className="appearance-accessibility-note">
              A preferência de movimento reduzido do seu sistema sempre tem
              prioridade.
            </p>
          </section>

          <section className="appearance-panel appearance-preview-panel">
            <div className="appearance-panel-heading">
              <span className="appearance-panel-icon">
                <Sparkles size={18} />
              </span>
              <div>
                <h2>Prévia ao vivo</h2>
                <p>Veja a combinação atual sem sair desta página.</p>
              </div>
            </div>
            <QuickLiquidSurface
              as="section"
              className="appearance-preview-surface"
              dark={preferences.theme === "dark"}
            >
              <span className="appearance-preview-label">
                TRIVIA · SUA ESTAÇÃO
              </span>
              <h3>Uma sessão de cada vez.</h3>
              <p>Seu ambiente acompanha as escolhas que você fez.</p>
              <span className="appearance-preview-chip">
                {preferences.palette}
              </span>
            </QuickLiquidSurface>
            <p className="appearance-saved-note">
              <Check size={14} /> Salvo automaticamente para este perfil neste
              navegador.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
