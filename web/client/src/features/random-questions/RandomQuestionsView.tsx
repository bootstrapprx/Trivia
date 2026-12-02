import { useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { type LearningLayer } from "@/app/types";
import { AlertTriangle, Check, Dices, LockKeyhole, Shield, ShieldOff } from "lucide-react";
import "./random-questions.css";

type Question = {
  id: number;
  prompt: string;
  topic: string;
  board: string;
  difficulty: string;
  subjectId: number;
  options: string[];
  answer: number;
  explanation: string;
};

function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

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

export function RandomQuestionsView({ layer }: { layer: LearningLayer }) {
  const query = trpc.content.questions.useQuery({});
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const recordAnswer = trpc.attempts.record.useMutation();
  const [order, setOrder] = useState<number[]>([]);
  const [position, setPosition] = useState(0);
  const [protectedMode, setProtectedMode] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [status, setStatus] = useState<Record<number, "pending" | "saved" | "error">>({});
  const [assists, setAssists] = useState({ eliminate: false, hint: false, postpone: false, skip: false });
  const [eliminated, setEliminated] = useState<Record<number, number[]>>({});
  const [hints, setHints] = useState<Record<number, string>>({});
  const startedAt = useRef(Date.now());
  const submitted = useRef(new Set<number>());

  const questions: Question[] = (query.data || [])
    .map(item => ({
      id: item.id,
      prompt: item.prompt,
      topic: item.topic,
      board: item.board,
      difficulty: item.difficulty,
      subjectId: item.subjectId,
      options: parseOptions(item.options),
      answer: item.answerIndex,
      explanation: item.explanation || "",
    }))
    .filter(item => item.options.length > 1 && item.answer >= 0 && item.answer < item.options.length);

  useEffect(() => {
    if (questions.length) {
      setOrder(shuffled(questions.map(question => question.id)));
      setPosition(0);
      setAnswers({});
      setStatus({});
      submitted.current.clear();
      setAssists({ eliminate: false, hint: false, postpone: false, skip: false });
      setEliminated({});
      setHints({});
    }
    // Reload ordering when the content catalog changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data]);

  const questionById = new Map(questions.map(question => [question.id, question]));
  const question = questionById.get(order[position]);
  const subjectName = question
    ? subjectsQuery.data?.find(subject => subject.id === question.subjectId)?.name || `Disciplina ${question.subjectId}`
    : "";
  const selectedAnswer = question ? answers[question.id] : undefined;

  const answer = (choice: number) => {
    if (!question || selectedAnswer !== undefined || submitted.current.has(question.id)) return;
    submitted.current.add(question.id);
    // Local-only state is the entire protected-mode behavior: never invoke a mutation.
    setAnswers(previous => ({ ...previous, [question.id]: choice }));
    if (protectedMode) return;
    setStatus(previous => ({ ...previous, [question.id]: "pending" }));
    const correct = choice === question.answer;
    const minutes = Math.max(0, Math.floor((Date.now() - startedAt.current) / 60_000));
    recordAnswer.mutate(
      {
        title: `Pergunta aleatória: ${String(question.topic || "Questão").slice(0, 160)}`,
        correct: correct ? 1 : 0,
        total: 1,
        minutes,
        subjectBreakdown: { [subjectName]: { correct: correct ? 1 : 0, total: 1 } },
        incorrectQuestionIds: correct ? [] : [question.id],
        layer,
      },
      {
        onSuccess: () => setStatus(previous => ({ ...previous, [question.id]: "saved" })),
        onError: () => setStatus(previous => ({ ...previous, [question.id]: "error" })),
      }
    );
  };

  const reshuffle = () => {
    setOrder(shuffled(questions.map(item => item.id)));
    setPosition(0);
    setAnswers({});
    setStatus({});
    submitted.current.clear();
    setAssists({ eliminate: false, hint: false, postpone: false, skip: false });
    setEliminated({});
    setHints({});
    startedAt.current = Date.now();
  };

  const next = () => {
    if (!order.length || position >= order.length - 1) return;
    setPosition(value => value + 1);
    startedAt.current = Date.now();
  };

  const useEliminate = () => {
    if (!protectedMode || !question || assists.eliminate) return;
    const wrong = shuffled(question.options.map((_, index) => index).filter(index => index !== question.answer)).slice(0, 2);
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
    if (!protectedMode || !question || assists.postpone || selectedAnswer !== undefined || position >= order.length - 1) return;
    setOrder(previous => [...previous.slice(0, position), ...previous.slice(position + 1), question.id]);
    setPosition(value => value + 1);
    setAssists(previous => ({ ...previous, postpone: true }));
    startedAt.current = Date.now();
  };

  const skip = () => {
    if (!protectedMode || !question || assists.skip || selectedAnswer !== undefined) return;
    setOrder(previous => [...previous.slice(0, position), ...previous.slice(position + 1)]);
    setAssists(previous => ({ ...previous, skip: true }));
    startedAt.current = Date.now();
  };

  return (
    <div className="new-page random-questions-page">
      <PageHeader kicker="PRÁTICA SEM FILTROS" title="Perguntas aleatórias" description="Uma rodada embaralhada com todas as questões disponíveis no banco." />
      <section className={`rq-mode ${protectedMode ? "is-protected" : "is-tracked"}`} aria-label="Modo de acompanhamento">
        <div className="rq-mode-icon">{protectedMode ? <Shield size={22} /> : <AlertTriangle size={22} />}</div>
        <div className="rq-mode-copy">
          <strong>{protectedMode ? "Modo protegido ativo — respostas sem registro" : "Modo normal — respostas registradas"}</strong>
          <p>{protectedMode ? "Nada será enviado ao histórico: sem tentativas, lista de erros, XP, estatísticas ou sequência. A resposta fica somente nesta tela." : "Cada resposta será registrada no seu desempenho e poderá afetar histórico, erros, XP, estatísticas e sequência."}</p>
          <span role="status">{protectedMode ? "Proteção ligada · nenhum dado de desempenho será alterado" : "Registro ligado · progresso acompanhado normalmente"}</span>
        </div>
        <label className="rq-toggle">
          <input type="checkbox" checked={protectedMode} onChange={event => setProtectedMode(event.target.checked)} aria-label="Ativar Modo protegido" />
          <span className="rq-switch" aria-hidden="true" />
          <b>Modo protegido</b>
        </label>
      </section>
      <div className="rq-toolbar">
        <span>{questions.length ? (question ? `${position + 1} de ${order.length} nesta rodada` : "Rodada concluída") : "Banco de questões"}</span>
        <Button variant="outline" onClick={reshuffle} disabled={!questions.length}><Dices size={16} /> Embaralhar e recomeçar</Button>
      </div>

      {query.isLoading ? <div className="rq-state" role="status">Carregando questões do banco…</div> : null}
      {query.isError ? <div className="rq-state rq-error" role="alert">Não foi possível carregar as questões. Tente novamente. <Button variant="outline" onClick={() => void query.refetch()}>Tentar novamente</Button></div> : null}
      {!query.isLoading && !query.isError && questions.length === 0 ? <div className="rq-state">Nenhuma questão com alternativas válidas está disponível no banco.</div> : null}
      {protectedMode && order.length > 0 && <section className="rq-assists" aria-label="Ajudas desta rodada">
        <div><strong>Ajudas desta rodada</strong><span>Disponíveis apenas no modo protegido · uma utilização de cada por rodada</span></div>
        <div className="rq-assist-buttons">
          <Button variant="outline" onClick={useEliminate} disabled={!question || assists.eliminate || selectedAnswer !== undefined}>Eliminar 2 erradas · {assists.eliminate ? "0" : "1"}</Button>
          <Button variant="outline" onClick={useHint} disabled={!question || assists.hint || selectedAnswer !== undefined}>Pista extra · {assists.hint ? "0" : "1"}</Button>
          <Button variant="outline" onClick={postpone} disabled={!question || assists.postpone || selectedAnswer !== undefined || position >= order.length - 1}>Pular por enquanto · {assists.postpone ? "0" : "1"}</Button>
        </div>
      </section>}
      {question && (
        <article className="rq-card" aria-labelledby="rq-question-title">
          <div className="rq-meta"><span>{subjectName}</span><span>{question.board || "Banco"} · {question.difficulty}</span></div>
          <small className="rq-topic">{question.topic || "Questão"}</small>
          <h2 id="rq-question-title">{question.prompt}</h2>
          <div className="rq-answers" role="group" aria-label="Alternativas">
            {question.options.map((option, index) => {
              const chosen = selectedAnswer === index;
              const correct = selectedAnswer !== undefined && index === question.answer;
              return <button key={`${question.id}-${index}`} type="button" disabled={selectedAnswer !== undefined || Boolean(eliminated[question.id]?.includes(index))} aria-pressed={chosen} className={`${correct ? "correct" : ""} ${chosen && !correct ? "wrong" : ""} ${eliminated[question.id]?.includes(index) ? "eliminated" : ""}`} onClick={() => answer(index)}>
                <i>{String.fromCharCode(65 + index)}</i><span>{option}</span>{correct && <Check size={17} aria-label="Resposta correta" />}
              </button>;
            })}
          </div>
          {selectedAnswer !== undefined && <div className={`rq-explanation ${selectedAnswer === question.answer ? "right" : "wrong"}`} role="status">
            <strong>{selectedAnswer === question.answer ? "Você acertou!" : "Resposta incorreta."}</strong>
            <p><b>Resposta correta:</b> {question.options[question.answer]}</p>
            {question.explanation && <p>{question.explanation}</p>}
            {protectedMode ? <p className="rq-local"><LockKeyhole size={14} /> Resposta somente local; nada foi registrado.</p> : status[question.id] === "pending" ? <p>Salvando seu desempenho…</p> : status[question.id] === "saved" ? <p>Resposta registrada no seu histórico de desempenho.</p> : status[question.id] === "error" ? <p role="alert">Não foi possível salvar o desempenho. Tente novamente mais tarde.</p> : null}
          </div>}
          {hints[question.id] && <p className="rq-hint" role="status">{hints[question.id]}</p>}
          <footer className="rq-footer"><span>{selectedAnswer === undefined ? "Escolha uma alternativa para ver a resposta e explicação." : "Resposta concluída"}</span><div className="rq-footer-actions">{protectedMode && selectedAnswer === undefined && <Button variant="outline" onClick={skip} disabled={assists.skip}>Pular · {assists.skip ? "0" : "1"}</Button>}<Button onClick={next} disabled={selectedAnswer === undefined || position >= order.length - 1}>{position === order.length - 1 ? "Fim da rodada" : "Próxima pergunta"} <Dices size={15} /></Button></div></footer>
        </article>
      )}
      {!query.isLoading && !query.isError && questions.length > 0 && !question && <section className="rq-state rq-complete" role="status"><strong>Rodada concluída.</strong><p>{Object.keys(answers).length} questões respondidas nesta rodada. As ajudas são locais e serão renovadas ao iniciar outra rodada.</p><Button onClick={reshuffle}><Dices size={16} /> Iniciar nova rodada</Button></section>}
      <p className="rq-footnote">{protectedMode ? <><ShieldOff size={14} /> Modo protegido impede alterações no histórico e no progresso. Desativá-lo afeta apenas as respostas futuras.</> : <><AlertTriangle size={14} /> Modo normal está ativo por padrão: as respostas são acompanhadas.</>}</p>
    </div>
  );
}
