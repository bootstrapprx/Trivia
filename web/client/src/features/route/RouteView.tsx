import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  ChevronRight,
  CircleHelp,
  Clock3,
  RefreshCw,
} from "lucide-react";
import { type View, type LearningLayer } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

export function RouteView({
  onChange,
  layer,
}: {
  onChange: (v: View) => void;
  layer: LearningLayer;
}) {
  const [, setLocation] = useLocation();
  const track = trpc.content.primaryTrack.useQuery({ layer });
  const modules = track.data?.modules || [];
  const totalMinutes = modules.reduce(
    (sum, item) => sum + item.durationMinutes,
    0
  );
  const durationKnown =
    modules.length > 0 && modules.every(item => item.durationMinutes > 0);

  return (
    <div className="new-page">
      <PageHeader
        kicker="MINHA ROTA · TCU"
        title="O caminho até a prova."
        description={
          track.data?.track?.description ||
          "Uma sequência de aulas publicadas para transformar conteúdo em segurança."
        }
        action={
          <Button className="new-primary" onClick={() => onChange("courses")}>
            <BookOpen size={15} /> Ver cursos
          </Button>
        }
      />

      <div className="route-intro route-intro-real">
        <div className="route-intro-main">
          <span className="route-label">
            <span /> TRILHA PRINCIPAL
          </span>
          <h2>
            {track.data?.track?.title ||
              (track.isLoading
                ? "Carregando trilha curricular…"
                : "Trilha principal")}
          </h2>
          <p>
            {modules.length} {modules.length === 1 ? "aula" : "aulas"} <b>·</b>{" "}
            {durationKnown
              ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}min de duração informada`
              : "duração não informada"}
          </p>
        </div>
        <div className="route-intro-score route-lesson-total">
          <b>{modules.length}</b>
          <small>
            {modules.length === 1 ? "aula publicada" : "aulas publicadas"}
          </small>
        </div>
      </div>

      {track.isLoading && (
        <div className="materials-empty" role="status">
          Carregando aulas da trilha…
        </div>
      )}
      {track.isError && (
        <div className="materials-empty" role="alert">
          <b>Não foi possível carregar a trilha.</b>
          <p>Tente novamente ou abra o catálogo de cursos.</p>
          <Button variant="outline" onClick={() => void track.refetch()}>
            <RefreshCw size={14} /> Tentar novamente
          </Button>
        </div>
      )}

      {!track.isLoading && !track.isError && modules.length > 0 && (
        <div className="module-rail">
          {modules.map((module, index) => (
            <button
              key={module.id}
              type="button"
              className="module-card"
              onClick={() => setLocation(`/aulas/${module.id}`)}
              aria-label={`Abrir aula ${index + 1}: ${module.title}`}
            >
              <span className="module-step">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>
                <small>AULA DISPONÍVEL · {module.type}</small>
                <b>{module.title}</b>
                <em>
                  <Clock3 size={12} />
                  {module.durationMinutes > 0
                    ? `${module.durationMinutes} min informados`
                    : "Duração não informada"}
                </em>
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      )}

      {!track.isLoading && !track.isError && modules.length === 0 && (
        <div className="materials-empty">
          <BookOpen size={22} />
          <b>Não há aulas publicadas nesta trilha.</b>
          <p>
            Abra o catálogo para verificar outros cursos ou volte após a próxima
            sincronização.
          </p>
          <Button variant="outline" onClick={() => onChange("courses")}>
            <BookOpen size={14} /> Abrir cursos
          </Button>
          <Button variant="outline" onClick={() => onChange("questions")}>
            <CircleHelp size={14} /> Praticar questões
          </Button>
        </div>
      )}
    </div>
  );
}
