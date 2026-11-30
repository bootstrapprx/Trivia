import { useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  CircleHelp,
  MessageCircle,
  Play,
  Sparkles,
  Target,
  Timer,
  Trophy,
} from "lucide-react";
import { layerMeta } from "@/app/layers";
import { type View, type LearningLayer } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";
import { Agenda } from "@/features/dashboard/Agenda";
import { FocusTimer } from "@/features/dashboard/FocusTimer";
import { LayerSwitcher } from "@/features/dashboard/LayerSwitcher";

export function DashboardView({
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
      <PageHeader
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
