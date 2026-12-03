import { shuffled } from "@/lib/shuffled";
import { QuestionText } from "@/components/QuestionText";
import { useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { type LearningLayer, type View } from "@/app/types";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  readLocalRecord,
  saveLocalRecord,
  scoreAnswer,
  type RoundSummary,
} from "./protected-round";
import { resolveQuestionContent, splitParagraphs } from "./supporting-text";
import {
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Dices,
  Lightbulb,
  LockKeyhole,
  Shield,
  SkipForward,
  Snowflake,
  Sparkles,
  Wand2,
} from "lucide-react";
import "./random-questions.css";

type Question = {
  id: number;
  supportingText: string | null;
  prompt: string;
  topic: string;
  board: string;
  difficulty: string;
  subjectId: number;
  options: string[];
  answer: number;
  explanation: string;
};

function parseOptions(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.every(item => typeof item === "string")
      ? parsed
      : [];
  } catch {
    return [];
  }
}

export function RandomQuestionsView({
  layer,
  onChange,
}: {
  layer: LearningLayer;
  onChange?: (view: View) => void;
}) {
  const query = trpc.content.questions.useQuery({});
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const recordAnswer = trpc.attempts.record.useMutation();
  const reviewMutation = trpc.review.add.useMutation();
  const [order, setOrder] = useState<number[]>([]);
  const [position, setPosition] = useState(0);
  const [protectedMode, setProtectedMode] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [status, setStatus] = useState<
    Record<number, "pending" | "saved" | "error">
  >({});
  const [savedForReview, setSavedForReview] = useState<Record<number, boolean>>(
    {}
  );
  const [supportOpen, setSupportOpen] = useState(true);
  const [assists, setAssists] = useState({
    eliminate: false,
    hint: false,
    postpone: false,
    skip: false,
    extraTime: false,
    freeze: false,
  });
  const [timedRound, setTimedRound] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [score, setScore] = useState(0);
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const { user } = useAuth();
  const [localRecord, setLocalRecord] = useState(() => readLocalRecord(null));
  const freezeNext = useRef(false);
  const finished = useRef(false);
  const skippedCount = useRef(0);
  const roundStartedAt = useRef(Date.now());
  const [eliminated, setEliminated] = useState<Record<number, number[]>>({});
  const [hints, setHints] = useState<Record<number, string>>({});
  const startedAt = useRef(Date.now());
  const submitted = useRef(new Set<number>());

  const questions: Question[] = (query.data || [])
    .map(item => {
      const resolved = resolveQuestionContent({
        prompt: item.prompt,
        supportingText: (item as { supportingText?: string | null })
          .supportingText,
      });
      return {
        id: item.id,
        supportingText: resolved.supportingText,
        prompt: resolved.prompt,
        topic: item.topic,
        board: item.board,
        difficulty: item.difficulty,
        subjectId: item.subjectId,
        options: parseOptions(item.options),
        answer: item.answerIndex,
        explanation: item.explanation || "",
      };
    })
    .filter(
      item =>
        item.options.length > 1 &&
        item.answer >= 0 &&
        item.answer < item.options.length
    );

  useEffect(() => {
    if (questions.length) {
      setOrder(shuffled(questions.map(question => question.id)));
      setPosition(0);
      setAnswers({});
      setStatus({});
      submitted.current.clear();
      setAssists({
        eliminate: false,
        hint: false,
        postpone: false,
        skip: false,
        extraTime: false,
        freeze: false,
      });
      finished.current = false;
      setSummary(null);
      setScore(0);
      setSecondsLeft(300);
      freezeNext.current = false;
      skippedCount.current = 0;
      roundStartedAt.current = Date.now();
      setEliminated({});
      setHints({});
    }
    // Reload ordering when the content catalog changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data]);

  useEffect(() => {
    setLocalRecord(readLocalRecord(user?.id));
  }, [user?.id]);

  const questionById = new Map(
    questions.map(question => [question.id, question])
  );
  const question = questionById.get(order[position]);
  const subjectName = question
    ? subjectsQuery.data?.find(subject => subject.id === question.subjectId)
        ?.name || `Disciplina ${question.subjectId}`
    : "";
  const selectedAnswer = question ? answers[question.id] : undefined;

  useEffect(() => {
    setSupportOpen(true);
  }, [question?.id]);

  const answeredCount = Object.keys(answers).length;
  const correctCount = Object.entries(answers).reduce(
    (count, [id, choice]) =>
      count + (questionById.get(Number(id))?.answer === choice ? 1 : 0),
    0
  );
  const wrongCount = answeredCount - correctCount;
  const progressPercent = order.length
    ? Math.min(100, Math.round(((position + (selectedAnswer !== undefined ? 1 : 0)) / order.length) * 100))
    : 0;

  useEffect(() => {
    if (!protectedMode || !timedRound || !question || finished.current) return;
    const timer = window.setInterval(
      () => setSecondsLeft(value => Math.max(0, value - 1)),
      1000
    );
    return () => window.clearInterval(timer);
  }, [protectedMode, timedRound, question, summary, answers, score]);

  const finishRound = () => {
    if (finished.current) return;
    finished.current = true;
    const answered = Object.keys(answers).length;
    const correct = Object.entries(answers).reduce(
      (n, [id, choice]) =>
        n + (questionById.get(Number(id))?.answer === choice ? 1 : 0),
      0
    );
    const result: RoundSummary = {
      answered,
      correct,
      incorrect: answered - correct,
      skipped: Math.max(0, order.length - answered),
      durationSeconds: Math.max(
        0,
        Math.floor((Date.now() - roundStartedAt.current) / 1000)
      ),
      score,
    };
    result.skipped =
      skippedCount.current +
      Math.max(0, questions.length - answered - skippedCount.current);
    setSummary(result);
    setLocalRecord(saveLocalRecord(user?.id, result));
  };

  useEffect(() => {
    if (protectedMode && timedRound && secondsLeft === 0 && !finished.current) {
      finishRound();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, protectedMode, timedRound]);

  const answer = (choice: number) => {
    if (
      !question ||
      selectedAnswer !== undefined ||
      submitted.current.has(question.id) ||
      eliminated[question.id]?.includes(choice)
    ) {
      return;
    }
    submitted.current.add(question.id);
    // Local-only state is the entire protected-mode behavior: never invoke a mutation.
    setAnswers(previous => ({ ...previous, [question.id]: choice }));
    if (protectedMode) {
      setScore(value =>
        scoreAnswer(value, choice === question.answer, freezeNext.current)
      );
      freezeNext.current = false;
      return;
    }
    setStatus(previous => ({ ...previous, [question.id]: "pending" }));
    const correct = choice === question.answer;
    const minutes = Math.max(
      0,
      Math.floor((Date.now() - startedAt.current) / 60_000)
    );
    recordAnswer.mutate(
      {
        title: `Pergunta aleatória: ${String(question.topic || "Questão").slice(0, 160)}`,
        correct: correct ? 1 : 0,
        total: 1,
        minutes,
        subjectBreakdown: {
          [subjectName]: { correct: correct ? 1 : 0, total: 1 },
        },
        incorrectQuestionIds: correct ? [] : [question.id],
        layer,
      },
      {
        onSuccess: () =>
          setStatus(previous => ({ ...previous, [question.id]: "saved" })),
        onError: () =>
          setStatus(previous => ({ ...previous, [question.id]: "error" })),
      }
    );
  };

  const reshuffle = () => {
    setOrder(shuffled(questions.map(item => item.id)));
    setPosition(0);
    setAnswers({});
    setStatus({});
    submitted.current.clear();
    setAssists({
      eliminate: false,
      hint: false,
      postpone: false,
      skip: false,
      extraTime: false,
      freeze: false,
    });
    finished.current = false;
    setSummary(null);
    setScore(0);
    setSecondsLeft(300);
    freezeNext.current = false;
    skippedCount.current = 0;
    roundStartedAt.current = Date.now();
    setEliminated({});
    setHints({});
    startedAt.current = Date.now();
  };

  const next = () => {
    if (!order.length) return;
    if (position >= order.length - 1) {
      if (protectedMode) finishRound();
      return;
    }
    setPosition(value => value + 1);
    startedAt.current = Date.now();
  };

  useEffect(() => {
    if (!question || summary) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (selectedAnswer === undefined) {
        const key = event.key.toLowerCase();
        const numericIndex = Number(key) - 1;
        const letterIndex = "abcde".indexOf(key);
        const index =
          numericIndex >= 0 && numericIndex < 5
            ? numericIndex
            : letterIndex >= 0
              ? letterIndex
              : -1;
        if (index >= 0 && index < question.options.length) {
          event.preventDefault();
          answer(index);
        }
      } else if (event.key === "Enter" || event.key === "ArrowRight") {
        event.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question?.id, selectedAnswer, summary, position, order.length]);

  const useExtraTime = () => {
    if (!protectedMode || !timedRound || assists.extraTime || !question) return;
    setSecondsLeft(value => value + 60);
    setAssists(value => ({ ...value, extraTime: true }));
  };
  const useFreeze = () => {
    if (!protectedMode || assists.freeze || !question) return;
    freezeNext.current = true;
    setAssists(value => ({ ...value, freeze: true }));
  };
  const useEliminate = () => {
    if (!protectedMode || !question || assists.eliminate) return;
    const wrong = shuffled(
      question.options
        .map((_, index) => index)
        .filter(index => index !== question.answer)
    ).slice(0, 2);
    if (wrong.length < 2) return;
    setEliminated(previous => ({ ...previous, [question.id]: wrong }));
    setAssists(previous => ({ ...previous, eliminate: true }));
  };

  const useHint = () => {
    if (!protectedMode || !question || assists.hint) return;
    const topic = question.topic?.trim();
    const hint = topic
      ? `Pista: concentre-se no conceito de “${topic}” e identifique o princípio geral que a questão está avaliando.`
      : "Pista: identifique o conceito central do enunciado e elimine opções que não se relacionam com ele.";
    setHints(previous => ({ ...previous, [question.id]: hint }));
    setAssists(previous => ({ ...previous, hint: true }));
  };

  const postpone = () => {
    if (
      !protectedMode ||
      !question ||
      assists.postpone ||
      selectedAnswer !== undefined ||
      position >= order.length - 1
    ) {
      return;
    }
    setOrder(previous => [
      ...previous.slice(0, position),
      ...previous.slice(position + 1),
      question.id,
    ]);
    setPosition(value => value + 1);
    setAssists(value => ({ ...value, postpone: true }));
    startedAt.current = Date.now();
  };

  const skip = () => {
    if (!protectedMode || !question || assists.skip || selectedAnswer !== undefined)
      return;
    skippedCount.current += 1;
    setOrder(previous => [
      ...previous.slice(0, position),
      ...previous.slice(position + 1),
    ]);
    setAssists(value => ({ ...value, skip: true }));
    startedAt.current = Date.now();
  };

  const saveReview = () => {
    if (!question || protectedMode || savedForReview[question.id]) return;
    reviewMutation.mutate(
      { questionId: question.id },
      {
        onSuccess: () =>
          setSavedForReview(previous => ({ ...previous, [question.id]: true })),
      }
    );
  };

  const supportingParagraphs = question?.supportingText
    ? splitParagraphs(question.supportingText)
    : [];

  return (
    <div className="new-page random-questions-page">
      <PageHeader
        kicker="PRÁTICA SEM FILTROS"
        title="Perguntas aleatórias"
        description="Uma rodada embaralhada com foco total na resolução."
      />

      <div className="rq-toolbar">
        <div className="rq-toolbar-left">
          <span className="rq-counter">
            {questions.length
              ? question
                ? `${position + 1} de ${order.length}`
                : "Rodada concluída"
              : "Banco de questões"}
          </span>
          {answeredCount > 0 && (
            <span
              className="rq-session-stats"
              aria-label={`Acertos: ${correctCount}, erros: ${wrongCount}`}
            >
              <b className="ok">✓ {correctCount}</b>
              <b className="err">✗ {wrongCount}</b>
            </span>
          )}
          {protectedMode && (
            <span className="rq-score-pill">Placar: {score}</span>
          )}
        </div>

        <div className="rq-toolbar-right">
          {protectedMode && (
            <label
              className="rq-timer-pill"
              title="Rodada cronometrada de 5 minutos"
            >
              <input
                type="checkbox"
                checked={timedRound}
                onChange={event => {
                  setTimedRound(event.target.checked);
                  setSecondsLeft(300);
                }}
              />
              <Clock3 size={13} />
              {timedRound && question ? (
                <strong role="timer">
                  {Math.floor(secondsLeft / 60)}:
                  {String(secondsLeft % 60).padStart(2, "0")}
                </strong>
              ) : (
                <span>5 min</span>
              )}
            </label>
          )}

          <label
            className={`rq-protected-pill ${protectedMode ? "is-active" : ""}`}
            title={
              protectedMode
                ? "Modo protegido ativo: respostas ficam apenas nesta tela, sem alterar histórico, XP ou estatísticas."
                : "Ativar modo protegido: treine sem registrar respostas no histórico ou estatísticas."
            }
          >
            <input
              type="checkbox"
              checked={protectedMode}
              onChange={event => setProtectedMode(event.target.checked)}
              aria-label="Ativar Modo protegido"
            />
            <Shield size={13} />
            <span>Modo protegido</span>
            <span className="rq-switch" aria-hidden="true" />
          </label>

          <Button
            variant="outline"
            size="sm"
            onClick={reshuffle}
            disabled={!questions.length}
          >
            <Dices size={14} /> Embaralhar
          </Button>
        </div>
      </div>

      {order.length > 0 && (
        <div
          className="rq-progress-track"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso da rodada"
        >
          <div
            className="rq-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}

      {query.isLoading ? (
        <div className="rq-state" role="status">
          Carregando questões do banco…
        </div>
      ) : null}
      {query.isError ? (
        <div className="rq-state rq-error" role="alert">
          Não foi possível carregar as questões. Tente novamente.{" "}
          <Button variant="outline" onClick={() => void query.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : null}
      {!query.isLoading && !query.isError && questions.length === 0 ? (
        <div className="rq-state">
          Nenhuma questão com alternativas válidas está disponível no banco.
        </div>
      ) : null}

      {protectedMode && summary && (
        <section className="rq-state rq-complete" aria-live="polite">
          <strong>Resumo da rodada</strong>
          <p>
            Respondidas {summary.answered} · corretas {summary.correct} ·
            incorretas {summary.incorrect} · puladas {summary.skipped}
          </p>
          <p>
            Duração {Math.floor(summary.durationSeconds / 60)}:
            {String(summary.durationSeconds % 60).padStart(2, "0")} · pontuação{" "}
            {summary.score}
          </p>
          <p className="rq-record-note">
            Recorde local: melhor pontuação {localRecord.bestScore}, melhores
            acertos {localRecord.bestCorrect}, rodadas {localRecord.rounds}.
            Guardado apenas neste navegador.
          </p>
          <Button onClick={reshuffle}>
            <Dices size={16} /> Iniciar nova rodada protegida
          </Button>
        </section>
      )}

      {question && !summary && (
        <article className="rq-card" aria-labelledby="rq-question-title">
          <div className="rq-meta">
            <div className="rq-meta-left">
              <span className="rq-subject-pill">{subjectName}</span>
              <span className="rq-topic-inline">{question.topic || "Questão"}</span>
            </div>
            <span className="rq-board">
              {question.board || "Banco"} · {question.difficulty}
            </span>
          </div>

          {protectedMode && (
            <div className="rq-assist-strip" aria-label="Ajudas desta rodada">
              {timedRound && (
                <button
                  type="button"
                  className="rq-assist-chip"
                  onClick={useExtraTime}
                  disabled={assists.extraTime}
                >
                  <Clock3 size={12} /> +60s ({assists.extraTime ? "0" : "1"})
                </button>
              )}
              <button
                type="button"
                className="rq-assist-chip"
                onClick={useFreeze}
                disabled={assists.freeze}
                title="A próxima resposta não altera o placar"
              >
                <Snowflake size={12} /> Congelar ({assists.freeze ? "0" : "1"})
              </button>
              <button
                type="button"
                className="rq-assist-chip"
                onClick={useEliminate}
                disabled={assists.eliminate || selectedAnswer !== undefined}
              >
                <Wand2 size={12} /> Eliminar 2 ({assists.eliminate ? "0" : "1"})
              </button>
              <button
                type="button"
                className="rq-assist-chip"
                onClick={useHint}
                disabled={assists.hint || selectedAnswer !== undefined}
              >
                <Lightbulb size={12} /> Pista ({assists.hint ? "0" : "1"})
              </button>
              <button
                type="button"
                className="rq-assist-chip"
                onClick={postpone}
                disabled={
                  assists.postpone ||
                  selectedAnswer !== undefined ||
                  position >= order.length - 1
                }
              >
                <SkipForward size={12} /> Adiar ({assists.postpone ? "0" : "1"})
              </button>
            </div>
          )}

          {supportingParagraphs.length > 0 && (
            <section className="rq-support" aria-label="Texto de apoio">
              <button
                type="button"
                className="rq-support-toggle"
                onClick={() => setSupportOpen(open => !open)}
                aria-expanded={supportOpen}
              >
                <span className="rq-support-title">
                  <BookOpen size={14} /> Texto de apoio
                </span>
                <span className="rq-support-action">
                  {supportOpen ? "Ocultar" : "Ler texto"}
                  {supportOpen ? (
                    <ChevronUp size={15} />
                  ) : (
                    <ChevronDown size={15} />
                  )}
                </span>
              </button>
              {supportOpen && (
                <div className="rq-support-body">
                  {supportingParagraphs.map((paragraph, index) => (
                    <p key={index}>
                      <QuestionText text={paragraph} />
                    </p>
                  ))}
                </div>
              )}
            </section>
          )}

          <h2 id="rq-question-title">
            <QuestionText text={question.prompt} />
          </h2>

          <div className="rq-answers" role="group" aria-label="Alternativas">
            {question.options.map((option, index) => {
              const chosen = selectedAnswer === index;
              const correct =
                selectedAnswer !== undefined && index === question.answer;
              const isEliminated = Boolean(
                eliminated[question.id]?.includes(index)
              );
              return (
                <button
                  key={`${question.id}-${index}`}
                  type="button"
                  disabled={selectedAnswer !== undefined || isEliminated}
                  aria-pressed={chosen}
                  className={`${correct ? "correct" : ""} ${chosen && !correct ? "wrong" : ""} ${isEliminated ? "eliminated" : ""}`}
                  onClick={() => answer(index)}
                >
                  <i>{String.fromCharCode(65 + index)}</i>
                  <QuestionText text={option} />
                  {correct && <Check size={17} aria-label="Resposta correta" />}
                </button>
              );
            })}
          </div>

          {hints[question.id] && (
            <p className="rq-hint" role="status">
              {hints[question.id]}
            </p>
          )}

          {selectedAnswer !== undefined && (
            <div
              className={`rq-explanation ${selectedAnswer === question.answer ? "right" : "wrong"}`}
              role="status"
            >
              <div className="rq-explanation-head">
                <strong>
                  {selectedAnswer === question.answer
                    ? "Você acertou!"
                    : "Resposta incorreta."}
                </strong>
                <div className="rq-explanation-actions">
                  {!protectedMode && (
                    <button
                      type="button"
                      className="rq-inline-action"
                      onClick={saveReview}
                      disabled={
                        reviewMutation.isPending || savedForReview[question.id]
                      }
                    >
                      {savedForReview[question.id] ? (
                        <>
                          <BookmarkCheck size={13} /> Salvo na revisão
                        </>
                      ) : (
                        <>
                          <BookmarkPlus size={13} /> Revisar depois
                        </>
                      )}
                    </button>
                  )}
                  {onChange && (
                    <button
                      type="button"
                      className="rq-inline-action"
                      onClick={() => onChange("tutor")}
                    >
                      <Sparkles size={13} /> Abrir no Tutor
                    </button>
                  )}
                </div>
              </div>
              <p>
                <b>Resposta correta:</b>{" "}
                <QuestionText text={question.options[question.answer]} />
              </p>
              {question.explanation && (
                <p>
                  <QuestionText text={question.explanation} />
                </p>
              )}
              {protectedMode ? (
                <p className="rq-local">
                  <LockKeyhole size={13} /> Modo protegido: resposta mantida
                  apenas nesta tela.
                </p>
              ) : status[question.id] === "pending" ? (
                <p className="rq-sync-note">Salvando seu desempenho…</p>
              ) : status[question.id] === "saved" ? (
                <p className="rq-sync-note">
                  Resposta registrada no seu histórico.
                </p>
              ) : status[question.id] === "error" ? (
                <p role="alert">
                  Não foi possível salvar o desempenho. Tente novamente mais
                  tarde.
                </p>
              ) : null}
            </div>
          )}

          <footer className="rq-footer">
            <span className="rq-shortcut-hint">
              {selectedAnswer === undefined
                ? "Atalhos: A–E ou 1–5 para responder"
                : "Atalho: Enter ou → para avançar"}
            </span>
            <div className="rq-footer-actions">
              {protectedMode && selectedAnswer === undefined && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={skip}
                  disabled={assists.skip}
                >
                  Pular ({assists.skip ? "0" : "1"})
                </Button>
              )}
              <Button onClick={next} disabled={selectedAnswer === undefined}>
                {position === order.length - 1
                  ? "Fim da rodada"
                  : "Próxima pergunta"}{" "}
                <ArrowRight size={15} />
              </Button>
            </div>
          </footer>
        </article>
      )}

      {!query.isLoading &&
        !query.isError &&
        questions.length > 0 &&
        !question &&
        !summary && (
          <section className="rq-state rq-complete" role="status">
            <strong>Rodada concluída.</strong>
            <p>
              {Object.keys(answers).length} questões respondidas nesta rodada.
            </p>
            <Button onClick={reshuffle}>
              <Dices size={16} /> Iniciar nova rodada
            </Button>
          </section>
        )}
    </div>
  );
}
