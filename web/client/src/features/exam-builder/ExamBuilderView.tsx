import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { type View } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

export function ExamBuilderView({ onChange }: { onChange: (v: View) => void }) {
  const [board, setBoard] = useState("CEBRASPE");
  const [subjects, setSubjects] = useState<string[]>([
    "Direito Constitucional",
  ]);
  const [difficulty, setDifficulty] = useState("Mista");
  const [generated, setGenerated] = useState(false);
  const generate = trpc.content.generateExam.useQuery(
    {
      board,
      subjects,
      difficulty:
        difficulty === "Mista"
          ? undefined
          : (difficulty as "Básica" | "Intermediária" | "Avançada"),
    },
    { enabled: false }
  );
  const toggle = (name: string) =>
    setSubjects(current =>
      current.includes(name)
        ? current.filter(item => item !== name)
        : [...current, name]
    );
  return (
    <div className="new-page">
      <PageHeader
        kicker="GERADOR DE SIMULADOS"
        title="Monte uma prova que pareça com a sua."
        description="Escolha o perfil do exame e deixe a Trivia montar o próximo desafio."
      />
      <div className="generator-layout">
        <section className="generator-form">
          <span className="new-kicker">01 · PERFIL DA PROVA</span>
          <h2>Personalize seu simulado</h2>
          <label>
            Banca examinadora
            <select value={board} onChange={e => setBoard(e.target.value)}>
              <option>CEBRASPE</option>
              <option>FGV</option>
              <option>FCC</option>
              <option>VUNESP</option>
            </select>
          </label>
          <label>
            Nível de dificuldade
            <select
              value={difficulty}
              onChange={e => setDifficulty(e.target.value)}
            >
              <option>Mista</option>
              <option>Básica</option>
              <option>Intermediária</option>
              <option>Avançada</option>
            </select>
          </label>
          <label>Disciplinas</label>
          <div className="subject-pills">
            {[
              "Direito Constitucional",
              "Português",
              "Raciocínio Lógico",
              "Administração Pública",
            ].map(name => (
              <button
                key={name}
                className={subjects.includes(name) ? "selected" : ""}
                onClick={() => toggle(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <Button
            className="new-primary generator-button"
            onClick={async () => {
              await generate.refetch();
              setGenerated(true);
            }}
          >
            <Sparkles size={16} /> Gerar simulado
          </Button>
        </section>
        <aside className={`generator-result ${generated ? "ready" : ""}`}>
          {generated ? (
            <>
              <span className="route-label">
                <span /> SIMULADO PRONTO
              </span>
              <h2>Desafio {board}</h2>
              <p>
                {subjects.length || 1} disciplinas · {difficulty.toLowerCase()}{" "}
                · {generate.data?.length || 0} questões encontradas
              </p>
              <div className="generated-meta">
                <b>40</b>
                <small>questões</small>
                <b>45</b>
                <small>minutos</small>
              </div>
              <Button className="paper-button" onClick={() => onChange("mock")}>
                Começar agora <ArrowUpRight size={16} />
              </Button>
            </>
          ) : (
            <>
              <Sparkles size={24} />
              <h3>
                Seu próximo treino
                <br />
                começa aqui.
              </h3>
              <p>
                Ao gerar, vamos combinar questões do seu perfil e equilibrar as
                disciplinas escolhidas.
              </p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
