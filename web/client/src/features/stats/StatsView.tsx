import { trpc } from "@/lib/trpc";
import { type LearningLayer } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

export function StatsView({ layer }: { layer: LearningLayer }) {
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
      <PageHeader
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
