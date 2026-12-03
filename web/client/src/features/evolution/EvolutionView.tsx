import { Link } from "wouter";
import { pathForView } from "@/app/nav";
import { trpc } from "@/lib/trpc";
import { TrendingUp } from "lucide-react";
import { layerMeta } from "@/app/layers";
import { type LearningLayer } from "@/app/types";
import {
  learningLayerOrder,
  layerMinQuestions,
  layerPassPercent,
} from "@shared/learningLayers";
import { PageHeader } from "@/components/PageHeader";

export function EvolutionView({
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
  const readiness = progress.data?.readiness?.[layer] ?? 0;
  const nextLayer = learningLayerOrder[learningLayerOrder.indexOf(layer) + 1];
  const qualified = readiness >= layerPassPercent;
  const remaining = Math.max(0, layerPassPercent - readiness);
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
      <PageHeader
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
              {!unlocked.includes(key)
                ? "Bloqueada"
                : key === "trivia"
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
              ? qualified
                ? `Você já atingiu o marco para liberar ${layerMeta[nextLayer].label}.`
                : `Faltam ${remaining} pontos para alcançar os ${layerPassPercent}% necessários para liberar ${layerMeta[nextLayer].label}.`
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
              ? `Acerte pelo menos ${layerPassPercent}% em uma avaliação completa de ${layerMinQuestions} ou mais questões distintas desta camada.`
              : "Agora o foco é transformar desempenho em aprovação com simulados e revisão."}
          </p>
          <div className="unlock-progress">
            <div>
              <span>Melhor avaliação válida</span>
              <b>{readiness}%</b>
            </div>
            <i>
              <em style={{ width: `${Math.min(100, readiness)}%` }} />
            </i>
            <small>
              {nextLayer
                ? `${Math.min(100, readiness)} de ${layerPassPercent} pontos necessários`
                : "Marco final alcançado"}
            </small>
          </div>
          {nextLayer && !qualified && (
            <Link className="new-outline" href={pathForView("mock")}>
              Abrir avaliação da camada
            </Link>
          )}
          {nextLayer && (
            <div className={`unlock-callout ${qualified ? "ready" : ""}`}>
              <span>{qualified ? "✓" : "→"}</span>
              <p>
                {qualified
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
