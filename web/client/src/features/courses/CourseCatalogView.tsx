import {
  BookOpen,
  ChevronRight,
  Clock3,
  GraduationCap,
  RefreshCw,
} from "lucide-react";
import { useLocation } from "wouter";
import type { LearningLayer } from "@/app/types";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { QuickLiquidSurface } from "@/components/QuickLiquidSurface";
import { trpc } from "@/lib/trpc";

function formatDuration(minutes: number | null) {
  if (minutes === null || minutes <= 0) return "Duração não informada";
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (hours && remaining) return `${hours} h ${remaining} min`;
  if (hours) return `${hours} h`;
  return `${remaining} min`;
}

export function CourseCatalogView({
  layer,
  dark,
}: {
  layer: LearningLayer;
  dark: boolean;
}) {
  const [, setLocation] = useLocation();
  const catalog = trpc.content.courseCatalog.useQuery({ layer });
  const courses = catalog.data ?? [];

  return (
    <div className="new-page courses-page">
      <PageHeader
        kicker="ACERVO · CURSOS"
        title="Cursos que levam à próxima aula."
        description="Explore o conteúdo publicado para sua camada e entre direto na sala de aula."
        action={
          <Button className="new-primary" onClick={() => setLocation("/rota")}>
            <BookOpen size={15} /> Minha rota
          </Button>
        }
      />

      {catalog.isLoading && (
        <div className="courses-state" role="status">
          <span className="courses-loader" />
          <p>Carregando cursos disponíveis…</p>
        </div>
      )}

      {catalog.isError && (
        <div className="courses-state is-error" role="alert">
          <b>Não foi possível carregar os cursos.</b>
          <p>Confira a conexão e tente novamente.</p>
          <Button variant="outline" onClick={() => void catalog.refetch()}>
            <RefreshCw size={14} /> Tentar novamente
          </Button>
        </div>
      )}

      {!catalog.isLoading && !catalog.isError && courses.length > 0 && (
        <>
          <div className="courses-section-heading">
            <div>
              <span>CAMADA {layer.toUpperCase()}</span>
              <h2>
                {courses.length} {courses.length === 1 ? "curso" : "cursos"}{" "}
                disponíveis
              </h2>
            </div>
            <p>Abra um curso para ver a sequência completa de aulas.</p>
          </div>
          <div className="course-grid">
            {courses.map((course, index) => (
              <button
                key={course.id}
                type="button"
                className="course-card-button"
                onClick={() => setLocation(`/cursos/${course.id}`)}
                aria-label={`Abrir curso ${course.title}`}
              >
                <QuickLiquidSurface
                  className="course-card-glass"
                  dark={dark}
                  interactive
                >
                  <div className="course-card-topline">
                    <span className="course-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="course-exam">{course.exam}</span>
                    <ChevronRight size={17} />
                  </div>
                  <div className="course-card-body">
                    <span className="course-icon">
                      <GraduationCap size={18} />
                    </span>
                    <h3>{course.title}</h3>
                    <p>
                      {course.description ||
                        "Conteúdo publicado pela equipe pedagógica."}
                    </p>
                  </div>
                  <div className="course-card-meta">
                    <span>
                      <BookOpen size={13} /> {course.moduleCount}{" "}
                      {course.moduleCount === 1 ? "aula" : "aulas"}
                    </span>
                    <span>
                      <Clock3 size={13} />{" "}
                      {formatDuration(course.durationMinutes)}
                    </span>
                  </div>
                </QuickLiquidSurface>
              </button>
            ))}
          </div>
        </>
      )}

      {!catalog.isLoading && !catalog.isError && courses.length === 0 && (
        <QuickLiquidSurface className="courses-empty" dark={dark}>
          <BookOpen size={22} />
          <h2>Ainda não há cursos nesta camada.</h2>
          <p>
            Quando o conteúdo for publicado e sincronizado, os cursos aparecerão
            aqui.
          </p>
          <Button variant="outline" onClick={() => setLocation("/rota")}>
            Voltar para Minha rota
          </Button>
        </QuickLiquidSurface>
      )}
    </div>
  );
}
