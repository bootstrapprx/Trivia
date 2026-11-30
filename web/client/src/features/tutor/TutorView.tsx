import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  ArrowUpRight,
  Send,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export function TutorView() {
  const { user } = useAuth();
  const firstName =
    user?.name?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "estudante";
  const tutor = trpc.tutor.ask.useMutation();
  const [input, setInput] = useState("");
  const [suggestedTopic, setSuggestedTopic] = useState(
    "Direito Constitucional"
  );
  const [messages, setMessages] = useState([
    {
      role: "tutor",
      text: `Olá, ${firstName}. Que parte da sua rota você quer destravar hoje?`,
    },
    {
      role: "user",
      text: "Qual a diferença entre competência privativa e concorrente?",
    },
    {
      role: "tutor",
      text: "A competência privativa é atribuída exclusivamente a um ente. A concorrente permite que União, Estados e Distrito Federal legislem sobre o mesmo tema, respeitando as normas gerais.\n\nDepois desta explicação, recomendo revisar o artigo 24 e resolver cinco questões.",
    },
  ]);
  const send = async () => {
    if (!input.trim() || tutor.isPending) return;
    const value = input.trim();
    setInput("");
    setMessages(m => [...m, { role: "user", text: value }]);
    try {
      const result = await tutor.mutateAsync({ question: value });
      setSuggestedTopic(result.suggestedTopic);
      setMessages(m => [...m, { role: "tutor", text: result.answer }]);
    } catch {
      setMessages(m => [
        ...m,
        {
          role: "tutor",
          text: "Neste momento estou em modo demonstração. Recomendo revisar a disciplina com menor aproveitamento e praticar cinco questões.",
        },
      ]);
    }
  };
  return (
    <div className="new-page">
      <PageHeader
        kicker="TUTOR TRIVIA"
        title="Estude conversando."
        description="Uma explicação boa chega no momento certo."
      />
      <div className="tutor-layout-new">
        <section className="tutor-paper">
          <div className="tutor-head">
            <div className="tutor-mark">
              <Sparkles size={18} />
            </div>
            <div>
              <b>Tutor de estudos</b>
              <small>Direito Constitucional · online</small>
            </div>
          </div>
          <div className="chat-flow">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "chat user" : "chat"}>
                <span>{m.role === "user" ? "Você" : "Tutor"}</span>
                <p>{m.text}</p>
              </div>
            ))}
          </div>
          <div className="chat-input-new">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && send()}
              placeholder="Pergunte sobre a matéria..."
            />
            <button onClick={send}>
              <Send size={16} />
            </button>
          </div>
        </section>
        <aside className="tutor-suggestion">
          <span className="new-kicker">PRÓXIMO PASSO</span>
          <h3>Revisar {suggestedTopic}</h3>
          <p>
            O próximo tópico é calculado a partir do seu histórico de
            tentativas.
          </p>
          <button>
            Ir para revisão <ArrowUpRight size={14} />
          </button>
        </aside>
      </div>
    </div>
  );
}
