import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Bell,
} from "lucide-react";
import { layerMeta } from "@/app/layers";
import { type LearningLayer } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

export function NotificationHistoryView() {
  const { user } = useAuth();
  const notifications = trpc.notifications.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const preferences = trpc.notifications.preferences.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => notifications.refetch(),
  });
  const updatePreference = trpc.notifications.updatePreference.useMutation({
    onSuccess: () => preferences.refetch(),
  });
  const label = (type: string) =>
    type === "comment"
      ? "Comentário"
      : type === "reaction"
        ? "Reação"
        : type === "layer_progress"
          ? "Próximo desbloqueio"
          : "Moderação";
  return (
    <div className="new-page">
      <PageHeader
        kicker="CENTRAL DE NOTIFICAÇÕES"
        title="Tudo que merece a sua atenção."
        description="Consulte seu histórico e escolha em quais camadas a Trivia deve avisar sobre a proximidade do próximo desbloqueio."
        action={
          <Button className="paper-button" onClick={() => markRead.mutate()}>
            Marcar tudo como lido
          </Button>
        }
      />
      <div className="notifications-layout">
        <section className="notification-history-panel">
          <div className="section-head">
            <div>
              <span className="new-kicker">HISTÓRICO</span>
              <h3>Suas notificações</h3>
            </div>
            <span className="period-chip">
              {notifications.data?.length || 0} registros
            </span>
          </div>
          {notifications.data?.length ? (
            notifications.data.map(item => (
              <article
                className={`notification-history-row ${item.readAt ? "read" : "unread"}`}
                key={item.id}
              >
                <span className="notification-history-icon">
                  <Bell size={15} />
                </span>
                <div>
                  <b>{label(item.type)}</b>
                  <p>{item.message}</p>
                  <small>
                    {new Date(item.createdAt).toLocaleString("pt-BR")}
                  </small>
                </div>
                {!item.readAt && <i>nova</i>}
              </article>
            ))
          ) : (
            <div className="notification-history-empty">
              <Bell size={22} />
              <b>Você está em dia.</b>
              <p>Novos alertas de interação e progresso aparecerão aqui.</p>
            </div>
          )}
        </section>
        <aside className="notification-preferences">
          <span className="new-kicker">PREFERÊNCIAS</span>
          <h3>Alertas por camada</h3>
          <p>
            Ative ou pause os avisos de proximidade sem alterar seu progresso.
          </p>
          {(
            preferences.data ||
            (["trivia", "180", "360"] as LearningLayer[]).map(layer => ({
              layer,
              enabled: 1,
            }))
          ).map(item => (
            <button
              className={`preference-row ${item.enabled ? "enabled" : "disabled"}`}
              key={item.layer}
              onClick={() =>
                updatePreference.mutate({
                  layer: item.layer as LearningLayer,
                  enabled: !item.enabled,
                })
              }
            >
              <span>
                <b>{layerMeta[item.layer as LearningLayer].label}</b>
                <small>
                  {item.layer === "180"
                    ? "Base e hábito"
                    : item.layer === "trivia"
                      ? "Prática e desafios"
                      : "Aprovação integrada"}
                </small>
              </span>
              <strong>
                {item.enabled ? "Ativo" : "Pausado"}
                <em>{item.enabled ? "✓" : "—"}</em>
              </strong>
            </button>
          ))}
          <small className="preference-note">
            Você continuará recebendo comentários, reações e avisos de
            moderação.
          </small>
        </aside>
      </div>
    </div>
  );
}
