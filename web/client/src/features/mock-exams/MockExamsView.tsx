import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  CircleHelp,
  Timer,
} from "lucide-react";
import { type LearningLayer } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";
import { exportStudyPdf } from "@/lib/exportStudyPdf";

export function MockExamsView({ layer }: { layer: LearningLayer }) {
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
      <PageHeader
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
