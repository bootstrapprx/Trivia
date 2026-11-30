import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CircleHelp,
  Clock3,
  ExternalLink,
  Play,
  RefreshCw,
} from "lucide-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { QuickLiquidSurface } from "@/components/QuickLiquidSurface";
import { trpc } from "@/lib/trpc";

function youtubeEmbedUrl(rawUrl: string | null | undefined) {
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    let id = "";
    if (host === "youtu.be")
      id = url.pathname.split("/").filter(Boolean)[0] || "";
    else if (
      ["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)
    ) {
      id =
        url.searchParams.get("v") ||
        url.pathname.match(/\/(?:embed|shorts)\/([^/]+)/)?.[1] ||
        "";
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id)
      ? `https://www.youtube-nocookie.com/embed/${id}`
      : null;
  } catch {
    return null;
  }
}

function safeExternalUrl(rawUrl: string | null | undefined) {
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function ClassroomView({
  moduleId,
  dark,
}: {
  moduleId: number;
  dark: boolean;
}) {
  const [, setLocation] = useLocation();
  const query = trpc.content.classroomLesson.useQuery({ moduleId });
  const room = query.data;
  const embedUrl = youtubeEmbedUrl(room?.lesson.videoUrl);
  const externalVideoUrl = embedUrl
    ? null
    : safeExternalUrl(room?.lesson.videoUrl);

  return (
    <div className="new-page courses-page classroom-page">
      <PageHeader
        kicker={
          room
            ? `${room.course.title} · AULA ${String(room.position).padStart(2, "0")} DE ${String(room.totalLessons).padStart(2, "0")}`
            : "SALA DE AULA · TRIVIA"
        }
        title={room?.lesson.title ?? "Sala de aula"}
        description={
          room?.lesson.subject ??
          "Abra uma aula para estudar o conteúdo publicado."
        }
        action={
          <Button
            variant="outline"
            onClick={() =>
              setLocation(room ? `/cursos/${room.course.id}` : "/cursos")
            }
          >
            <ArrowLeft size={15} /> {room ? "Voltar ao curso" : "Cursos"}
          </Button>
        }
      />

      {query.isLoading && (
        <div className="courses-state" role="status">
          Preparando sua sala de aula…
        </div>
      )}
      {query.isError && (
        <div className="courses-state is-error" role="alert">
          <b>Não foi possível abrir esta aula.</b>
          <p>Confira a conexão e tente novamente.</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            <RefreshCw size={14} /> Tentar novamente
          </Button>
        </div>
      )}
      {!query.isLoading && !query.isError && !room && (
        <QuickLiquidSurface className="courses-empty" dark={dark}>
          <BookOpen size={22} />
          <h2>A aula não está disponível.</h2>
          <p>
            Ela pode ter sido retirada do curso. Volte ao catálogo para escolher
            outra.
          </p>
          <Button variant="outline" onClick={() => setLocation("/cursos")}>
            Ver cursos disponíveis
          </Button>
        </QuickLiquidSurface>
      )}

      {room && !query.isLoading && !query.isError && (
        <>
          <div className="classroom-meta">
            <span>
              <BookOpen size={13} /> {room.course.title}
            </span>
            <span>
              <Clock3 size={13} />
              {room.lesson.durationMinutes > 0
                ? `${room.lesson.durationMinutes} min informados`
                : "Duração não informada"}
            </span>
            <span>
              {room.position} de {room.totalLessons} aulas nesta sequência
            </span>
          </div>

          {embedUrl ? (
            <QuickLiquidSurface className="classroom-video-frame" dark={dark}>
              <iframe
                src={embedUrl}
                title={`Vídeo da aula: ${room.lesson.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </QuickLiquidSurface>
          ) : externalVideoUrl ? (
            <QuickLiquidSurface className="classroom-video-link" dark={dark}>
              <span className="classroom-play-icon">
                <Play size={19} />
              </span>
              <div>
                <b>Vídeo desta aula</b>
                <p>O material abre em uma nova aba.</p>
              </div>
              <a href={externalVideoUrl} target="_blank" rel="noreferrer">
                Assistir <ExternalLink size={13} />
              </a>
            </QuickLiquidSurface>
          ) : null}

          <div className="classroom-layout">
            <QuickLiquidSurface className="classroom-reading" dark={dark}>
              <div className="classroom-reading-head">
                <span>CONTEÚDO DA AULA</span>
                <h2>{room.lesson.title}</h2>
              </div>
              {room.lesson.content ? (
                <div
                  className="classroom-rich-text"
                  dangerouslySetInnerHTML={{ __html: room.lesson.content }}
                />
              ) : !embedUrl && !externalVideoUrl ? (
                <div className="classroom-content-missing" role="status">
                  <BookOpen size={20} />
                  <b>O conteúdo desta aula ainda não foi sincronizado.</b>
                  <p>
                    Não há texto ou vídeo disponível no registro recebido do
                    curso. Você pode voltar à lista e escolher outra aula.
                  </p>
                </div>
              ) : (
                <div className="classroom-video-note">
                  <Play size={15} /> O vídeo acima é o conteúdo publicado para
                  esta aula.
                </div>
              )}
            </QuickLiquidSurface>

            <aside className="classroom-aside">
              <QuickLiquidSurface className="classroom-course-card" dark={dark}>
                <span>NO CURSO</span>
                <b>{room.course.title}</b>
                <p>
                  {room.course.exam} · {room.lesson.subject}
                </p>
                <Button
                  variant="outline"
                  onClick={() => setLocation(`/cursos/${room.course.id}`)}
                >
                  <BookOpen size={14} /> Ver todas as aulas
                </Button>
              </QuickLiquidSurface>
              {room.lesson.type.toLowerCase().includes("quest") && (
                <QuickLiquidSurface
                  className="classroom-practice-card"
                  dark={dark}
                >
                  <CircleHelp size={17} />
                  <b>Quer praticar?</b>
                  <p>Abra o banco de questões depois de concluir a leitura.</p>
                  <Button
                    variant="outline"
                    onClick={() => setLocation("/questoes")}
                  >
                    Praticar questões <ArrowRight size={13} />
                  </Button>
                </QuickLiquidSurface>
              )}
            </aside>
          </div>

          <nav
            className="classroom-sequence"
            aria-label="Navegação entre aulas"
          >
            {room.previous ? (
              <Button
                variant="outline"
                onClick={() => setLocation(`/aulas/${room.previous?.id}`)}
              >
                <ArrowLeft size={14} /> Aula anterior
              </Button>
            ) : (
              <span />
            )}
            <span>
              Aula {room.position} de {room.totalLessons}
            </span>
            {room.next ? (
              <Button
                className="new-primary"
                onClick={() => setLocation(`/aulas/${room.next?.id}`)}
              >
                Próxima aula <ArrowRight size={14} />
              </Button>
            ) : (
              <Button
                className="new-primary"
                onClick={() => setLocation(`/cursos/${room.course.id}`)}
              >
                Fim da sequência <BookOpen size={14} />
              </Button>
            )}
          </nav>
        </>
      )}
    </div>
  );
}
