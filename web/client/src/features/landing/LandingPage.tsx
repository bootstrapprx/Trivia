import { openCookiePreferences } from "@/components/CookieConsent";
import { openLmsLogin } from "@/lib/lms-auth";
import { useLocation } from "wouter";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  CircleHelp,
  Download,
  ExternalLink,
  GraduationCap,
  Laptop,
  Layers,
  LayoutGrid,
  Monitor,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  Timer,
} from "lucide-react";
import { useEffect, useState } from "react";

type PreviewLayer = "trivia" | "180" | "360";

type DesktopReleaseInfo = {
  available: boolean;
  fileName: string;
  sizeMb: number;
  downloadUrl: string;
};

const LAYER_SHOWCASE: Record<
  PreviewLayer,
  {
    step: string;
    badge: string;
    title: string;
    subtitle: string;
    unlockRule: string;
    highlights: string[];
    sampleTrack: string;
    sampleMetric: string;
  }
> = {
  trivia: {
    step: "01",
    badge: "CAMADA TRIVIA · BASE",
    title: "Construa repertório sem se perder no edital.",
    subtitle:
      "Aulas objetivas, trilhas enxutas e metas curtas de 25 minutos para transformar teoria essencial em ritmo diário.",
    unlockRule: "Porta de entrada · disponível desde o primeiro acesso",
    highlights: [
      "Trilhas guiadas por disciplina e peso na prova",
      "Biblioteca de apostilas e resumos recomendados pelos professores",
      "Calendário semanal com metas diárias sustentáveis",
    ],
    sampleTrack: "Contabilidade Pública & Lei 4.320/64",
    sampleMetric: "Base estruturada",
  },
  "180": {
    step: "02",
    badge: "CAMADA 180 · PRÁTICA",
    title: "Transforme leitura em acerto consistente por banca.",
    subtitle:
      "Baterias dirigidas de questões comentadas, caderno automático de erros e revisão espaçada nos pontos de hesitação.",
    unlockRule: "Libera com 70% de acertos na avaliação da Base",
    highlights: [
      "Filtro cirúrgico por banca (CEBRASPE, FGV, FCC, VUNESP) e nível",
      "Explicação alternativa por alternativa + comentários fixados por docentes",
      "Revisão inteligente priorizada por curva de retenção",
    ],
    sampleTrack: "Sprint de Questões · Créditos Adicionais e LRF",
    sampleMetric: "70%+ de retenção",
  },
  "360": {
    step: "03",
    badge: "CAMADA 360 · APROVAÇÃO",
    title: "Chegue ao dia da prova conhecendo cada armadilha.",
    subtitle:
      "Simulados cronometrados, diagnóstico fino por disciplina, plano adaptativo com IA e mentoria pedagógica integrada.",
    unlockRule: "Libera com 70% de acertos na avaliação da camada 180",
    highlights: [
      "Simulados completos com gestão de tempo e histórico comparativo",
      "Tutor de estudos conversacional para destravar temas complexos",
      "Acompanhamento de prontidão junto ao corpo docente",
    ],
    sampleTrack: "Simulado Integrado · Controle Externo & Orçamento",
    sampleMetric: "Ritmo de aprovação",
  },
};

