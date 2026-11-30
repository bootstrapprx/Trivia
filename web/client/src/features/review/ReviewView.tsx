import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  ArrowUpRight,
  Sparkles,
  Target,
} from "lucide-react";
import { type View } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

export function ReviewView({ onChange }: { onChange: (v: View) => void }) {
  const review = trpc.review.list.useQuery();
  const items = review.data?.length
    ? review.data
    : [
        {
          id: "demo-1",
          topic: "Competências legislativas",
          difficulty: "Intermediária",
        },
        {
          id: "demo-2",
          topic: "Equivalências lógicas",
          difficulty: "Avançada",
        },
        { id: "demo-3", topic: "Regência verbal", difficulty: "Básica" },
      ];
  return (
    <div className="new-page">
      <PageHeader
        kicker="REVISÃO INTELIGENTE"
        title="Volte onde importa."
        description="A memória melhora quando você revisita o que quase esqueceu."
        action={
          <Button className="new-primary" onClick={() => onChange("questions")}>
            <Target size={16} /> Revisar agora
          </Button>
        }
      />
      <div className="review-hero">
        <div>
          <span className="route-label">
            <span /> CICLO ATUAL
          </span>
          <h2>{items.length} questões pedem sua atenção.</h2>
          <p>Priorizadas pelo seu desempenho e pelo intervalo de retenção.</p>
        </div>
        <div>
          <b>{items.length ? "74%" : "—"}</b>
          <small>retenção média</small>
        </div>
      </div>
      <div className="review-grid">
        <div className="review-list">
          <span className="new-kicker">PRIORIDADE ALTA</span>
          <h3>Comece por aqui.</h3>
          {items.slice(0, 6).map((item: any, i: number) => (
            <button key={item.id} onClick={() => onChange("questions")}>
              <span>0{i + 1}</span>
              <b>{item.topic}</b>
              <small>{item.difficulty} · revisar agora</small>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
        <div className="review-note">
          <Sparkles size={18} />
          <span>INSIGHT</span>
          <h3>
            Seu próximo ganho está em revisar um pouco, não em estudar muito.
          </h3>
          <p>
            Uma revisão curta hoje tende a render mais que uma sessão longa de
            conteúdo novo.
          </p>
        </div>
      </div>
    </div>
  );
}
