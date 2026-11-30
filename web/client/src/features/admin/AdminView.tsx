import { useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { FrappeSyncPanel } from "@/features/admin/FrappeSyncPanel";

export function AdminView() {
  const [format, setFormat] = useState<"json" | "yaml">("json");
  const [payload, setPayload] = useState("");
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<any>(null);
  const [status, setStatus] = useState<
    "all" | "pending" | "reviewed" | "removed" | "dismissed"
  >("pending");
  const [reason, setReason] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const reportInput = useMemo(
    () => ({
      status: status === "all" ? undefined : status,
      reason: reason || undefined,
      from: from ? new Date(`${from}T00:00:00`) : undefined,
      to: to ? new Date(`${to}T23:59:59`) : undefined,
    }),
    [status, reason, from, to]
  );
  const importContent = trpc.content.import.useMutation();
  const reports = trpc.moderation.reports.useQuery(reportInput);
  const review = trpc.moderation.review.useMutation({
    onSuccess: () => reports.refetch(),
  });
  const permissions = trpc.adminAccess.list.useQuery();
  const updatePermission = trpc.adminAccess.update.useMutation({
    onSuccess: () => permissions.refetch(),
  });
  const inspect = (text: string, next = format) => {
    setPayload(text);
    setFormat(next);
    try {
      const d = next === "json" ? JSON.parse(text) : null;
      setPreview(
        d
          ? {
              subjects: (d.subjects || []).length,
              tracks: (d.tracks || d.courses || []).length,
              questions: (d.questions || []).length,
            }
          : { yaml: true }
      );
    } catch {
      setPreview(null);
    }
  };
  const pick = (file: File) => {
    const next = /\.ya?ml$/i.test(file.name) ? "yaml" : "json";
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => inspect(String(reader.result || ""), next);
    reader.readAsText(file);
  };
  return (
    <div className="new-page">
      <PageHeader
        kicker="ADMINISTRAÇÃO · ACERVO"
        title={
          <>
            Administre com <em>permissão e contexto.</em>
          </>
        }
        description="Importe conteúdo, controle capacidades da equipe e revise denúncias com filtros precisos."
      />
      <FrappeSyncPanel />
      <div className="admin-layout">
        <section className="admin-import-panel">
          <span className="new-kicker">IMPORTAÇÃO</span>
          <label className="admin-dropzone">
            <Upload size={22} />
            <b>{fileName || "Selecione JSON ou YAML"}</b>
            <small>Até 7 MB · clique ou arraste um arquivo</small>
            <input
              type="file"
              accept=".json,.yaml,.yml"
              onChange={e => e.target.files?.[0] && pick(e.target.files[0])}
            />
          </label>
          <div className="admin-format">
            <button
              className={format === "json" ? "selected" : ""}
              onClick={() => setFormat("json")}
            >
              JSON
            </button>
            <button
              className={format === "yaml" ? "selected" : ""}
              onClick={() => setFormat("yaml")}
            >
              YAML
            </button>
          </div>
          <textarea
            className="admin-payload"
            value={payload}
            onChange={e => inspect(e.target.value)}
            placeholder="Cole o conteúdo aqui para pré-visualizar..."
          />
          <Button
            className="new-primary"
            disabled={!payload || importContent.isPending}
            onClick={() => importContent.mutate({ format, payload })}
          >
            {importContent.isPending ? "Importando..." : "Importar conteúdo"}
          </Button>
          {importContent.data && (
            <p className="admin-success">
              Importado: {importContent.data.questionsCreated} questões,{" "}
              {importContent.data.modulesCreated} módulos e{" "}
              {importContent.data.tracksCreated} trilhas.
            </p>
          )}
        </section>
        <aside className="admin-preview">
          <span className="new-kicker">PRÉ-VISUALIZAÇÃO</span>
          <h2>{preview ? "Conteúdo reconhecido" : "Aguardando arquivo"}</h2>
          {preview ? (
            <div className="admin-metrics">
              <b>
                {preview.subjects ?? "—"}
                <small>disciplinas</small>
              </b>
              <b>
                {preview.tracks ?? "—"}
                <small>trilhas/cursos</small>
              </b>
              <b>
                {preview.questions ?? "—"}
                <small>questões</small>
              </b>
            </div>
          ) : (
            <p>O resumo do catálogo aparecerá aqui antes da importação.</p>
          )}
        </aside>
      </div>
      <section className="moderation-panel">
        <div className="section-head">
          <div>
            <span className="new-kicker">MODERAÇÃO</span>
            <h3>Fila de denúncias</h3>
          </div>
          <span>{reports.data?.length || 0} resultados</span>
        </div>
        <div className="moderation-filters">
          <select
            value={status}
            onChange={e => setStatus(e.target.value as typeof status)}
          >
            <option value="pending">Pendentes</option>
            <option value="reviewed">Revisadas</option>
            <option value="dismissed">Arquivadas</option>
            <option value="removed">Removidas</option>
            <option value="all">Todos os status</option>
          </select>
          <input
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Buscar motivo..."
          />
          <input
            type="date"
            value={from}
            onChange={e => setFrom(e.target.value)}
          />
          <input type="date" value={to} onChange={e => setTo(e.target.value)} />
        </div>
        {reports.data?.length ? (
          reports.data.map(item => (
            <article className="report-row" key={item.id}>
              <div>
                <b>{item.title}</b>
                <p>{item.reason}</p>
                <small>
                  {item.status} ·{" "}
                  {new Date(item.createdAt).toLocaleDateString("pt-BR")}
                </small>
              </div>
              {item.status === "pending" && (
                <div className="gallery-actions">
                  <button
                    onClick={() =>
                      review.mutate({
                        reportId: item.id,
                        decision: "dismissed",
                      })
                    }
                  >
                    Arquivar
                  </button>
                  <button
                    className="danger-action"
                    onClick={() =>
                      review.mutate({ reportId: item.id, decision: "removed" })
                    }
                  >
                    Remover card
                  </button>
                </div>
              )}
            </article>
          ))
        ) : (
          <div className="gallery-empty">
            <p>Nenhuma denúncia corresponde aos filtros.</p>
          </div>
        )}
      </section>
      <section className="moderation-panel">
        <div className="section-head">
          <div>
            <span className="new-kicker">ACESSO DA EQUIPE</span>
            <h3>Permissões granulares</h3>
          </div>
          <span>Importação · moderação</span>
        </div>
        {permissions.data?.length ? (
          permissions.data.map(item => (
            <div className="permission-row" key={item.userId}>
              <div>
                <b>{item.name || item.email || `Usuário ${item.userId}`}</b>
                <small>{item.email || ""}</small>
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={item.canImportContent === 1}
                  onChange={e =>
                    updatePermission.mutate({
                      userId: item.userId,
                      canImportContent: e.target.checked,
                      canModerateFeed: item.canModerateFeed === 1,
                    })
                  }
                />{" "}
                importar
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={item.canModerateFeed === 1}
                  onChange={e =>
                    updatePermission.mutate({
                      userId: item.userId,
                      canImportContent: item.canImportContent === 1,
                      canModerateFeed: e.target.checked,
                    })
                  }
                />{" "}
                moderar
              </label>
            </div>
          ))
        ) : (
          <p className="gallery-empty">
            Nenhum override cadastrado. Administradores sem override possuem as
            duas capacidades.
          </p>
        )}
      </section>
    </div>
  );
}
