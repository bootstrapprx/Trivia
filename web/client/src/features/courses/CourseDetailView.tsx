import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Clock3,
  Play,
  RefreshCw,
} from "lucide-react";
import { useLocation } from "wouter";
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

export function CourseDetailView({
  courseId,
  dark,
}: {
  courseId: number;
  dark: boolean;
}) {
  const [, setLocation] = useLocation();
  const query = trpc.content.courseById.useQuery({ courseId });
  const course = query.data?.course;
  const lessons = query.data?.lessons ?? [];
  const duration =
    lessons.length > 0 && lessons.every(lesson => lesson.durationMinutes > 0)
      ? lessons.reduce((sum, lesson) => sum + lesson.durationMinutes, 0)
      : null;

  return (
    <div className="new-page courses-page course-detail-page">
      <PageHeader
        kicker="CURSO · CONTEÚDO PUBLICADO"
        title={course?.title ?? "Detalhes do curso"}
        description={
          course?.description ?? "Consulte as aulas e abra a sala de estudo."
        }
        action={
          <Button variant="outline" onClick={() => setLocation("/cursos")}>
            <ArrowLeft size={15} /> Todos os cursos
          </Button>
        }
      />

      {query.isLoading && (
        <div className="courses-state" role="status">
          Carregando aulas do curso…
        </div>
      )}
      {query.isError && (
        <div className="courses-state is-error" role="alert">
          <b>Não foi possível abrir este curso.</b>
          <p>O conteúdo pode estar temporariamente indisponível.</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            <RefreshCw size={14} /> Tentar novamente
          </Button>
        </div>
      )}
      {!query.isLoading && !query.isError && !course && (
        <QuickLiquidSurface className="courses-empty" dark={dark}>
          <BookOpen size={22} />
          <h2>Este curso não está disponível.</h2>
          <p>Volte ao catálogo para escolher outro conteúdo publicado.</p>
          <Button variant="outline" onClick={() => setLocation("/cursos")}>
            Voltar ao catálogo
          </Button>
        </QuickLiquidSurface>
      )}

      {course && !query.isLoading && !query.isError && (
        <>
          <QuickLiquidSurface className="course-overview" dark={dark}>
            <div className="course-overview-copy">
              <span className="course-exam">
                {course.exam} ·{" "}
                {course.courseDepth
                  ? `PROFUNDIDADE ${course.courseDepth}`
                  : `CAMADA ${course.layer.toUpperCase()}`}
              </span>
              <h2>{course.title}</h2>
              <p>
                {course.description || "Curso importado do catálogo Trivia."}
              </p>
            </div>
            <div className="course-overview-stats">
              <div>
                <b>{lessons.length}</b>
                <span>{lessons.length === 1 ? "aula" : "aulas"}</span>
              </div>
              <div>
                <b>{duration === null ? "—" : formatDuration(duration)}</b>
                <span>
                  {duration === null
                    ? "Duração não informada"
                    : "Duração total informada"}
                </span>
              </div>
            </div>
            {lessons[0] && (
              <Button
                className="new-primary course-start-button"
                onClick={() => setLocation(`/aulas/${lessons[0].id}`)}
              >
                <Play size={14} /> Abrir primeira aula
              </Button>
            )}
          </QuickLiquidSurface>

          <div className="course-lessons-heading">
            <div>
              <span>SEQUÊNCIA DO CURSO</span>
              <h2>
                {lessons.length
                  ? "Escolha sua aula"
                  : "Aulas ainda não sincronizadas"}
              </h2>
            </div>
            {lessons.length > 0 && (
              <p>As aulas seguem a ordem publicada no curso.</p>
            )}
          </div>

          {lessons.length > 0 ? (
            <div className="lesson-list">
              {lessons.map((lesson, index) => (
                <button
                  key={lesson.id}
                  type="button"
                  className="lesson-list-item"
                  onClick={() => setLocation(`/aulas/${lesson.id}`)}
                  aria-label={`Abrir aula ${index + 1}: ${lesson.title}`}
                >
                  <QuickLiquidSurface
                    className="lesson-list-glass"
                    dark={dark}
                  >
                    <span className="lesson-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="lesson-copy">
                      <small>
                        {lesson.subjectName || "AULA"} · {lesson.type}
                      </small>
                      <b>{lesson.title}</b>
                      <em>
                        <Clock3 size={12} />{" "}
                        {formatDuration(lesson.durationMinutes)}
                      </em>
                    </span>
                    <ChevronRight size={17} />
                  </QuickLiquidSurface>
                </button>
              ))}
            </div>
          ) : (
            <QuickLiquidSurface className="courses-empty" dark={dark}>
              <p>
                Este curso ainda não possui aulas importadas. Tente novamente
                depois da próxima sincronização.
              </p>
            </QuickLiquidSurface>
          )}
        </>
      )}
    </div>
  );
}
