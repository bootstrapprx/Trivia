import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { ArrowUpRight, Send, Sparkles } from "lucide-react";
import { type View } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

type TutorMessage = { role: "tutor" | "user"; text: string };

export function TutorView({ onChange }: { onChange: (view: View) => void }) {
  const tutor = trpc.tutor.ask.useMutation();
  const [input, setInput] = useState("");
  const [suggestedTopic, setSuggestedTopic] = useState<string | null>(null);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);

  const requestAnswer = async (question: string, addUserMessage: boolean) => {
    if (tutor.isPending) return;
    setError(null);
    if (addUserMessage) {
      setMessages(current => [...current, { role: "user", text: question }]);
    }
    try {
      const result = await tutor.mutateAsync({ question });
      setSuggestedTopic(result.suggestedTopic);
      setMessages(current => [
        ...current,
        { role: "tutor", text: result.answer },
      ]);
      setFailedQuestion(null);
      setInput("");
    } catch {
      setFailedQuestion(question);
      setError("Não foi possível obter uma resposta agora. Tente novamente.");
    }
  };

  const send = () => {
    const question = input.trim();
    if (question.length < 3 || tutor.isPending) return;
    void requestAnswer(question, true);
  };

  return (
    <div className="new-page">
      <PageHeader
        kicker="TUTOR TRIVIA"
        title="Estude conversando."
        description="Faça uma pergunta e receba uma explicação contextualizada."
      />
      <div className="tutor-layout-new">
        <section className="tutor-paper">
          <div className="tutor-head">
            <div className="tutor-mark">
              <Sparkles size={18} />
            </div>
            <div>
              <b>Tutor de estudos</b>
              <small>As mensagens ficam nesta sessão.</small>
            </div>
          </div>
          <div className="chat-flow" aria-live="polite">
            {messages.length === 0 ? (
              <p className="reply-empty">
                Envie uma pergunta para começar sua conversa com o tutor.
              </p>
            ) : (
              messages.map((message, index) => (
                <div
                  key={`${index}-${message.role}`}
                  className={message.role === "user" ? "chat user" : "chat"}
                >
                  <span>{message.role === "user" ? "Você" : "Tutor"}</span>
                  <p>{message.text}</p>
                </div>
              ))
            )}
            {tutor.isPending && <p role="status">Preparando uma resposta...</p>}
            {error && (
              <div role="alert">
                <p>{error}</p>
                {failedQuestion && (
                  <button
                    onClick={() => void requestAnswer(failedQuestion, false)}
                    disabled={tutor.isPending}
                  >
                    Tentar novamente
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="chat-input-new">
            <input
              value={input}
              onChange={event => setInput(event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter") send();
              }}
              placeholder="Pergunte sobre a matéria..."
              disabled={tutor.isPending}
            />
            <button
              onClick={send}
              disabled={input.trim().length < 3 || tutor.isPending}
              aria-label="Enviar pergunta"
            >
              <Send size={16} />
            </button>
          </div>
        </section>
        <aside className="tutor-suggestion">
          <span className="new-kicker">PRÓXIMO PASSO</span>
          {suggestedTopic ? (
            <>
              <h3>Revisar {suggestedTopic}</h3>
              <p>Recomendação baseada no seu histórico real de tentativas.</p>
              <button onClick={() => onChange("review")}>
                Abrir revisão <ArrowUpRight size={14} />
              </button>
            </>
          ) : (
            <>
              <h3>Sem recomendação por enquanto.</h3>
              <p>
                Registre tentativas com disciplina para receber uma sugestão
                baseada no seu desempenho.
              </p>
              <button onClick={() => onChange("questions")}>
                Abrir questões <ArrowUpRight size={14} />
              </button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
