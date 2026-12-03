import type { LearningLayer } from "@/app/types";
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  ArrowUpRight,
  ExternalLink,
  FileText,
  GraduationCap,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export function MaterialsView({ layer }: { layer: LearningLayer }) {
  const { user } = useAuth();
  const subjectsQuery = trpc.materials.subjects.useQuery();
  const materials = trpc.materials.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const recommended = trpc.materials.recommended.useQuery({ layer });
  const upload = trpc.materials.upload.useMutation({
    onSuccess: () => {
      materials.refetch();
      setFile(null);
      setTitle("");
    },
  });
  const [subjectId, setSubjectId] = useState("");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const subjectOptions = subjectsQuery.data?.length
    ? subjectsQuery.data
    : [
        { id: 1, name: "Direito Constitucional" },
        { id: 2, name: "Português" },
        { id: 3, name: "Raciocínio Lógico" },
      ];
  const sendFile = () => {
    setError("");
    if (!file || !subjectId || !title.trim()) {
      setError("Preencha o título, a disciplina e escolha um PDF.");
      return;
    }
    if (
      !/\.pdf$/i.test(file.name) ||
      (file.type && file.type !== "application/pdf")
    ) {
      setError("Envie somente arquivos PDF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("O resumo deve ter no máximo 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result || "");
      upload.mutate({
        subjectId: Number(subjectId),
        title: title.trim(),
        fileName: file.name,
        fileType: "application/pdf",
        fileBase64: base64,
      });
    };
    reader.readAsDataURL(file);
  };
  return (
    <div className="new-page">
      <PageHeader
        kicker="BIBLIOTECA PESSOAL & CURADORIA"
        title="Seus resumos, na sua rota."
        description="Envie materiais em PDF, vincule cada um à disciplina certa e consulte apostilas e orientações publicadas pelos professores."
      />
      {(recommended.data?.length || 0) > 0 && (
        <section className="moderation-panel" style={{ marginBottom: 24 }}>
          <div className="section-head">
            <div>
              <span className="new-kicker">CURADORIA DOS PROFESSORES</span>
              <h3>Apostilas, avisos e guias recomendados</h3>
            </div>
            <span className="period-chip">
              {recommended.data?.length || 0} materiais
            </span>
          </div>
          <div className="materials-list">
            {(recommended.data || []).map((item: any) => (
              <article className="material-row" key={item.id}>
                <span className="material-icon">
                  <GraduationCap size={17} />
                </span>
                <span style={{ flex: 1 }}>
                  <b>
                    {item.title}
                    {item.pinned ? " · ★ Destaque" : ""}
                  </b>
                  <small>
                    {item.subjectName || "Geral"} · Camada{" "}
                    {String(item.layer).toUpperCase()} · {item.kind}
                  </small>
                  <p style={{ margin: "4px 0 0", fontSize: 13 }}>
                    {item.description}
                  </p>
                </span>
                {item.contentUrl && (
                  <a
                    className="under-link"
                    href={item.contentUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Abrir <ExternalLink size={14} />
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      <div className="materials-layout">
        <section className="material-upload-card">
          <span className="route-label">
            <span /> NOVO MATERIAL
          </span>
          <h2>Adicione um resumo à sua biblioteca.</h2>
          <p>
            Arquivos de até 5 MB ficam disponíveis para estudo offline dentro da
            sua rota.
          </p>
          <label>
            Título do resumo
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Ex.: Mapa mental — Organização do Estado"
            />
          </label>
          <label>
            Disciplina
            <select
              value={subjectId}
              onChange={e => setSubjectId(e.target.value)}
            >
              <option value="">Selecione uma disciplina</option>
              {subjectOptions.map(subject => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
          <label className="file-drop">
            <Upload size={18} />
            <span>
              {file ? file.name : "Escolha um PDF do seu dispositivo"}
              <small>PDF · até 5 MB</small>
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={e => setFile(e.target.files?.[0] || null)}
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button
            className="new-primary"
            onClick={sendFile}
            disabled={upload.isPending}
          >
            {upload.isPending ? "Enviando resumo..." : "Salvar na biblioteca"}{" "}
            <ArrowUpRight size={15} />
          </button>
        </section>
        <section className="materials-list">
          <div className="section-head">
            <div>
              <span className="new-kicker">MEUS ARQUIVOS</span>
              <h3>Revisão feita sob medida.</h3>
            </div>
            <span className="material-count">
              {materials.data?.length || 0} PDFs
            </span>
          </div>
          {materials.data?.length ? (
            materials.data.map(material => (
              <a
                className="material-row"
                href={material.fileUrl}
                target="_blank"
                rel="noreferrer"
                key={material.id}
              >
                <span className="material-icon">
                  <FileText size={17} />
                </span>
                <span>
                  <b>{material.title}</b>
                  <small>
                    {material.subject || "Disciplina"} ·{" "}
                    {(material.fileSize / 1024 / 1024).toFixed(1)} MB
                  </small>
                </span>
                <ArrowUpRight size={15} />
              </a>
            ))
          ) : (
            <div className="materials-empty">
              <FileText size={22} />
              <b>Sua biblioteca começa aqui.</b>
              <p>
                Envie o primeiro resumo para encontrá-lo junto da disciplina
                correspondente.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
