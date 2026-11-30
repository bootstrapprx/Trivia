import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  ArrowUpRight,
  ExternalLink,
  LayoutGrid,
  Pin,
  Trash2,
} from "lucide-react";
import { type View, type LearningLayer } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

export function ProfessorDashboardView({ onChange }: { onChange: (v: View) => void }) {
  const overview = trpc.professor.overview.useQuery();
  const bridge = trpc.professor.kodooBridge.useQuery();
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const materialsQuery = trpc.professor.materials.useQuery({});
  const syncKodoo = trpc.professor.syncFromKodoo.useMutation({
    onSuccess: () => {
      overview.refetch();
      bridge.refetch();
      materialsQuery.refetch();
    },
  });
  const publishMaterial = trpc.professor.publishMaterial.useMutation({
    onSuccess: () => {
      materialsQuery.refetch();
      overview.refetch();
      bridge.refetch();
      setMatTitle("");
      setMatDesc("");
      setMatUrl("");
      setMatPinned(false);
    },
  });
  const removeMaterial = trpc.professor.removeMaterial.useMutation({
    onSuccess: () => {
      materialsQuery.refetch();
      overview.refetch();
      bridge.refetch();
    },
  });
  const pinComment = trpc.professor.pinComment.useMutation({
    onSuccess: () => overview.refetch(),
  });

  const [matTitle, setMatTitle] = useState("");
  const [matDesc, setMatDesc] = useState("");
  const [matKind, setMatKind] = useState<
    "apostila" | "resumo" | "aviso" | "video"
  >("apostila");
  const [matLayer, setMatLayer] = useState<LearningLayer>("trivia");
  const [matSubjectId, setMatSubjectId] = useState("");
  const [matUrl, setMatUrl] = useState("");
  const [matPinned, setMatPinned] = useState(false);

  const stats = overview.data;
  const studioUrl =
    bridge.data?.studioUrl || "https://kodoo.online/app/concursos";
  const canSubmitMat =
    matTitle.trim().length >= 3 &&
    matDesc.trim().length >= 3 &&
    !publishMaterial.isPending;

  const handlePublishMaterial = () => {
    if (!canSubmitMat) return;
    publishMaterial.mutate({
      title: matTitle.trim(),
      description: matDesc.trim(),
      kind: matKind,
      layer: matLayer,
      subjectId: matSubjectId ? Number(matSubjectId) : undefined,
      contentUrl: matUrl.trim() ? matUrl.trim() : undefined,
      pinned: matPinned,
    });
  };

  return (
    <div className="new-page">
      <PageHeader
        kicker="ACESSO EXCLUSIVO · PAINEL DO PROFESSOR"
        title={
          <>
            Acompanhe a turma e <em>oriente cada camada.</em>
          </>
        }
        description="Você mantém sua estação pessoal idêntica à dos alunos para vivenciar a plataforma, somada a este painel exclusivo de acompanhamento pedagógico e integração com kodoo.online."
        action={
          <div
            className="header-actions"
            style={{ display: "flex", gap: 10, flexWrap: "wrap" }}
          >
            <Button className="paper-button" onClick={() => onChange("home")}>
              <LayoutGrid size={15} /> Minha página pessoal
            </Button>
            <a
              className="new-primary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 16px",
                borderRadius: 999,
                textDecoration: "none",
              }}
              href={studioUrl}
              target="_blank"
              rel="noreferrer"
            >
              Estúdio kodoo.online <ExternalLink size={15} />
            </a>
          </div>
        }
      />

      {/* Ponte Editorial com kodoo.online */}
      <section className="moderation-panel frappe-sync-panel">
        <div className="section-head">
          <div>
            <span className="new-kicker">PONTE EDITORIAL · KODOO.ONLINE</span>
            <h3>Acervo sincronizado entre o backoffice e o Trivia</h3>
          </div>
          <span>
            {bridge.data?.configured
              ? "Conectado a kodoo.online"
              : "Aguardando credenciais"}
          </span>
        </div>
        <p>
          Cursos:{" "}
          <b>{bridge.data?.counts?.courses ?? stats?.catalog?.courses ?? 0}</b>{" "}
          · Módulos:{" "}
          <b>{bridge.data?.counts?.modules ?? stats?.catalog?.modules ?? 0}</b>{" "}
          · Questões aprovadas:{" "}
          <b>
            {bridge.data?.counts?.questions ?? stats?.catalog?.questions ?? 0}
          </b>{" "}
          · Materiais:{" "}
          <b>
            {bridge.data?.counts?.materials ?? stats?.catalog?.materials ?? 0}
          </b>
        </p>
        <div className="frappe-sync-actions">
          <Button
            className="new-primary"
            disabled={!bridge.data?.configured || syncKodoo.isPending}
            onClick={() =>
              syncKodoo.mutate({ maxCourses: 40, maxQuestions: 1500 })
            }
          >
            {syncKodoo.isPending
              ? "Sincronizando acervo…"
              : "Sincronizar questões, cursos e materiais"}
          </Button>
          <a
            className="paper-button"
            href={studioUrl}
            target="_blank"
            rel="noreferrer"
          >
            Alimentar questões e cursos em kodoo.online{" "}
            <ExternalLink size={14} />
          </a>
        </div>
        {syncKodoo.data && (
          <p className="admin-success">
            Sincronização concluída: +{syncKodoo.data.tracksCreated} cursos, +
            {syncKodoo.data.modulesCreated} módulos, +
            {syncKodoo.data.questionsCreated} questões e +
            {syncKodoo.data.materialsCreated ?? 0} materiais.
          </p>
        )}
        {syncKodoo.error && (
          <p className="form-error">{syncKodoo.error.message}</p>
        )}
      </section>

      {/* KPIs da Turma */}
      <div className="stats-summary">
        <div>
          <small>ALUNOS NA PLATAFORMA</small>
          <b>{stats?.totalStudents ?? 0}</b>
          <span>{stats?.activeStudents7d ?? 0} ativos nos últimos 7 dias</span>
        </div>
        <div>
          <small>APROVEITAMENTO DA TURMA</small>
          <b>{stats?.totalAttempts ? `${stats.averageAccuracy}%` : "—"}</b>
          <span>em {stats?.totalAttempts ?? 0} simulados realizados</span>
        </div>
        <div>
          <small>PRONTIDÃO POR CAMADA</small>
          <b>
            {stats?.layerReadiness?.trivia ?? 0}% ·{" "}
            {stats?.layerReadiness?.["180"] ?? 0}% ·{" "}
            {stats?.layerReadiness?.["360"] ?? 0}%
          </b>
          <span>Trivia (Base) · 180 (Prática) · 360 (Aprovação)</span>
        </div>
      </div>

      {/* Desempenho por Disciplina & Radar de Questões Críticas */}
      <div className="stats-grid">
        <section className="stats-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">TERMÔMETRO POR DISCIPLINA</span>
              <h3>Onde a turma precisa de reforço.</h3>
            </div>
            <span className="period-chip">Menor acerto primeiro</span>
          </div>
          <div className="subject-bars">
            {(stats?.subjectPerformance?.length
              ? stats.subjectPerformance
              : [
                  {
                    name: "Aguardando tentativas dos alunos",
                    accuracy: 0,
                    totalQuestions: 0,
                  },
                ]
            ).map((item, index) => (
              <div key={item.name}>
                <div>
                  <span>{item.name}</span>
                  <b>{item.totalQuestions ? `${item.accuracy}%` : "—"}</b>
                </div>
                <div
                  className={`subject-track ${index % 2 ? "green" : "coral"}`}
                >
                  <i style={{ width: `${item.accuracy}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="stats-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">RADAR PEDAGÓGICO</span>
              <h3>Questões e tópicos mais errados.</h3>
            </div>
            <Button
              className="paper-button"
              onClick={() => onChange("questions")}
            >
              Abrir questões <ArrowUpRight size={14} />
            </Button>
          </div>
          {stats?.hardestQuestions?.length ? (
            <div className="attempts-table">
              {stats.hardestQuestions.map(q => (
                <div className="attempt-line" key={q.id}>
                  <span>
                    <b>{q.topic}</b> · {q.subject} ({q.board})
                  </span>
                  <b>{q.errors} erros</b>
                  <small>{q.difficulty}</small>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: "var(--muted-foreground)", fontSize: 14 }}>
              Assim que os alunos concluírem simulados, os pontos de maior erro
              aparecerão aqui para orientar revisões.
            </p>
          )}
        </section>
      </div>

      {/* Publicação de Materiais/Avisos pelo Professor & Dúvidas Recentes */}
      <div className="admin-layout" style={{ marginTop: 24 }}>
        <section className="admin-import-panel">
          <span className="new-kicker">PUBLICAR PARA OS ALUNOS</span>
          <h3>Novo material, apostila ou orientação</h3>
          <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
            <input
              value={matTitle}
              onChange={e => setMatTitle(e.target.value)}
              placeholder="Título (ex.: Caderno comentado — Controle Externo)"
            />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 8,
              }}
            >
              <select
                value={matKind}
                onChange={e => setMatKind(e.target.value as typeof matKind)}
              >
                <option value="apostila">Apostila</option>
                <option value="resumo">Resumo</option>
                <option value="aviso">Aviso pedagógico</option>
                <option value="video">Vídeo / Aula</option>
              </select>
              <select
                value={matLayer}
                onChange={e => setMatLayer(e.target.value as LearningLayer)}
              >
                <option value="trivia">Camada Trivia</option>
                <option value="180">Camada 180</option>
                <option value="360">Camada 360</option>
              </select>
              <select
                value={matSubjectId}
                onChange={e => setMatSubjectId(e.target.value)}
              >
                <option value="">Todas as disciplinas</option>
                {(subjectsQuery.data || []).map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={matUrl}
              onChange={e => setMatUrl(e.target.value)}
              placeholder="Link opcional do PDF ou aula (https://...)"
            />
            <textarea
              className="admin-payload"
              style={{ minHeight: 90 }}
              value={matDesc}
              onChange={e => setMatDesc(e.target.value)}
              placeholder="Orientação de estudo ou resumo que aparecerá na biblioteca dos alunos..."
            />
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 13,
              }}
            >
              <input
                type="checkbox"
                checked={matPinned}
                onChange={e => setMatPinned(e.target.checked)}
              />
              Destacar no topo da biblioteca dos alunos
            </label>
            <Button
              className="new-primary"
              disabled={!canSubmitMat}
              onClick={handlePublishMaterial}
            >
              {publishMaterial.isPending
                ? "Publicando…"
                : "Publicar para a turma"}
            </Button>
          </div>
        </section>

        <aside className="admin-preview">
          <span className="new-kicker">
            MATERIAIS PUBLICADOS ({materialsQuery.data?.length || 0})
          </span>
          {materialsQuery.data?.length ? (
            <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
              {materialsQuery.data.slice(0, 6).map((item: any) => (
                <div
                  key={item.id}
                  className="report-row"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <div>
                    <b>
                      {item.title}
                      {item.pinned ? " ★" : ""}
                    </b>
                    <small style={{ display: "block" }}>
                      {item.subjectName || "Geral"} ·{" "}
                      {String(item.layer).toUpperCase()} ·{" "}
                      {item.source === "frappe-lms"
                        ? "kodoo.online"
                        : item.authorName || "Professor"}
                    </small>
                  </div>
                  <button
                    className="danger-action"
                    onClick={() => removeMaterial.mutate({ id: item.id })}
                    title="Remover material"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p>
              Publique uma orientação aqui ou sincronize apostilas aprovadas do
              kodoo.online.
            </p>
          )}
        </aside>
      </div>

      {/* Últimas interações dos alunos em questões */}
      <section className="moderation-panel" style={{ marginTop: 24 }}>
        <div className="section-head">
          <div>
            <span className="new-kicker">INTERAÇÃO NAS QUESTÕES</span>
            <h3>Comentários e dúvidas recentes</h3>
          </div>
          <Button
            className="paper-button"
            onClick={() => onChange("community")}
          >
            Ir para Comunidade <ArrowUpRight size={14} />
          </Button>
        </div>
        {stats?.recentStudentComments?.length ? (
          stats.recentStudentComments.map(c => (
            <article className="report-row" key={c.id}>
              <div>
                <b>
                  {c.author} · {c.topic} {c.isPinned ? "★ Fixado" : ""}
                </b>
                <p>{c.body}</p>
              </div>
              <div className="gallery-actions">
                <button
                  onClick={() =>
                    pinComment.mutate({ commentId: c.id, pinned: !c.isPinned })
                  }
                >
                  <Pin size={13} /> {c.isPinned ? "Desafixar" : "Fixar"}
                </button>
                <button onClick={() => onChange("questions")}>
                  Ver questão
                </button>
              </div>
            </article>
          ))
        ) : (
          <div className="gallery-empty">
            <p>Nenhum comentário registrado nas questões ainda.</p>
          </div>
        )}
      </section>
    </div>
  );
}
