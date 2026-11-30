import { Button } from "@/components/ui/button";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { type View } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";
import { trpc } from "@/lib/trpc";
import { exportStudyPdf } from "@/lib/exportStudyPdf";

export function NotebookView({ onChange }: { onChange: (v: View) => void }) {
  const utils = trpc.useUtils();
  const review = trpc.review.list.useQuery();
  const complete = trpc.review.complete.useMutation({
    onSuccess: () => utils.review.list.invalidate(),
  });
  const items = review.data ?? [];
  const exportNotebook = () => {
    const text = items
      .map(
        item =>
          `${item.topic} (${item.difficulty} · ${item.board})\n${item.prompt}\n${item.explanation}`
      )
      .join("\n\n");
    exportStudyPdf("Caderno de erros", text);
  };

  return (
    <div className="new-page">
      <PageHeader
        kicker="CADERNO DE ERROS"
        title="Volte exatamente onde doeu."
        description="Questões que você errou ou salvou para revisar, sincronizadas com sua conta."
        action={
          <div className="header-actions">
            <Button
              className="paper-button"
              onClick={exportNotebook}
              disabled={
                review.isLoading || review.isError || items.length === 0
              }
            >
              Exportar PDF
            </Button>
            <Button
              className="new-primary"
              onClick={() => onChange("questions")}
            >
              <BookOpen size={16} /> Abrir questões
            </Button>
          </div>
        }
      />
      <div className="notebook-hero">
        <div>
          <span className="route-label">
            <span /> CADERNO SINCRONIZADO
          </span>
          <h2>
            {review.isLoading
              ? "Carregando caderno..."
              : `${items.length} questões no seu caderno.`}
          </h2>
          <p>Os itens são compartilhados entre os dispositivos da sua conta.</p>
        </div>
        <div className="notebook-count">
          {review.isLoading || review.isError ? "—" : items.length}
          <small>itens</small>
        </div>
      </div>
      <div className="notebook-list">
        {review.isLoading ? (
          <p role="status">Carregando questões salvas...</p>
        ) : review.isError ? (
          <div role="alert">
            <p>Não foi possível carregar seu caderno.</p>
            <button onClick={() => review.refetch()}>Tentar novamente</button>
          </div>
        ) : items.length === 0 ? (
          <p className="reply-empty">
            Seu caderno está vazio. Questões erradas ou salvas para revisão
            aparecerão aqui.
          </p>
        ) : (
          items.map(item => (
            <article key={item.questionId}>
              <button
                className="notebook-star"
                onClick={() => complete.mutate({ questionId: item.questionId })}
                disabled={complete.isPending}
                aria-label={`Remover ${item.topic} do caderno`}
                title="Marcar como revisada e remover do caderno"
              >
                ✓
              </button>
              <div>
                <span>Disciplina {item.subjectId}</span>
                <h3>{item.topic}</h3>
                <p>{item.prompt}</p>
                <small>
                  {item.difficulty} · {item.board}
                </small>
                {item.explanation && <p>{item.explanation}</p>}
              </div>
              <button
                className="under-link"
                onClick={() => onChange("questions")}
                aria-label={`Abrir banco de questões para ${item.topic}`}
              >
                Resolver <ArrowUpRight size={14} />
              </button>
            </article>
          ))
        )}
      </div>
      {complete.isError && (
        <p role="alert">
          Não foi possível atualizar seu caderno. Tente novamente.
        </p>
      )}
    </div>
  );
}
