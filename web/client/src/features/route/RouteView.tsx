import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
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
  const track = trpc.content.primaryTrack.useQuery({ layer });
  const modules = track.data?.modules || [];
  const totalMinutes = modules.reduce(
    (sum, item) => sum + item.durationMinutes,
    0
  );
  const completedModules = Math.min(2, modules.length);
  const routePercent = modules.length
    ? Math.round((completedModules / modules.length) * 100)
    : 0;
  return (
    <div className="new-page">
      <PageHeader
        kicker="MINHA ROTA · TCU"
        title="O caminho até a prova."
        description={
          track.data?.track?.description ||
          "Uma sequência pensada para transformar conteúdo em segurança."
        }
        action={
          <Button className="new-primary" onClick={() => onChange("questions")}>
            <CircleHelp size={16} /> Praticar questões
          </Button>
        }
      />
      <div className="route-intro">
        <div className="route-intro-main">
          <span className="route-label">
            <span /> TRILHA PRINCIPAL
          </span>
          <h2>
            {track.data?.track?.title || "Carregando trilha curricular..."}
          </h2>
          <p>
            {modules.length} módulos <b>·</b> {Math.floor(totalMinutes / 60)}h{" "}
            {totalMinutes % 60}min de conteúdo
          </p>
          <Progress value={routePercent} />
        </div>
        <div className="route-intro-score">
          <b>{routePercent}%</b>
          <small>da rota concluída</small>
        </div>
      </div>
      <div className="module-rail">
        {modules.map((m: any, i: number) => (
          <button
            key={m.id}
            className={`module-card ${i < completedModules ? "done" : i === completedModules ? "current" : ""}`}
            onClick={() => i === completedModules && onChange("tutor")}
          >
            <span className="module-step">
              {i < completedModules ? (
                <Check size={15} />
              ) : (
                String(i + 1).padStart(2, "0")
              )}
            </span>
            <span>
              <small>
                {i < completedModules
                  ? "CONCLUÍDO"
                  : i === completedModules
                    ? "AGORA"
                    : "A SEGUIR"}{" "}
                · {m.type}
              </small>
              <b>{m.title}</b>
              <em>
                <Clock3 size={12} /> {m.durationMinutes} min
              </em>
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
      {!modules.length && (
        <div className="materials-empty">
          <BookOpen size={22} />
          <b>Catálogo em preparação.</b>
          <p>
            Os módulos curriculares aparecerão aqui assim que a trilha estiver
            disponível.
          </p>
        </div>
      )}
    </div>
  );
}
