import { QuestionText } from "@/components/QuestionText";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Check,
  CircleHelp,
  Clock3,
  Plus,
  Send,
  Timer,
  Trophy,
} from "lucide-react";
import { type LearningLayer, type View } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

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

export function QuestionsView({
  onChange,
  layer,
}: {
  onChange: (v: View) => void;
  layer: LearningLayer;
}) {
  const { user } = useAuth();
  const isProfessor = user?.role === "professor" || user?.role === "admin";
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(20);
  const [board, setBoard] = useState("Todas");
  const [subject, setSubject] = useState("Todas");
  const [difficulty, setDifficulty] = useState("Todas");
  const catalogQuery = trpc.content.questions.useQuery({});
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const selectedSubjectId = subjectsQuery.data?.find(
    item => item.name === subject
  )?.id;
  const query = trpc.content.questions.useQuery({
    ...(board !== "Todas" ? { board } : {}),
    ...(selectedSubjectId ? { subjectId: selectedSubjectId } : {}),
    ...(difficulty !== "Todas"
      ? { difficulty: difficulty as "Básica" | "Intermediária" | "Avançada" }
      : {}),
  });
  const review = trpc.review.add.useMutation();
  const recordAnswer = trpc.attempts.record.useMutation();
  const list = (query.data || [])
    .map(q => ({
      ...q,
      board: q.board,
      subject:
        subjectsQuery.data?.find(subject => subject.id === q.subjectId)?.name ||
        `Disciplina ${q.subjectId}`,
      options: parseOptions(q.options),
      answer: q.answerIndex,
    }))
    .filter(
      q => q.options.length > 1 && q.answer >= 0 && q.answer < q.options.length
    );
  const [selected, setSelected] = useState(0);
  const [answersByQuestion, setAnswersByQuestion] = useState<
    Record<number, number>
  >({});
  const [saveStatus, setSaveStatus] = useState<
    Record<number, { status: "pending" | "saved" | "error"; message?: string }>
  >({});
  const questionStartedAt = useRef(Date.now());
  const [comment, setComment] = useState("");
  const addComment = trpc.comments.add.useMutation({
    onSuccess: () => {
      commentsQuery.refetch();
      setComment("");
    },
  });
  const pinComment = trpc.professor.pinComment.useMutation({
    onSuccess: () => commentsQuery.refetch(),
  });
  const filteredList = list.filter((item: any) =>
    `${item.prompt} ${item.topic} ${item.subject} ${item.board}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase())
  );
  const pageList = filteredList.slice(0, visibleCount);
  const commentsQuery = trpc.comments.list.useQuery(
    { questionId: Number(filteredList[selected]?.id || 0) },
    { enabled: Boolean(filteredList[selected]?.id) }
  );
  const q: any = filteredList[selected] || filteredList[0];
  const answered = q ? (answersByQuestion[q.id] ?? null) : null;
  useEffect(() => {
    questionStartedAt.current = Date.now();
  }, [q?.id]);
  const submitAnswer = (answerIndex: number) => {
    if (!q || answersByQuestion[q.id] !== undefined) return;
    setAnswersByQuestion(previous => ({ ...previous, [q.id]: answerIndex }));
    setSaveStatus(previous => ({ ...previous, [q.id]: { status: "pending" } }));
    const isCorrect = answerIndex === q.answer;
    const minutes = Math.max(
      0,
      Math.floor((Date.now() - questionStartedAt.current) / 60_000)
    );
    recordAnswer.mutate(
      {
        title: `Prática: ${String(q.topic || "Questão").slice(0, 170)}`,
        correct: isCorrect ? 1 : 0,
        total: 1,
        minutes,
        subjectBreakdown: {
          [q.subject || "Disciplina"]: { correct: isCorrect ? 1 : 0, total: 1 },
        },
        incorrectQuestionIds: isCorrect ? [] : [q.id],
        layer,
      },
      {
        onSuccess: () =>
          setSaveStatus(previous => ({
            ...previous,
            [q.id]: { status: "saved" },
          })),
        onError: error =>
          setSaveStatus(previous => ({
            ...previous,
            [q.id]: { status: "error", message: error.message },
          })),
      }
    );
  };
  const submitComment = () => {
    if (q?.id && comment.trim())
      addComment.mutate({ questionId: q.id, body: comment.trim() });
  };
  return (
    <div className="new-page">
      <PageHeader
        kicker="BANCO DE QUESTÕES"
        title="Treine com intenção."
        description="Questões reais por banca, disciplina e dificuldade, com explicação para cada alternativa."
        action={
          <Button className="new-primary" onClick={() => onChange("mock")}>
            <Timer size={16} /> Simulado rápido
          </Button>
        }
      />
      <div className="advanced-filters">
        <span>FILTRAR POR</span>
        <input
          type="search"
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            setSelected(0);
            setVisibleCount(20);
          }}
          placeholder="Buscar enunciado, assunto ou banca..."
          aria-label="Buscar questões"
        />
        <select
          value={board}
          onChange={e => {
            setBoard(e.target.value);
            setSelected(0);
            setVisibleCount(20);
          }}
        >
          <option>Todas</option>
          {Array.from(
            new Set((catalogQuery.data || []).map(item => item.board))
          )
            .sort()
            .map(value => (
              <option key={value}>{value}</option>
            ))}
        </select>
        <select
          value={subject}
          onChange={e => {
            setSubject(e.target.value);
            setSelected(0);
            setVisibleCount(20);
          }}
        >
          <option>Todas</option>
          {(subjectsQuery.data || []).map(item => (
            <option key={item.id}>{item.name}</option>
          ))}
        </select>
        <select
          value={difficulty}
          onChange={e => {
            setDifficulty(e.target.value);
            setSelected(0);
            setVisibleCount(20);
          }}
        >
          <option>Todas</option>
          {Array.from(
            new Set((catalogQuery.data || []).map(item => item.difficulty))
          )
            .sort()
            .map(value => (
              <option key={value}>{value}</option>
            ))}
        </select>
      </div>
      <div className="questions-layout">
        {filteredList.length ? (
          <>
            <aside className="question-index">
              <div className="index-top">
                <b>{filteredList.length}</b>
                <span>questões neste filtro</span>
              </div>
              {pageList.map((item: any, i: number) => (
                <button
                  key={item.id}
                  className={i === selected ? "selected" : ""}
                  onClick={() => {
                    setSelected(i);
                  }}
                >
                  <small>
                    0{i + 1} · {item.subject}
                  </small>
                  <b>{item.topic}</b>
                </button>
              ))}
            </aside>
            <section className="question-paper">
              <div className="paper-meta">
                <span>{q?.subject}</span>
                <small>
                  QUESTÃO {String(q?.id).padStart(3, "0")} · {q?.board} ·{" "}
                  {q?.difficulty}
                </small>
              </div>
              <h2><QuestionText text={q?.prompt ?? ""} /></h2>
              <div className="answers">
                {q?.options.map((option: string, i: number) => (
                  <button
                    key={option}
                    className={`${answered !== null && i === q.answer ? "correct" : ""} ${answered === i && i !== q.answer ? "wrong" : ""}`}
                    disabled={answered !== null}
                    aria-pressed={answered === i}
                    onClick={() => submitAnswer(i)}
                  >
                    <i>{String.fromCharCode(65 + i)}</i>
                    <QuestionText text={option} />
                    {answered !== null && i === q.answer && <Check size={17} />}
                  </button>
                ))}
              </div>
              {answered !== null && (
                <div
                  className={`answer-note ${answered === q.answer ? "right" : "wrong-note"}`}
                >
                  <b>
                    {answered === q.answer ? "Você acertou." : "Vale revisar."}
                  </b>
                  <p><QuestionText text={q.explanation} /></p>
                  {saveStatus[q.id]?.status === "pending" && (
                    <p>Salvando sua resposta...</p>
                  )}
                  {saveStatus[q.id]?.status === "error" && (
                    <p role="alert">
                      A resposta foi marcada, mas não foi possível salvar o
                      desempenho: {saveStatus[q.id]?.message}
                    </p>
                  )}
                  {saveStatus[q.id]?.status === "saved" && (
                    <p>Resposta registrada no seu histórico de desempenho.</p>
                  )}
                  {answered === q.answer && (
                    <button
                      onClick={() => {
                        review.mutate({ questionId: q.id });
                        onChange("review");
                      }}
                    >
                      Salvar na revisão <Plus size={14} />
                    </button>
                  )}
                </div>
              )}
              <div className="paper-footer">
                <span>
                  <Clock3 size={14} /> tempo médio 1min 20s
                </span>
                <span>
                  <Trophy size={14} /> desempenho registrado por resposta
                </span>
              </div>
              <div className="question-comments">
                <div className="section-head">
                  <div>
                    <span className="new-kicker">COMUNIDADE & PROFESSORES</span>
                    <h3>Dicas, resoluções e mnemônicos</h3>
                  </div>
                  <span>{commentsQuery.data?.length || 0} contribuições</span>
                </div>
                {commentsQuery.data?.length ? (
                  commentsQuery.data.map((item: any) => (
                    <p key={item.id}>
                      <b>
                        {item.author || "Aluno Trivia"}
                        {item.authorRole === "professor" ||
                        item.authorRole === "admin"
                          ? " · Professor"
                          : ""}
                        {item.isPinned ? " · ★ Resolução fixada" : ""}
                      </b>
                      {item.body}
                      {isProfessor && (
                        <button
                          className="under-link"
                          style={{ marginLeft: 8 }}
                          onClick={() =>
                            pinComment.mutate({
                              commentId: item.id,
                              pinned: !item.isPinned,
                            })
                          }
                        >
                          {item.isPinned ? "Desafixar" : "Fixar explicação"}
                        </button>
                      )}
                    </p>
                  ))
                ) : (
                  <p>Seja o primeiro a registrar uma dica para esta questão.</p>
                )}
                <div className="comment-form">
                  <input
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder={
                      isProfessor
                        ? "Registrar resolução ou dica como Professor..."
                        : "Compartilhe uma dica para esta questão..."
                    }
                  />
                  <button
                    onClick={submitComment}
                    disabled={addComment.isPending}
                  >
                    <Send size={15} />
                  </button>
                </div>
              </div>
              {filteredList.length > visibleCount && (
                <Button
                  variant="outline"
                  onClick={() => setVisibleCount(count => count + 20)}
                >
                  Carregar mais questões ({filteredList.length - visibleCount}{" "}
                  restantes)
                </Button>
              )}
            </section>
          </>
        ) : (
          <div className="materials-empty">
            <CircleHelp size={22} />
            <b>Nenhuma questão encontrada.</b>
            <p>Ajuste os filtros ou aguarde o carregamento do catálogo.</p>
          </div>
        )}
      </div>
    </div>
  );
}
