import { useEffect, useMemo, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { QuestionText } from "@/components/QuestionText";
import { type LearningLayer, type View } from "@/app/types";
import {
  resolveQuestionContent,
  splitParagraphs,
} from "@/features/random-questions/supporting-text";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import "../random-questions/random-questions.css";
import "./specific-questions.css";

type SpecificQuestion = {
  id: number;
  organization: string;
  supportingText: string | null;
  prompt: string;
  topic: string;
  board: string;
  difficulty: string;
  subjectId: number;
  subjectName: string;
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

export function SpecificQuestionsView({
  layer,
  onChange,
}: {
  layer: LearningLayer;
  onChange?: (view: View) => void;
}) {
  const [organization, setOrganization] = useState("Todos");
  const [subject, setSubject] = useState("Todas");
  const [difficulty, setDifficulty] = useState("Todas");
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [status, setStatus] = useState<
    Record<number, "pending" | "saved" | "error">
  >({});
  const [savedForReview, setSavedForReview] = useState<Record<number, boolean>>(
    {}
  );
  const [supportOpen, setSupportOpen] = useState(true);
  const startedAt = useRef(Date.now());
  const submitted = useRef(new Set<number>());

  const query = trpc.content.questions.useQuery({ specificOnly: true });
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const recordAnswer = trpc.attempts.record.useMutation();
  const reviewMutation = trpc.review.add.useMutation();

  const allQuestions: SpecificQuestion[] = useMemo(
    () =>
      (query.data || [])
        .map(item => {
          const resolved = resolveQuestionContent({
            prompt: item.prompt,
            supportingText: (item as { supportingText?: string | null })
              .supportingText,
          });
          const subjectName =
            subjectsQuery.data?.find(s => s.id === item.subjectId)?.name ||
            `Disciplina ${item.subjectId}`;
          return {
            id: item.id,
            organization:
              (item as { organization?: string | null }).organization?.trim() ||
              "Órgão específico",
            supportingText: resolved.supportingText,
            prompt: resolved.prompt,
            topic: item.topic,
            board: item.board,
            difficulty: item.difficulty,
            subjectId: item.subjectId,
            subjectName,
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
        ),
    [query.data, subjectsQuery.data]
  );

  const organizations = useMemo(
    () => [
      "Todos",
      ...Array.from(new Set(allQuestions.map(q => q.organization))).sort(),
    ],
    [allQuestions]
  );

  const subjectOptions = useMemo(
    () => [
      "Todas",
      ...Array.from(new Set(allQuestions.map(q => q.subjectName))).sort(),
    ],
    [allQuestions]
  );

  const filteredQuestions = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return allQuestions.filter(item => {
      if (organization !== "Todos" && item.organization !== organization)
        return false;
      if (subject !== "Todas" && item.subjectName !== subject) return false;
      if (difficulty !== "Todas" && item.difficulty !== difficulty)
        return false;
      if (!term) return true;
      return `${item.prompt} ${item.topic} ${item.organization} ${item.board} ${item.subjectName}`
        .toLocaleLowerCase()
        .includes(term);
    });
  }, [allQuestions, organization, subject, difficulty, search]);

  useEffect(() => {
    setPosition(0);
  }, [organization, subject, difficulty, search]);

  const question = filteredQuestions[position];
  const selectedAnswer = question ? answers[question.id] : undefined;

  useEffect(() => {
    setSupportOpen(true);
    startedAt.current = Date.now();
  }, [question?.id]);

  const answeredCount = filteredQuestions.filter(
    item => answers[item.id] !== undefined
  ).length;
  const correctCount = filteredQuestions.filter(
    item => answers[item.id] === item.answer
  ).length;
  const wrongCount = answeredCount - correctCount;
  const progressPercent = filteredQuestions.length
    ? Math.min(
        100,
        Math.round(
          ((position + (selectedAnswer !== undefined ? 1 : 0)) /
            filteredQuestions.length) *
            100
        )
      )
    : 0;

  const answer = (choice: number) => {
    if (
      !question ||
      selectedAnswer !== undefined ||
      submitted.current.has(question.id)
    ) {
      return;
    }
    submitted.current.add(question.id);
    setAnswers(previous => ({ ...previous, [question.id]: choice }));
    setStatus(previous => ({ ...previous, [question.id]: "pending" }));
    const correct = choice === question.answer;
    const minutes = Math.max(
      0,
      Math.floor((Date.now() - startedAt.current) / 60_000)
    );
    recordAnswer.mutate(
      {
        title: `Específica (${question.organization}): ${String(question.topic || "Questão").slice(0, 120)}`,
        correct: correct ? 1 : 0,
        total: 1,
        minutes,
        subjectBreakdown: {
          [question.subjectName]: { correct: correct ? 1 : 0, total: 1 },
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

  const next = () => {
    if (position < filteredQuestions.length - 1) {
      setPosition(value => value + 1);
    }
  };

  const prev = () => {
    if (position > 0) {
      setPosition(value => value - 1);
    }
  };

  useEffect(() => {
    if (!question) return;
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
  }, [question?.id, selectedAnswer, position, filteredQuestions.length]);

  const saveReview = () => {
    if (!question || savedForReview[question.id]) return;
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
    <div className="new-page specific-questions-page">
      <PageHeader
        kicker="TREINAMENTO DIRECIONADO"
        title="Específicas por órgão"
        description="Questões exclusivas de órgãos e carreiras específicas, separadas do roll geral de questões e aleatórias."
      />

      <div className="sq-filters" role="search" aria-label="Filtrar específicas">
        <div className="sq-filter-field">
          <label htmlFor="sq-search">Buscar</label>
          <input
            id="sq-search"
            type="search"
            placeholder="Enunciado, órgão ou assunto…"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </div>
        <div className="sq-filter-field">
          <label htmlFor="sq-org">Órgão</label>
          <select
            id="sq-org"
            value={organization}
            onChange={event => setOrganization(event.target.value)}
          >
            {organizations.map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="sq-filter-field">
          <label htmlFor="sq-subject">Disciplina</label>
          <select
            id="sq-subject"
            value={subject}
            onChange={event => setSubject(event.target.value)}
          >
            {subjectOptions.map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="sq-filter-field">
          <label htmlFor="sq-difficulty">Dificuldade</label>
          <select
            id="sq-difficulty"
            value={difficulty}
            onChange={event => setDifficulty(event.target.value)}
          >
            {["Todas", "Básica", "Intermediária", "Avançada"].map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rq-toolbar">
        <div className="rq-toolbar-left">
          <span className="rq-counter">
            {filteredQuestions.length
              ? `${position + 1} de ${filteredQuestions.length}`
              : "0 questões"}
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
        </div>
      </div>

      {filteredQuestions.length > 0 && (
        <div
          className="rq-progress-track"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso nas questões específicas"
        >
          <div
            className="rq-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}

      {query.isLoading ? (
        <div className="rq-state" role="status">
          Carregando questões específicas…
        </div>
      ) : null}
      {query.isError ? (
        <div className="rq-state rq-error" role="alert">
          Não foi possível carregar as questões específicas.{" "}
          <Button variant="outline" onClick={() => void query.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : null}
      {!query.isLoading && !query.isError && filteredQuestions.length === 0 ? (
        <div className="rq-state">
          Nenhuma questão específica encontrada para os filtros selecionados.
        </div>
      ) : null}

      {question && (
        <article className="rq-card" aria-labelledby="sq-question-title">
          <div className="rq-meta">
            <div className="rq-meta-left">
              <span className="sq-org-badge">
                <Building2 size={12} /> {question.organization}
              </span>
              <span className="rq-subject-pill">{question.subjectName}</span>
              <span className="rq-topic-inline">
                {question.topic || "Questão"}
              </span>
            </div>
            <span className="rq-board">
              {question.board || "Banco"} · {question.difficulty}
            </span>
          </div>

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

          <h2 id="sq-question-title">
            <QuestionText text={question.prompt} />
          </h2>

          <div className="rq-answers" role="group" aria-label="Alternativas">
            {question.options.map((option, index) => {
              const chosen = selectedAnswer === index;
              const correct =
                selectedAnswer !== undefined && index === question.answer;
              return (
                <button
                  key={`${question.id}-${index}`}
                  type="button"
                  disabled={selectedAnswer !== undefined}
                  aria-pressed={chosen}
                  className={`${correct ? "correct" : ""} ${chosen && !correct ? "wrong" : ""}`}
                  onClick={() => answer(index)}
                >
                  <i>{String.fromCharCode(65 + index)}</i>
                  <QuestionText text={option} />
                  {correct && <Check size={17} aria-label="Resposta correta" />}
                </button>
              );
            })}
          </div>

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
              {status[question.id] === "pending" ? (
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
            <div className="sq-nav-actions">
              <Button
                variant="outline"
                size="sm"
                onClick={prev}
                disabled={position === 0}
              >
                <ArrowLeft size={14} /> Anterior
              </Button>
              <Button
                size="sm"
                onClick={next}
                disabled={position >= filteredQuestions.length - 1}
              >
                Próxima <ArrowRight size={14} />
              </Button>
            </div>
          </footer>
        </article>
      )}
    </div>
  );
}
