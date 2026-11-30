import { useState } from "react";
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
import { type View } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

export function QuestionsView({ onChange }: { onChange: (v: View) => void }) {
  const { user } = useAuth();
  const isProfessor = user?.role === "professor" || user?.role === "admin";
  const query = trpc.content.questions.useQuery({});
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const review = trpc.review.add.useMutation();
  const list = (query.data || []).map(q => ({
    ...q,
    board: q.board,
    subject:
      subjectsQuery.data?.find(subject => subject.id === q.subjectId)?.name ||
      "Disciplina",
    options: JSON.parse(q.options) as string[],
    answer: q.answerIndex,
  }));
  const [selected, setSelected] = useState(0);
  const [answered, setAnswered] = useState<number | null>(null);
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
  const [board, setBoard] = useState("Todas");
  const [subject, setSubject] = useState("Todas");
  const [difficulty, setDifficulty] = useState("Todas");
  const filteredList = list.filter(
    (item: any) =>
      (board === "Todas" || item.board === board) &&
      (subject === "Todas" || item.subject === subject) &&
      (difficulty === "Todas" || item.difficulty === difficulty)
  );
  const commentsQuery = trpc.comments.list.useQuery(
    { questionId: Number(filteredList[selected]?.id || 0) },
    { enabled: Boolean(filteredList[selected]?.id) }
  );
  const q: any = filteredList[selected] || filteredList[0];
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
        <select
          value={board}
          onChange={e => {
            setBoard(e.target.value);
            setSelected(0);
          }}
        >
          <option>Todas</option>
          <option>CEBRASPE</option>
          <option>FGV</option>
          <option>FCC</option>
          <option>VUNESP</option>
        </select>
        <select
          value={subject}
          onChange={e => {
            setSubject(e.target.value);
            setSelected(0);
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
          }}
        >
          <option>Todas</option>
          <option>Básica</option>
          <option>Intermediária</option>
          <option>Avançada</option>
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
              {filteredList.map((item: any, i: number) => (
                <button
                  key={item.id}
                  className={i === selected ? "selected" : ""}
                  onClick={() => {
                    setSelected(i);
                    setAnswered(null);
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
              <h2>{q?.prompt}</h2>
              <div className="answers">
                {q?.options.map((option: string, i: number) => (
                  <button
                    key={option}
                    className={`${answered !== null && i === q.answer ? "correct" : ""} ${answered === i && i !== q.answer ? "wrong" : ""}`}
                    onClick={() => setAnswered(i)}
                  >
                    <i>{String.fromCharCode(65 + i)}</i>
                    <span>{option}</span>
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
                  <p>{q.explanation}</p>
                  <button
                    onClick={() => {
                      review.mutate({ questionId: q.id });
                      onChange("review");
                    }}
                  >
                    Salvar na revisão <Plus size={14} />
                  </button>
                </div>
              )}
              <div className="paper-footer">
                <span>
                  <Clock3 size={14} /> tempo médio 1min 20s
                </span>
                <span>
                  <Trophy size={14} /> vale 10 pontos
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
