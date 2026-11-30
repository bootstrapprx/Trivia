import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, Check, Target } from "lucide-react";
import { type View } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

export function ReviewView({ onChange }: { onChange: (v: View) => void }) {
  const utils = trpc.useUtils();
  const review = trpc.review.list.useQuery();
  const [actionError, setActionError] = useState<string | null>(null);
  const complete = trpc.review.complete.useMutation({
    onSuccess: async () => {
      setActionError(null);
      await utils.review.list.invalidate();
    },
    onError: () => setActionError("Não foi possível atualizar sua revisão."),
  });
  const items = review.data ?? [];

  return (
    <div className="new-page">
      <PageHeader
        kicker="REVISÃO INTELIGENTE"
        title="Volte onde importa."
        description="Revise as questões que você marcou ou errou durante a prática."
        action={
          <Button className="new-primary" onClick={() => onChange("questions")}>
            <Target size={16} /> Abrir banco de questões
          </Button>
        }
      />
      <div className="review-hero">
        <div>
          <span className="route-label">
            <span /> QUESTÕES EM ABERTO
          </span>
          <h2>
            {review.isLoading
              ? "Carregando revisão..."
              : `${items.length} questões aguardam revisão.`}
          </h2>
          <p>Este total corresponde aos itens abertos salvos na sua conta.</p>
        </div>
        <div>
          <b>{review.isLoading || review.isError ? "—" : items.length}</b>
          <small>itens em aberto</small>
        </div>
      </div>
      <div className="review-grid">
        <div className="review-list">
          <span className="new-kicker">REVISÃO PENDENTE</span>
          <h3>Suas questões salvas.</h3>
          {review.isLoading ? (
            <p role="status">Carregando questões para revisar...</p>
          ) : review.isError ? (
            <div role="alert">
              <p>Não foi possível carregar sua revisão.</p>
              <button onClick={() => review.refetch()}>Tentar novamente</button>
            </div>
          ) : items.length === 0 ? (
            <p className="reply-empty">
              Você não tem questões pendentes. As questões erradas ou salvas
              para revisão aparecerão aqui.
            </p>
          ) : (
            items.map(item => (
              <article key={item.questionId}>
                <div>
                  <b>{item.topic}</b>
                  <small>
                    {item.difficulty} · questão {item.questionId}
                  </small>
                  {item.explanation && <p>{item.explanation}</p>}
                </div>
                <Button
                  className="paper-button"
                  disabled={complete.isPending}
                  onClick={() =>
                    complete.mutate({ questionId: item.questionId })
                  }
                  aria-label={`Marcar ${item.topic} como revisada`}
                >
                  <Check size={15} /> Revisada
                </Button>
                <button
                  className="under-link"
                  onClick={() => onChange("questions")}
                  aria-label={`Abrir banco de questões para ${item.topic}`}
                >
                  Questões <ArrowUpRight size={14} />
                </button>
              </article>
            ))
          )}
          {actionError && <p role="alert">{actionError}</p>}
        </div>
        <div className="review-note">
          <span>COMO FUNCIONA</span>
          <h3>Uma lista baseada nos seus registros.</h3>
          <p>
            Respostas incorretas e questões que você salvar para revisar ficam
            nesta lista até você marcá-las como revisadas.
          </p>
        </div>
      </div>
    </div>
  );
}
