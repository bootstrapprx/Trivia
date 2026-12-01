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
  const goals = trpc.goals.list.useQuery({ layer }, { enabled: Boolean(user) });
  const track = trpc.content.primaryTrack.useQuery({ layer });
  const attempts = trpc.attempts.list.useQuery(
    { layer },
    { enabled: Boolean(user) }
  );
  const gamification = trpc.gamification.me.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const planned = weekly.data?.plannedMinutes ?? 0;
  const completed = weekly.data?.completedMinutes ?? 0;
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const todayGoals = (goals.data ?? []).filter(
    goal => goal.goalDate === todayKey
  );
  const goalsAvailable = Boolean(user && goals.data);
  const todayPlanned = todayGoals.reduce((sum, goal) => sum + goal.minutes, 0);
  const todayCompleted = todayGoals
    .filter(goal => goal.completed)
    .reduce((sum, goal) => sum + goal.minutes, 0);
  const todayPercent = todayPlanned
    ? Math.min(100, Math.round((todayCompleted / todayPlanned) * 100))
    : 0;
  const weeklyPercent = planned
    ? Math.min(100, Math.round((completed / planned) * 100))
    : 0;
  const attemptRows = attempts.data || [];
  const attemptsAvailable = Boolean(user && attempts.data);
  const totalQuestions = attemptRows.reduce((sum, item) => sum + item.total, 0);
  const totalCorrect = attemptRows.reduce((sum, item) => sum + item.correct, 0);
  const studyMinutes = attemptRows.reduce((sum, item) => sum + item.minutes, 0);
  const successRate = totalQuestions
    ? (totalCorrect / totalQuestions) * 100
    : 0;
  const endOfToday = new Date(today);
  endOfToday.setHours(23, 59, 59, 999);
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  thirtyDaysAgo.setHours(0, 0, 0, 0);
  const attempts30d = attemptRows.filter(item => {
    const timestamp = new Date(item.createdAt).getTime();
    return (
      timestamp >= thirtyDaysAgo.getTime() && timestamp <= endOfToday.getTime()
    );
  });
  const questions30d = attempts30d.reduce((sum, item) => sum + item.total, 0);
  const correct30d = attempts30d.reduce((sum, item) => sum + item.correct, 0);
  const minutes30d = attempts30d.reduce((sum, item) => sum + item.minutes, 0);
  const successRate30d = questions30d ? (correct30d / questions30d) * 100 : 0;
  const weekStart = new Date(`${startDate}T00:00:00`).getTime();
  const weeklyQuestions = attemptRows
    .filter(item => new Date(item.createdAt).getTime() >= weekStart)
    .reduce((sum, item) => sum + item.total, 0);
  const modules = track.data?.modules ?? [];
  const nextModule = modules[0];
  const recentAchievement = gamification.data?.achievements?.[0];
  const streak = gamification.data?.profile?.streakDays;
  const xp = gamification.data?.profile?.xp;
  const level = gamification.data?.profile?.level;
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
                <span /> ROTA PRINCIPAL ·{" "}
                {track.data?.track?.exam || layerMeta[layer].label}
              </span>
              <h2>
                {track.data?.track?.title ||
                  (track.isLoading
                    ? "Carregando trilha…"
                    : "Sua trilha principal")}
              </h2>
              <p>
                {modules.length
                  ? `${modules.length} ${modules.length === 1 ? "aula publicada" : "aulas publicadas"}`
                  : track.isLoading
                    ? "Buscando conteúdo disponível"
                    : "Nenhuma aula publicada nesta camada"}
              </p>
            </div>
            <div className="route-percent">
              {modules.length}
              <small>{modules.length === 1 ? "aula" : "aulas"}</small>
            </div>
          </div>
          <div className="route-line">
            <span>
              {nextModule
                ? `Conteúdo disponível · ${nextModule.title}`
                : track.isLoading
                  ? "Carregando conteúdo…"
                  : "Explore os cursos publicados para esta camada."}
            </span>
          </div>
          <div className="route-next">
            <div className="route-next-icon">
              {nextModule ? (
                <Play size={14} fill="currentColor" />
              ) : (
                <BookOpen size={14} />
              )}
            </div>
            <div>
              <small>
                {nextModule ? "PRIMEIRA AULA PUBLICADA" : "CATÁLOGO DE CURSOS"}
              </small>
              <b>{nextModule?.title || "Ver cursos disponíveis"}</b>
            </div>
            <button onClick={() => onChange(nextModule ? "route" : "courses")}>
              <ArrowUpRight size={18} />
            </button>
          </div>
          <div className="route-orbit orbit-a" />
          <div className="route-orbit orbit-b" />
        </section>
        <aside className="focus-card">
          <div className="focus-head">
            <span>METAS DE HOJE</span>
            <Target size={17} />
          </div>
          <div className="focus-number">
            {goalsAvailable ? todayPlanned : "—"}
            <small>min</small>
          </div>
          <p>
            {todayGoals.length
              ? `${todayGoals.length} ${todayGoals.length === 1 ? "meta planejada" : "metas planejadas"} para hoje.`
              : !goalsAvailable
                ? "Entre na sua conta para consultar suas metas."
                : goals.isLoading
                  ? "Carregando suas metas de hoje."
                  : "Ainda não há metas cadastradas para hoje."}
          </p>
          <Progress value={todayPercent} />
          <div className="focus-foot">
            <span>
              {goalsAvailable ? `${todayCompleted} min concluídos` : "—"}
            </span>
            <b>
              {goalsAvailable
                ? `${Math.max(0, todayPlanned - todayCompleted)} min restantes`
                : "—"}
            </b>
          </div>
          <button className="focus-button" onClick={() => onChange("calendar")}>
            {todayGoals.length ? "Ver metas" : "Planejar o dia"}{" "}
            <ArrowUpRight size={15} />
          </button>
        </aside>
      </div>
      <section className="weekly-goal-card">
        <div>
          <span className="new-kicker">
            META SEMANAL · {startDate.slice(5).replace("-", "/")} —{" "}
            {endDate.slice(5).replace("-", "/")}
          </span>
          <h2>
            {weekly.data
              ? `${weeklyPercent}% do caminho percorrido.`
              : "Seu planejamento semanal."}
          </h2>
          <p>
            {weekly.data
              ? `${completed} de ${planned} minutos planejados já foram concluídos.`
              : user
                ? "Crie metas no calendário para acompanhar seu avanço real."
                : "Entre na sua conta para ver seu planejamento semanal."}
          </p>
        </div>
        <div className="weekly-goal-value">
          <b>{weekly.data ? `${weeklyPercent}%` : "—"}</b>
          <small>
            {weekly.data
              ? `${weekly.data.completedGoals}/${weekly.data.goalCount}`
              : "—"}{" "}
            metas
          </small>
        </div>
        <div className="weekly-goal-bar">
          <Progress value={weeklyPercent} />
          <span>
            {planned
              ? `${Math.max(0, planned - completed)} min restantes`
              : weekly.data
                ? "Nenhuma meta cadastrada"
                : "Dados indisponíveis"}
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
              {streak === undefined
                ? "entre para ver seus registros"
                : streak
                  ? `${streak} dias seguidos`
                  : "comece sua sequência"}
            </small>
          </span>
          <strong>{streak ? `${streak}d` : "—"}</strong>
        </div>
        <div>
          <span className="signal-index">02</span>
          <span>
            <b>Aproveitamento</b>
            <small>
              {!attemptsAvailable
                ? "entre para consultar suas tentativas"
                : totalQuestions
                  ? "nas tentativas salvas"
                  : "aguardando seu primeiro simulado"}
            </small>
          </span>
          <strong>
            {attemptsAvailable && totalQuestions
              ? `${successRate.toFixed(1)}%`
              : "—"}
          </strong>
        </div>
        <div>
          <span className="signal-index">03</span>
          <span>
            <b>Questões</b>
            <small>
              {attemptsAvailable ? "nesta semana" : "entre para consultar"}
            </small>
          </span>
          <strong>{attemptsAvailable ? `+${weeklyQuestions}` : "—"}</strong>
        </div>
        <div className="signal-note">
          <Sparkles size={15} />
          <span>
            Tempo registrado em tentativas
            <br />
            <b>{attemptsAvailable ? `${studyMinutes} min` : "—"}</b>
          </span>
        </div>
      </div>
      <div className="gamification-strip">
        <div className="level-badge">
          <Trophy size={18} />
          <span>
            <small>
              {level === undefined
                ? "GAMIFICAÇÃO"
                : `NÍVEL ${String(level).padStart(2, "0")}`}
            </small>
            <b>
              {level === undefined
                ? "Entre para ver seu progresso"
                : "Rumo à aprovação"}
            </b>
          </span>
        </div>
        <div className="xp-progress">
          {xp !== undefined && level !== undefined ? (
            <>
              <div>
                <span>{xp.toLocaleString("pt-BR")} XP</span>
                <b>de {(level * 500).toLocaleString("pt-BR")} XP</b>
              </div>
              <Progress value={Math.min(100, (xp % 500) / 5)} />
            </>
          ) : (
            <span>Dados indisponíveis</span>
          )}
        </div>
        <div className="achievement">
          <span>✦</span>
          <div>
            <small>CONQUISTA RECENTE</small>
            <b>
              {recentAchievement?.title ||
                (gamification.data
                  ? "Nenhuma conquista registrada ainda"
                  : "Entre para ver suas conquistas")}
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
            {todayGoals.map(goal => (
              <Agenda
                key={goal.id}
                kind={
                  goal.activityType === "aula"
                    ? "AULA"
                    : goal.activityType === "questoes"
                      ? "QUESTÕES"
                      : "REVISÃO"
                }
                title={goal.title}
                detail={goal.moduleTitle || "Meta de estudo"}
                duration={`${goal.minutes} min`}
                icon={
                  goal.activityType === "aula" ? (
                    <BookOpen size={16} />
                  ) : (
                    <CircleHelp size={16} />
                  )
                }
                done={Boolean(goal.completed)}
                onClick={() =>
                  onChange(
                    goal.activityType === "aula"
                      ? "route"
                      : goal.activityType === "questoes"
                        ? "questions"
                        : "review"
                  )
                }
              />
            ))}
            {!todayGoals.length && (
              <div className="agenda-empty">
                {!goalsAvailable
                  ? "Entre na sua conta para ver sua agenda de hoje."
                  : goals.isLoading
                    ? "Carregando suas metas…"
                    : "Nenhuma meta planejada para hoje. Adicione uma pelo calendário."}
              </div>
            )}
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
            <b>{questions30d ? `${successRate30d.toFixed(1)}%` : "—"}</b>
            <span>
              <ArrowUpRight size={13} />{" "}
              {questions30d
                ? `${minutes30d} min registrados`
                : "sem tentativas no período"}
            </span>
            <small>média de acertos</small>
          </div>
          <div
            className="bars"
            aria-label="Tentativas registradas nos últimos 30 dias"
          >
            {attempts30d.length ? (
              Array.from({ length: 12 }, (_, index) => {
                const end =
                  endOfToday.getTime() -
                  Math.round(((11 - index) * 30 * 86400000) / 12);
                const start =
                  endOfToday.getTime() -
                  Math.round(((12 - index) * 30 * 86400000) / 12);
                const bucket = attempts30d.filter(item => {
                  const timestamp = new Date(item.createdAt).getTime();
                  return timestamp > start && timestamp <= end;
                });
                const total = bucket.reduce((sum, item) => sum + item.total, 0);
                const correct = bucket.reduce(
                  (sum, item) => sum + item.correct,
                  0
                );
                const height = total ? Math.max(5, (correct / total) * 100) : 0;
                return (
                  <i
                    key={index}
                    title={
                      total ? `${correct}/${total} acertos` : "Sem tentativas"
                    }
                    style={{ height: `${height}%` }}
                    className={index === 11 ? "today" : ""}
                  />
                );
              })
            ) : (
              <span className="chart-empty">
                Registre tentativas para ver sua evolução.
              </span>
            )}
          </div>
          <div className="bar-labels">
            <span>
              {new Date(today.getTime() - 30 * 86400000).toLocaleDateString(
                "pt-BR",
                { day: "2-digit", month: "short" }
              )}
            </span>
            <span>
              {today.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "short",
              })}
            </span>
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
