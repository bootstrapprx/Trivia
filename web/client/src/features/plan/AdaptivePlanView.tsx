import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
} from "lucide-react";
import { type LearningLayer } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

export function AdaptivePlanView({ layer }: { layer: LearningLayer }) {
  const tutor = trpc.tutor.ask.useMutation();
  const attempts = trpc.attempts.list.useQuery({ layer });
  const average = attempts.data?.length
    ? Math.round(
        attempts.data.reduce(
          (sum, item) => sum + (item.correct / item.total) * 100,
          0
        ) / attempts.data.length
      )
    : 0;
  const [plan, setPlan] = useState<string[]>(
    layer === "180"
      ? [
          "Fundamentos de Direito Constitucional · 25 min",
          "Português essencial · 25 min",
          "Revisão da semana · 15 min",
        ]
      : layer === "trivia"
        ? [
            "Sprint de 15 questões · Constitucional",
            "Desafio de Português · 15 min",
            "Simulado relâmpago · 25 min",
          ]
        : [
            "Revisar Direito Constitucional · 25 min",
            "Resolver 15 questões de Português",
            "Simulado misto · 40 min",
          ]
  );
  const generate = async () => {
    try {
      const result = await tutor.mutateAsync({
        question: `Estou na camada ${layer}. Com base no meu aproveitamento médio de ${average}%, crie um plano de estudos adaptativo para os próximos 7 dias, priorizando as atividades adequadas a esta camada.`,
      });
      setPlan([
        result.answer,
        "Revisão espaçada das questões erradas",
        "Simulado de consolidação · 40 min",
      ]);
    } catch {
      setPlan([
        "Reforçar Direito Constitucional · 25 min",
        "Resolver 15 questões da disciplina mais fraca",
        "Simulado misto e revisão dos erros",
      ]);
    }
  };
  return (
    <div className="new-page">
      <PageHeader
        kicker="PLANO ADAPTATIVO COM IA"
        title="Seu plano acompanha sua evolução."
        description="A IA reorganiza a próxima semana a partir do que seus simulados revelam."
        action={
          <Button className="new-primary" onClick={generate}>
            <Sparkles size={16} /> Recalcular plano
          </Button>
        }
      />
      <div className="adaptive-hero">
        <span className="route-label">
          <span /> LEITURA DO SEU DESEMPENHO
        </span>
        <h2>
          Você está forte em Português. O próximo ganho está em Constitucional.
        </h2>
        <p>
          Seu plano foi ajustado para equilibrar revisão, prática e um simulado
          de consolidação.
        </p>
      </div>
      <div className="plan-list">
        {plan.map((item, i) => (
          <div key={i}>
            <span>0{i + 1}</span>
            <b>{item}</b>
            <small>
              {i === 2 ? "sexta · 40 min" : "próxima sessão · 25 min"}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}
