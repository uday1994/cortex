import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, CheckCheck, Loader2, Trash2, Inbox } from "lucide-react";
import api from "@/lib/axios";

interface Notification {
  id: number;
  message: string;
  notification_type: string;
  is_read: boolean;
  issue_id: number | null;
  project_id: number | null;
  created_at: string;
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: notifications = [], isLoading } = useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: () => api.get("/v1/notifications/").then((r) => r.data),
  });

  const markReadMutation = useMutation({
    mutationFn: (ids: number[]) =>
      api.patch("/v1/notifications/read", { notification_ids: ids }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notification-count"] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => api.patch("/v1/notifications/read-all"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notification-count"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/v1/notifications/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notification-count"] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const TYPE_ICONS: Record<string, string> = {
    ISSUE_ASSIGNED: "📋",
    ISSUE_UPDATED: "✏️",
    ISSUE_COMMENTED: "💬",
    SPRINT_STARTED: "🏃",
    SPRINT_COMPLETED: "🏁",
    MENTIONED: "📢",
  };

  return (
    <div className="p-6 lg:p-8 max-w-3xl animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Bell size={20} />
            Notifications
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}`
              : "All caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={() => markAllReadMutation.mutate()}
            disabled={markAllReadMutation.isPending}
            className="h-8 px-3 rounded-lg border border-border text-sm font-medium flex items-center gap-1.5 hover:bg-accent transition-colors"
          >
            <CheckCheck size={14} />
            Mark all read
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : notifications.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-12 text-center">
          <Inbox
            size={40}
            className="mx-auto text-muted-foreground/40 mb-4"
            strokeWidth={1.4}
          />
          <h3 className="text-lg font-medium text-foreground mb-1">
            No notifications
          </h3>
          <p className="text-sm text-muted-foreground">
            You&apos;ll see updates here when something happens
          </p>
        </div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden divide-y divide-border">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start gap-3 px-4 py-3 transition-colors group ${
                n.is_read ? "opacity-60" : "bg-primary/[0.02]"
              } ${n.issue_id ? "cursor-pointer" : ""}`}
              onClick={() => {
                if (n.issue_id && n.project_id) {
                  navigate(`/projects/${n.project_id}/issues/${n.issue_id}`);
                }
              }}
            >
              {!n.is_read && (
                <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
              )}
              {n.is_read && <div className="w-2 shrink-0" />}
              <span className="text-sm mt-0.5">
                {TYPE_ICONS[n.notification_type] || "🔔"}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground">{n.message}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatTimeAgo(n.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                {!n.is_read && (
                  <button
                    onClick={() => markReadMutation.mutate([n.id])}
                    className="p-1 rounded hover:bg-accent text-muted-foreground"
                    title="Mark as read"
                  >
                    <Check size={14} />
                  </button>
                )}
                <button
                  onClick={() => deleteMutation.mutate(n.id)}
                  className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-destructive"
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}
