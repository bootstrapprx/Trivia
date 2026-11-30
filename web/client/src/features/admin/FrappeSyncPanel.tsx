import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  ExternalLink,
} from "lucide-react";

export function FrappeSyncPanel() {
  const status = trpc.frappeLms.status.useQuery();
  const preview = trpc.frappeLms.preview.useQuery(
    { maxCourses: 10 },
    { enabled: false }
  );
  const sync = trpc.frappeLms.syncTrivia.useMutation();
  return (
    <section className="moderation-panel frappe-sync-panel">
      <div className="section-head">
        <div>
          <span className="new-kicker">ALIMENTADOR MASTER · KODOO.ONLINE</span>
          <h3>Frappe LMS & Trivia Sync</h3>
        </div>
        <span>{status.data?.configured ? "Conectado" : "Não configurado"}</span>
      </div>
      <p>
        {status.data?.message || "Verificando o conector seguro do servidor…"}
      </p>
      <div className="frappe-sync-actions">
        <Button
          className="paper-button"
          disabled={!status.data?.configured || preview.isFetching}
          onClick={() => preview.refetch()}
        >
          {preview.isFetching ? "Consultando…" : "Pré-visualizar acervo"}
        </Button>
        <Button
          className="new-primary"
          disabled={!status.data?.configured || sync.isPending}
          onClick={() => sync.mutate({ maxCourses: 30 })}
        >
          {sync.isPending ? "Sincronizando…" : "Sincronizar de kodoo.online"}
        </Button>
        {status.data?.studioUrl && (
          <a
            className="paper-button"
            href={status.data.studioUrl}
            target="_blank"
            rel="noreferrer"
          >
            Abrir kodoo.online <ExternalLink size={14} />
          </a>
        )}
      </div>
      {preview.data && (
        <p className="admin-success">
          Prévia: {preview.data.courses} cursos, {preview.data.modules} módulos,{" "}
          {preview.data.questions ?? 0} questões e {preview.data.materials ?? 0}{" "}
          materiais encontrados.
        </p>
      )}
      {sync.data && (
        <p className="admin-success">
          Sincronizado: {sync.data.tracksCreated} trilhas,{" "}
          {sync.data.modulesCreated} módulos, {sync.data.questionsCreated}{" "}
          questões e {sync.data.materialsCreated ?? 0} materiais novos.
        </p>
      )}
    </section>
  );
}
