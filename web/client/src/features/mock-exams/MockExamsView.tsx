import { QuestionText } from "@/components/QuestionText";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Timer,
  X,
} from "lucide-react";
import { type LearningLayer } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";
import { exportStudyPdf } from "@/lib/exportStudyPdf";

type ExamQuestion = {
  id: number;
  board: string;
  subject: string;
  topic: string;
  difficulty: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

type PreparedExam = { questionIds: number[]; title: string } | null;

function parseOptions(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) &&
      parsed.every(item => typeof item === "string")
      ? parsed
      : [];
  } catch {
    return [];
  }
}

export function MockExamsView({
  layer,
  preparedExam,
  onExamStarted,
}: {
  layer: LearningLayer;
  preparedExam?: PreparedExam;
  onExamStarted?: () => void;
}) {
  const questionsQuery = trpc.content.questions.useQuery({});
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const attempt = trpc.attempts.record.useMutation();
  const attempts = trpc.attempts.list.useQuery({ layer });
  const [started, setStarted] = useState(false);
  const [complete, setComplete] = useState(false);
  const [seconds, setSeconds] = useState(40 * 60);
  const [activeIndex, setActiveIndex] = useState(0);
  const [sessionTitle, setSessionTitle] = useState("Simulado rápido");
  const [sessionLayer, setSessionLayer] = useState(layer);
  const [sessionQuestions, setSessionQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<{
    correct: number;
    total: number;
  } | null>(null);
  const [resultError, setResultError] = useState<string | null>(null);
  const sessionStartedAt = useRef(0);
  const autoFinishTriggered = useRef(false);

  const subjectNames = useMemo(
    () =>
      new Map(
        (subjectsQuery.data || []).map(subject => [subject.id, subject.name])
      ),
    [subjectsQuery.data]
  );
  const questionBank = useMemo<ExamQuestion[]>(
    () =>
      (questionsQuery.data || [])
        .map(question => ({
          id: question.id,
          board: question.board,
          subject:
            subjectNames.get(question.subjectId) ||
            `Disciplina ${question.subjectId}`,
          topic: question.topic,
          difficulty: question.difficulty,
          prompt: question.prompt,
          options: parseOptions(question.options),
          answerIndex: question.answerIndex,
          explanation: question.explanation,
        }))
        .filter(
          question =>
            question.options.length > 1 &&
            question.answerIndex >= 0 &&
            question.answerIndex < question.options.length
        ),
    [questionsQuery.data, subjectNames]
  );
  const preparedQuestions = useMemo(() => {
    if (!preparedExam?.questionIds.length) return [];
    const byId = new Map(questionBank.map(question => [question.id, question]));
    return preparedExam.questionIds
      .map(id => byId.get(id))
      .filter((question): question is ExamQuestion => Boolean(question));
  }, [preparedExam, questionBank]);
  const plannedQuestions = preparedExam
    ? preparedQuestions
    : questionBank.slice(0, 50);
  const currentQuestion = sessionQuestions[activeIndex];
  const currentAnswer = currentQuestion
    ? answers[currentQuestion.id]
    : undefined;

  const finishExam = useCallback(() => {
    if (!started || !sessionQuestions.length || attempt.isPending) return;
    const subjectBreakdown: Record<string, { correct: number; total: number }> =
      {};
    let correct = 0;
    const incorrectQuestionIds: number[] = [];

    for (const question of sessionQuestions) {
      const isCorrect = answers[question.id] === question.answerIndex;
      if (isCorrect) correct += 1;
      else incorrectQuestionIds.push(question.id);
      const current = subjectBreakdown[question.subject] || {
        correct: 0,
        total: 0,
      };
      current.total += 1;
      if (isCorrect) current.correct += 1;
      subjectBreakdown[question.subject] = current;
    }

    const minutes = Math.max(
      0,
      Math.ceil((Date.now() - sessionStartedAt.current) / 60_000)
    );
    setResultError(null);
    attempt.mutate(
      {
        title: sessionTitle,
        correct,
        total: sessionQuestions.length,
        minutes,
        subjectBreakdown,
        incorrectQuestionIds,
        layer: sessionLayer,
      },
      {
        onSuccess: () => {
          setResult({ correct, total: sessionQuestions.length });
          setStarted(false);
          setComplete(true);
          void attempts.refetch();
        },
        onError: error =>
          setResultError(
            error.message || "Não foi possível salvar o resultado."
          ),
      }
    );
  }, [
    answers,
    attempt,
    attempts,
    sessionLayer,
    sessionQuestions,
    sessionTitle,
    started,
  ]);

  useEffect(() => {
    if (!started) return;
    if (seconds <= 0) {
      if (!autoFinishTriggered.current) {
        autoFinishTriggered.current = true;
        finishExam();
      }
      return;
    }
    const id = window.setTimeout(() => setSeconds(value => value - 1), 1000);
    return () => window.clearTimeout(id);
  }, [finishExam, seconds, started]);

  const startExam = () => {
    if (!plannedQuestions.length) return;
    setSessionQuestions(plannedQuestions);
    setSessionTitle(preparedExam?.title || "Simulado rápido");
    setSessionLayer(layer);
    setAnswers({});
    setActiveIndex(0);
    setSeconds(40 * 60);
    setResult(null);
    setResultError(null);
    sessionStartedAt.current = Date.now();
    autoFinishTriggered.current = false;
    setComplete(false);
    setStarted(true);
    onExamStarted?.();
  };

  const leaveWithoutSaving = () => {
    setStarted(false);
    setSessionQuestions([]);
    setAnswers({});
    setActiveIndex(0);
    setSeconds(40 * 60);
    setResultError(null);
  };

  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  const history = attempts.data || [];
  const answeredCount = sessionQuestions.reduce(
    (count, question) => count + (answers[question.id] === undefined ? 0 : 1),
    0
  );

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
                history.length
                  ? history
                      .map(
                        row =>
                          `${row.title} · ${row.total ? Math.round((row.correct / row.total) * 100) : 0}%`
                      )
                      .join("\n")
                  : "Ainda não há tentativas salvas."
              )
            }
          >
            Exportar simulados em PDF
          </Button>
        }
      />
      {!started && !complete ? (
        <>
          <div className="mock-feature">
            <div>
              <span className="route-label">
                <span />{" "}
                {preparedExam ? "SIMULADO PERSONALIZADO" : "SIMULADO RÁPIDO"}
              </span>
              <h2>{preparedExam?.title || "Conhecimentos Gerais"}</h2>
              <p>
                {questionsQuery.isLoading
                  ? "Carregando questões do banco..."
                  : plannedQuestions.length
                    ? `${plannedQuestions.length} questões reais do banco de questões. Respostas e resultado serão salvos ao finalizar.`
                    : "Não há questões disponíveis para montar este simulado. Tente outro perfil ou verifique a importação do conteúdo."}
              </p>
              <div className="mock-meta">
                <span>
                  <Timer size={15} /> 40 min
                </span>
                <span>
                  <CircleHelp size={15} /> {plannedQuestions.length} questões
                </span>
                <span>
                  <BarChart3 size={15} />{" "}
                  {
                    new Set(plannedQuestions.map(question => question.subject))
                      .size
                  }{" "}
                  disciplinas
                </span>
              </div>
              {questionsQuery.isError && (
                <p role="alert">
                  Não foi possível carregar o banco de questões:{" "}
                  {questionsQuery.error.message}
                </p>
              )}
              <Button
                className="paper-button"
                disabled={
                  questionsQuery.isLoading ||
                  subjectsQuery.isLoading ||
                  plannedQuestions.length === 0
                }
                onClick={startExam}
              >
                Começar simulado <ArrowUpRight size={16} />
              </Button>
            </div>
            <div className="mock-index">
              {String(plannedQuestions.length).padStart(2, "0")}
              <small>questões</small>
            </div>
          </div>
          <div className="section-head mock-history">
            <div>
              <span className="new-kicker">HISTÓRICO DE TENTATIVAS</span>
              <h3>Seu progresso registrado.</h3>
            </div>
          </div>
          <div className="attempts">
            {history.length ? (
              history.slice(0, 5).map(row => (
                <div key={row.id}>
                  <b>
                    {row.total
                      ? `${Math.round((row.correct / row.total) * 100)}%`
                      : "—"}
                  </b>
                  <span>
                    {row.title} · {row.correct}/{row.total} acertos ·{" "}
                    {new Date(row.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            ) : (
              <p>
                {attempts.isLoading
                  ? "Carregando histórico..."
                  : "Nenhuma tentativa registrada ainda."}
              </p>
            )}
          </div>
        </>
      ) : started ? (
        <div className="mock-running">
          <span className="route-label">
            <span /> SIMULADO EM ANDAMENTO · {minutes}:{secs}
          </span>
          <h2>
            Questão {activeIndex + 1}{" "}
            <small>de {sessionQuestions.length}</small>
          </h2>
          <Progress
            value={((activeIndex + 1) / sessionQuestions.length) * 100}
          />
          {currentQuestion && (
            <>
              <div className="paper-meta">
                <span>{currentQuestion.subject}</span>
                <small>
                  {currentQuestion.board} · {currentQuestion.difficulty} ·{" "}
                  {currentQuestion.topic}
                </small>
              </div>
              <p><QuestionText text={currentQuestion.prompt} /></p>
              {currentQuestion.options.map((option, index) => (
                <button
                  key={`${currentQuestion.id}-${index}`}
                  className={currentAnswer === index ? "selected" : ""}
                  aria-pressed={currentAnswer === index}
                  disabled={attempt.isPending || seconds <= 0}
                  onClick={() =>
                    setAnswers(previous => ({
                      ...previous,
                      [currentQuestion.id]: index,
                    }))
                  }
                >
                  <i>{String.fromCharCode(65 + index)}</i>
                  <QuestionText text={option} />
                  {currentAnswer === index && <Check size={16} />}
                </button>
              ))}
            </>
          )}
          <p>
            {answeredCount} de {sessionQuestions.length} respondidas. Questões
            sem resposta contarão como incorretas.
          </p>
          {resultError && (
            <p role="alert">Erro ao salvar o resultado: {resultError}</p>
          )}
          <div className="mock-actions">
            <Button
              variant="outline"
              className="new-outline"
              onClick={leaveWithoutSaving}
            >
              <X size={16} /> Sair sem salvar
            </Button>
            <div>
              <Button
                variant="outline"
                className="new-outline"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex(index => Math.max(0, index - 1))}
              >
                <ChevronLeft size={16} /> Anterior
              </Button>
              {activeIndex < sessionQuestions.length - 1 && seconds > 0 ? (
                <Button
                  className="new-primary"
                  onClick={() => setActiveIndex(index => index + 1)}
                >
                  Próxima <ChevronRight size={16} />
                </Button>
              ) : (
                <Button
                  className="new-primary"
                  disabled={attempt.isPending}
                  onClick={finishExam}
                >
                  {attempt.isPending ? "Salvando..." : "Finalizar e salvar"}
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mock-running">
          <span className="route-label">
            <span /> RESULTADO REGISTRADO
          </span>
          <h2>
            {result?.correct}/{result?.total} acertos
          </h2>
          <p>
            {result?.total
              ? Math.round(((result?.correct || 0) / result.total) * 100)
              : 0}
            % de aproveitamento. O resultado já está no seu histórico.
          </p>
          <div className="mock-actions">
            <Button className="new-primary" onClick={() => setComplete(false)}>
              Voltar aos simulados
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
