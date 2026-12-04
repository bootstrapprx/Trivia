import {
  BookOpen,
  ChevronRight,
  Clock3,
  GraduationCap,
  RefreshCw,
} from "lucide-react";
import type { inferRouterOutputs } from "@trpc/server";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { groupCourseVersions } from "@shared/courseVersions";
import type { LearningLayer } from "@/app/types";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { QuickLiquidSurface } from "@/components/QuickLiquidSurface";
import { trpc } from "@/lib/trpc";
import type { AppRouter } from "../../../../server/routers";

function formatDuration(minutes: number | null) {
  if (minutes === null || minutes <= 0) return "Duração não informada";
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (hours && remaining) return `${hours} h ${remaining} min`;
  if (hours) return `${hours} h`;
  return `${remaining} min`;
}

type CourseTheme = ReturnType<
  typeof groupCourseVersions<CourseCatalogEntry>
>[number];
type CourseCatalogEntry =
  inferRouterOutputs<AppRouter>["content"]["courseCatalog"][number];

function CourseThemeCard({
  theme,
  dark,
}: {
  theme: CourseTheme;
  dark: boolean;
}) {
  const [selectedId, setSelectedId] = useState(theme.defaultCourse.id);
  const course =
    theme.variants.find(variant => variant.id === selectedId) ??
    theme.defaultCourse;

  return (
    <article>
      <QuickLiquidSurface className="course-card-glass" dark={dark}>
        <div className="course-card-topline">
          <span className="course-exam">{course.exam}</span>
        </div>
        <div className="course-card-body">
          <span className="course-icon" aria-hidden="true">
            <GraduationCap size={18} />
          </span>
          <h3>{theme.title}</h3>
          <p>
            {course.description || "Conteúdo publicado pela equipe pedagógica."}
          </p>
        </div>
        {theme.variants.length > 1 ? (
          <label className="course-version-select">
            <span>Profundidade</span>
            <select
              value={course.id}
              onChange={event => setSelectedId(Number(event.target.value))}
              aria-label={`Profundidade de ${theme.title}`}
            >
              {theme.variants.map(variant => (
                <option key={variant.id} value={variant.id}>
                  {variant.courseDepth}
                </option>
              ))}
            </select>
          </label>
        ) : course.courseDepth ? (
          <p className="course-exam">Profundidade {course.courseDepth}</p>
        ) : null}
        <div className="course-card-meta">
          <span>
            <BookOpen size={13} /> {course.moduleCount}{" "}
            {course.moduleCount === 1 ? "aula" : "aulas"}
          </span>
          <span>
            <Clock3 size={13} /> {formatDuration(course.durationMinutes)}
          </span>
        </div>
        {course.completedLessons > 0 && (
          <p>
            {course.completedLessons} de {course.moduleCount} aulas concluídas
            na agenda
          </p>
        )}
        <Button variant="outline" asChild className="course-open-link">
          <Link
            href={`/cursos/${course.id}`}
            aria-label={`Abrir ${theme.title}${course.courseDepth ? `, versão ${course.courseDepth}` : ""}`}
          >
            Abrir curso <ChevronRight size={17} aria-hidden="true" />
          </Link>
        </Button>
      </QuickLiquidSurface>
    </article>
  );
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
  const themes = groupCourseVersions(catalog.data ?? []);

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

      {!catalog.isLoading && !catalog.isError && themes.length > 0 && (
        <>
          <div className="courses-section-heading">
            <div>
              <span>CAMADA {layer.toUpperCase()}</span>
              <h2>
                {themes.length} {themes.length === 1 ? "tema" : "temas"}{" "}
                disponíveis
              </h2>
            </div>
            <p>Abra um curso para ver a sequência completa de aulas.</p>
          </div>
          <div className="course-grid">
            {themes.map(theme => (
              <CourseThemeCard key={theme.key} theme={theme} dark={dark} />
            ))}
          </div>
        </>
      )}

      {!catalog.isLoading && !catalog.isError && themes.length === 0 && (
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