export function LandingPage({
  isAuthenticated,
  userName,
  dark,
  onToggleTheme,
  onEnterPreview,
  onGoToPortal,
}: {
  isAuthenticated: boolean;
  userName?: string | null;
  dark: boolean;
  onToggleTheme: () => void;
  onEnterPreview: () => void;
  onGoToPortal: () => void;
}) {
  const [, setLocation] = useLocation();
  const [selectedLayer, setSelectedLayer] = useState<PreviewLayer>("trivia");
  const [desktopInfo, setDesktopInfo] = useState<DesktopReleaseInfo | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/downloads/desktop-info")
      .then(res => (res.ok ? res.json() : null))
      .then((data: DesktopReleaseInfo | null) => {
        if (active && data) setDesktopInfo(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const current = LAYER_SHOWCASE[selectedLayer];
  const firstName = userName?.trim().split(/\s+/)[0];

  return (
    <div className={`landing-root ${dark ? "dark-mode" : ""}`}>
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <a href="#topo" className="landing-brand">
            <span className="landing-brand-seal">
              <img src="/trivia-logo.png" alt="Trivia Concursos" />
            </span>
            <span>
              <strong>Trivia</strong>
              <small>uma via para cada conquista</small>
            </span>
          </a>

          <nav className="landing-links" aria-label="Seções da página">
            <a href="#metodologia">Metodologia</a>
            <a href="#recursos">Recursos</a>
            <a href="#plataformas">Web, Mobile & Desktop</a>
            <a href="#docentes">Professores</a>
          </nav>

          <div className="landing-nav-actions">
            <button
              type="button"
              className="theme-toggle"
              onClick={onToggleTheme}
              aria-label="Alternar tema claro ou escuro"
              title="Alternar tema"
            >
              {dark ? "☼" : "◐"}
            </button>
            {isAuthenticated ? (
              <button type="button" className="landing-btn-primary" onClick={onGoToPortal}>
                Ir para minha estação{firstName ? `, ${firstName}` : ""} <ArrowRight size={15} />
              </button>
            ) : (
              <>
                <button type="button" className="landing-btn-ghost" onClick={onEnterPreview}>
                  Explorar prévia
                </button>
                <button type="button" className="landing-btn-primary" onClick={() => openLmsLogin()}>
                  Entrar no Portal <ArrowRight size={15} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <section id="topo" className="landing-hero">
        <div className="landing-hero-inner">
          <div className="landing-hero-copy">
            <span className="landing-eyebrow">
              <span className="landing-dot" /> PLATAFORMA DE PREPARAÇÃO ORIENTADA · CONCURSOS PÚBLICOS
            </span>
            <h1>
              Não estude para terminar o edital.{" "}
              <em>Estude para dominar a prova.</em>
            </h1>
            <p>
              A Trivia organiza sua preparação em três camadas progressivas — <strong>Base</strong>,{" "}
              <strong>Prática 180</strong> e <strong>Aprovação 360</strong> — unindo questões comentadas,
              revisão inteligente, simulados e curadoria direta dos seus professores.
            </p>

            <div className="landing-hero-ctas">
              {isAuthenticated ? (
                <button type="button" className="landing-btn-primary landing-btn-lg" onClick={onGoToPortal}>
                  Abrir Estação de Estudo <ArrowRight size={17} />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="landing-btn-primary landing-btn-lg"
                    onClick={() => openLmsLogin()}
                  >
                    Entrar como Aluno ou Professor <ArrowRight size={17} />
                  </button>
                  <button
                    type="button"
                    className="landing-btn-secondary landing-btn-lg"
                    onClick={onEnterPreview}
                  >
                    Conhecer estação em modo prévia <LayoutGrid size={16} />
                  </button>
                </>
              )}
            </div>

            <div className="landing-trust-row">
              <div>
                <strong>3 camadas</strong>
                <span>progressão por prontidão real</span>
              </div>
              <div>
                <strong>100% comentadas</strong>
                <span>questões e curadoria docente</span>
              </div>
              <div>
                <strong>Multiplataforma</strong>
                <span>Web, Mobile e AppImage Linux</span>
              </div>
            </div>
          </div>

          <div className="landing-hero-stage" aria-label="Demonstração interativa das camadas Trivia">
            <div className="stage-card">
              <div className="stage-card-top">
                <span className="stage-kicker">JORNADA INTERATIVA · CLIQUE PARA SIMULAR</span>
                <div className="stage-tabs" role="tablist">
                  {(["trivia", "180", "360"] as PreviewLayer[]).map(key => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={selectedLayer === key}
                      className={selectedLayer === key ? "active" : ""}
                      onClick={() => setSelectedLayer(key)}
                    >
                      <span>{LAYER_SHOWCASE[key].step}</span>
                      <b>{key === "trivia" ? "Trivia" : key}</b>
                    </button>
                  ))}
                </div>
              </div>

              <div className="stage-card-body">
                <div className="stage-badge-row">
                  <span className="stage-badge">{current.badge}</span>
                  <small>{current.sampleMetric}</small>
                </div>
                <h2>{current.title}</h2>
                <p>{current.subtitle}</p>

                <ul className="stage-checklist">
                  {current.highlights.map(item => (
                    <li key={item}>
                      <CheckCircle2 size={15} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="stage-track-pill">
                  <div>
                    <small>EXEMPLO DE ROTA ATIVA</small>
                    <b>{current.sampleTrack}</b>
                  </div>
                  <span>{current.unlockRule}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="metodologia" className="landing-section">
        <div className="landing-container">
          <div className="landing-section-head">
            <div>
              <span className="new-kicker">METODOLOGIA EM 3 CAMADAS</span>
              <h2>Cada etapa no tempo certo da sua memória.</h2>
            </div>
            <p>
              Em vez de despejar milhares de PDFs e questões aleatórias, a Trivia mede sua prontidão e
              orienta quando consolidar base, quando acelerar prática e quando simular prova real.
            </p>
          </div>

          <div className="landing-layers-grid">
            <article className="landing-layer-card accent-coral">
              <div className="layer-card-num">01</div>
              <span className="new-kicker">CAMADA TRIVIA · FUNDAÇÃO</span>
              <h3>Comece pelo essencial.</h3>
              <p>
                Trilhas enxutas conectadas às disciplinas de maior incidência, apostilas comentadas e
                hábito diário com sessões focadas de 25 minutos.
              </p>
              <footer>
                <span>Meta de avanço: 70% de domínio</span>
              </footer>
            </article>

            <article className="landing-layer-card accent-gold">
              <div className="layer-card-num">02</div>
              <span className="new-kicker">CAMADA 180 · PRÁTICA DELIBERADA</span>
              <h3>Treine com intenção.</h3>
              <p>
                Questões reais filtradas por banca e tópico, explicação em cada alternativa, caderno de
                erros vivo e ciclos curtos de revisão espaçada.
              </p>
              <footer>
                <span>Foco: eliminar lacunas recorrentes</span>
              </footer>
            </article>

            <article className="landing-layer-card accent-forest">
              <div className="layer-card-num">03</div>
              <span className="new-kicker">CAMADA 360 · VISÃO DE PROVA</span>
              <h3>Domine ritmo e estratégia.</h3>
              <p>
                Simulados completos com cronômetro, diagnóstico cruzado por disciplina, plano semanal
                recalculado com IA e mentoria próxima dos professores.
              </p>
              <footer>
                <span>Foco: performance consistente no exame</span>
              </footer>
            </article>
          </div>
        </div>
      </section>

      <section id="recursos" className="landing-section landing-section-alt">
        <div className="landing-container">
          <div className="landing-section-head">
            <div>
              <span className="new-kicker">ESTAÇÃO DE ESTUDO INTEGRADA</span>
              <h2>Ferramentas desenhadas para quem leva aprovação a sério.</h2>
            </div>
            <p>
              Sem abas perdidas nem planilhas paralelas: tudo o que você estuda alimenta automaticamente
              suas métricas, sua fila de revisão e o acompanhamento da turma.
            </p>
          </div>

          <div className="landing-features-grid">
            <article className="landing-feature-card">
              <span className="landing-feature-icon">
                <CircleHelp size={19} />
              </span>
              <h3>Questões comentadas alternativa por alternativa</h3>
              <p>
                Entenda exatamente por que cada item está certo ou errado, salve no caderno de revisão com
                um clique e leia resoluções oficiais fixadas pelos professores.
              </p>
            </article>

            <article className="landing-feature-card">
              <span className="landing-feature-icon">
                <Timer size={19} />
              </span>
              <h3>Simulados e gerador sob medida</h3>
              <p>
                Monte provas alinhadas à sua banca examinadora, treine controle de tempo e acompanhe a
                curva real de evolução a cada tentativa salva.
              </p>
            </article>

            <article className="landing-feature-card">
              <span className="landing-feature-icon">
                <Target size={19} />
              </span>
              <h3>Revisão inteligente & Caderno de erros</h3>
              <p>
                A plataforma identifica os tópicos em que você oscilou e prioriza sessões curtas de alta
                retenção antes que o esquecimento se instale.
              </p>
            </article>

            <article className="landing-feature-card">
              <span className="landing-feature-icon">
                <Sparkles size={19} />
              </span>
              <h3>Tutor de estudos & Plano adaptativo IA</h3>
              <p>
                Destrave conceitos densos conversando com o Tutor contextualizado e recalcule sua agenda de
                7 dias a partir do seu aproveitamento real.
              </p>
            </article>

            <article className="landing-feature-card">
              <span className="landing-feature-icon">
                <BookOpen size={19} />
              </span>
              <h3>Biblioteca pessoal & Curadoria docente</h3>
              <p>
                Guarde seus próprios resumos em PDF ao lado das apostilas, guias e orientações publicados
                diretamente pela equipe pedagógica para cada camada.
              </p>
            </article>

            <article className="landing-feature-card">
              <span className="landing-feature-icon">
                <BarChart3 size={19} />
              </span>
              <h3>Estatísticas claras & Comunidade ativa</h3>
              <p>
                Visualize acertos por disciplina, mantenha sua sequência de consistência diária e troque
                mnemônicos e estratégias com colegas e docentes.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section id="plataformas" className="landing-section">
        <div className="landing-container">
          <div className="landing-section-head">
            <div>
              <span className="new-kicker">ECOSSISTEMA UNIFICADO</span>
              <h2>Uma mesma conta na Web, no Desktop e no Mobile.</h2>
            </div>
            <p>
              Comece uma bateria de questões no computador, revise seu caderno de erros no celular e use o
              aplicativo dedicado no Linux sem perder nenhum segundo de progresso.
            </p>
          </div>

          <div className="landing-platforms-grid">
            <article className="landing-platform-card">
              <div className="platform-icon">
                <Monitor size={20} />
              </div>
              <span className="new-kicker">NAVEGADOR · ACESSO IMEDIATO</span>
              <h3>Trivia Web</h3>
              <p>
                Experiência completa em <code>trivia.kodoo.online</code> com atalho rápido{" "}
                <kbd>⌘ K</kbd>, modo noturno editorial e exportação de cadernos em PDF.
              </p>
              <button
                type="button"
                className="landing-platform-link"
                onClick={() => (isAuthenticated ? onGoToPortal() : openLmsLogin())}
              >
                {isAuthenticated ? "Abrir estação web" : "Acessar pelo navegador"} <ArrowUpRight size={15} />
              </button>
            </article>

            <article className="landing-platform-card featured">
              <div className="platform-icon">
                <Laptop size={20} />
              </div>
              <span className="new-kicker">LINUX DESKTOP · APPIMAGE OFICIAL</span>
              <h3>Trivia Desktop</h3>
              <p>
                Janela dedicada sem distrações de abas do navegador, integrada em tempo real ao portal{" "}
                <code>trivia.kodoo.online</code>. Basta baixar, marcar permissão de execução e abrir.
              </p>
              {desktopInfo?.available ? (
                <a className="landing-btn-primary" href={desktopInfo.downloadUrl}>
                  <Download size={15} /> Baixar AppImage ({desktopInfo.sizeMb} MB)
                </a>
              ) : (
                <button
                  type="button"
                  className="landing-platform-link"
                  onClick={() => (isAuthenticated ? onGoToPortal() : openLmsLogin())}
                >
                  Disponível para Linux x86_64 <ArrowUpRight size={15} />
                </button>
              )}
            </article>

            <article className="landing-platform-card">
              <div className="platform-icon">
                <Smartphone size={20} />
              </div>
              <span className="new-kicker">ANDROID & IOS · BOLSO</span>
              <h3>Trivia Mobile</h3>
              <p>
                Acompanhe metas diárias, resolva questões rápidas entre compromissos e mantenha sua
                ofensiva de estudos sincronizada com sua conta Trivia.
              </p>
              <button
                type="button"
                className="landing-platform-link"
                onClick={() => (isAuthenticated ? onGoToPortal() : openLmsLogin())}
              >
                Sincronizado via conta Trivia <Layers size={15} />
              </button>
            </article>
          </div>
        </div>
      </section>

      <section id="docentes" className="landing-section landing-professor-band">
        <div className="landing-container">
          <div className="professor-band-card">
            <div className="professor-band-copy">
              <span className="stage-badge">
                <GraduationCap size={14} /> ACESSO DIFERENCIADO PARA PROFESSORES
              </span>
              <h2>Vivencie a visão do aluno e comande a evolução da turma.</h2>
              <p>
                Professores autenticados em <strong>trivia.kodoo.online</strong> contam com a mesma estação
                pessoal dos alunos somada ao <strong>Painel Exclusivo do Professor</strong> (termômetro por
                disciplina, radar de questões mais erradas, publicação de materiais e fixação de resoluções),
                conectado diretamente ao backoffice editorial em <strong>kodoo.online</strong>.
              </p>
              <div className="professor-band-actions">
                <button
                  type="button"
                  className="landing-btn-primary"
                  onClick={() => (isAuthenticated ? onGoToPortal() : openLmsLogin())}
                >
                  <ShieldCheck size={16} /> Entrar como Professor no Trivia
                </button>
                <a
                  className="landing-btn-light-outline"
                  href="https://kodoo.online"
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir Estúdio Docente (kodoo.online) <ExternalLink size={15} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <div className="landing-brand">
            <span className="landing-brand-seal small">
              <img src="/trivia-logo.png" alt="Trivia" />
            </span>
            <span>
              <strong>Trivia Concursos</strong>
              <small>kodoo.online · trivia.kodoo.online</small>
            </span>
          </div>

          <div className="landing-footer-links">
            <button
              type="button"
              onClick={() => (isAuthenticated ? onGoToPortal() : openLmsLogin())}
            >
              {isAuthenticated ? "Estação de Estudo" : "Entrar no Portal"}
            </button>
            {!isAuthenticated && (
              <button type="button" onClick={onEnterPreview}>
                Modo Prévia
              </button>
            )}
            {desktopInfo?.available && <a href={desktopInfo.downloadUrl}>Download AppImage</a>}
            <button type="button" onClick={() => setLocation("/ajuda")}>
              Central de Ajuda
            </button>
            <button type="button" onClick={openCookiePreferences}>
              Gerenciar cookies
            </button>
            <a href="https://kodoo.online" target="_blank" rel="noreferrer">
              Portal Docente (kodoo.online)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
