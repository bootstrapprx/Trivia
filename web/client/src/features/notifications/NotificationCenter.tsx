import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  ArrowUpRight,
  Bell,
  X,
} from "lucide-react";
import { type View } from "@/app/types";

export function NotificationCenter({ onChange }: { onChange?: (view: View) => void }) {
  const { user } = useAuth();
  const query = trpc.notifications.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => query.refetch(),
  });
  const [open, setOpen] = useState(false);
  const unread = (query.data || []).filter(item => !item.readAt).length;
  const label = (type: string) =>
    type === "comment"
      ? "Comentário"
      : type === "reaction"
        ? "Reação"
        : type === "layer_progress"
          ? "Próximo desbloqueio"
          : "Moderação";

  return (
    <div className="header-notification-wrap">
      <button
        type="button"
        className="bell"
        aria-label="Notificações"
        onClick={() => {
          setOpen(prev => !prev);
          if (!open && unread) markRead.mutate();
        }}
      >
        <Bell size={17} />
        {unread > 0 && <i />}
      </button>
      {open && (
        <div className="notification-popover">
          <div className="notification-popover-head">
            <b>{unread ? `${unread} novidades` : "Notificações"}</b>
            <button
              type="button"
              className="popover-close"
              onClick={() => setOpen(false)}
              aria-label="Fechar"
            >
              <X size={13} />
            </button>
          </div>
          {(query.data || []).slice(0, 5).map(item => (
            <p key={item.id}>
              <strong>{label(item.type)}</strong> · {item.message}
            </p>
          ))}
          {!query.data?.length && <p>Você está em dia.</p>}
          {onChange && (
            <button
              type="button"
              className="notification-history-link"
              onClick={() => {
                setOpen(false);
                onChange("notifications");
              }}
            >
              Ver histórico e preferências <ArrowUpRight size={13} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
