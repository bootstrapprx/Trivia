import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ArrowUpRight,
  BookOpen,
} from "lucide-react";
import { STORAGE_KEYS, readStoredJson, writeStored } from "@/app/storage";
import { type View } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";
import { demoQuestions } from "@/features/notebook/demoQuestions";
import { exportStudyPdf } from "@/lib/exportStudyPdf";

export function NotebookView({ onChange }: { onChange: (v: View) => void }) {
  const [saved, setSaved] = useState<number[]>(() =>
    readStoredJson<number[]>(STORAGE_KEYS.notebook, [1])
  );
  const items = demoQuestions.filter(q => saved.includes(q.id));
  const toggle = (id: number) =>
    setSaved(current => {
      const next = current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id];
      writeStored(STORAGE_KEYS.notebook, JSON.stringify(next));
      return next;
    });
  return (
    <div className="new-page">
      <PageHeader
        kicker="CADERNO DE ERROS"
        title="Volte exatamente onde doeu."
        description="Favoritos, erros e questões que merecem uma segunda leitura."
        action={
          <div className="header-actions">
            <Button
              className="paper-button"
              onClick={() =>
                exportStudyPdf(
                  "Caderno de erros",
                  items.map(item => item.topic + ": " + item.prompt).join("\n")
                )
              }
            >
              Exportar PDF
            </Button>
            <Button
              className="new-primary"
              onClick={() => onChange("questions")}
            >
              <BookOpen size={16} /> Revisar caderno
            </Button>
          </div>
        }
      />
      <div className="notebook-hero">
        <div>
          <span className="route-label">
            <span /> REVISÃO FUTURA
          </span>
          <h2>{items.length} questões guardadas para você.</h2>
          <p>O caderno fica salvo neste dispositivo e acompanha sua rota.</p>
        </div>
        <div className="notebook-count">
          {items.length}
          <small>itens</small>
        </div>
      </div>
      <div className="notebook-list">
        {items.map(q => (
          <article key={q.id}>
            <button className="notebook-star" onClick={() => toggle(q.id)}>
              ★
            </button>
            <div>
              <span>{q.subject}</span>
              <h3>{q.topic}</h3>
              <p>{q.prompt}</p>
              <small>
                {q.difficulty} · {q.board}
              </small>
            </div>
            <button
              className="under-link"
              onClick={() => onChange("questions")}
            >
              Resolver <ArrowUpRight size={14} />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
