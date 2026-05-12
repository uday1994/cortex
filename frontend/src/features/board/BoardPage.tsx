import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, GripVertical, X } from "lucide-react";
import api from "@/lib/axios";
import type { Issue, User, Sprint } from "@/types";

const COLUMNS: { key: string; label: string; color: string }[] = [
  { key: "TODO", label: "To Do", color: "bg-gray-400" },
  { key: "IN_PROGRESS", label: "In Progress", color: "bg-blue-500" },
  { key: "SYSTEM_TEST", label: "System Test", color: "bg-violet-500" },
  { key: "INTEGRATION_TEST", label: "Integration Test", color: "bg-purple-500" },
  { key: "READY_FOR_QA", label: "Ready for QA", color: "bg-amber-500" },
  { key: "READY_FOR_PRODUCTION", label: "Ready for Prod", color: "bg-emerald-500" },
  { key: "PRODUCTION", label: "Production", color: "bg-cyan-500" },
  { key: "DONE", label: "Done", color: "bg-green-500" },
];

const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: "text-red-500",
  HIGH: "text-orange-500",
  MEDIUM: "text-yellow-500",
  LOW: "text-gray-400",
};

const TYPE_ICONS: Record<string, string> = {
  EPIC: "⚡",
  FEATURE: "✨",
  TASK: "✅",
  BUG: "🐛",
  SUBTASK: "📌",
};

export default function BoardPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const { data: issues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ["issues", projectId],
    queryFn: () =>
      api.get("/v1/issues/", { params: { project_id: projectId } }).then((r) => r.data),
  });

  const moveMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.patch(`/v1/issues/${id}/move`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["issues", projectId] }),
  });

  const grouped = COLUMNS.map((col) => ({
    ...col,
    items: issues.filter((i) => i.status === col.key),
  }));

  return (
    <div className="p-6 lg:p-8 animate-fade-in h-full flex flex-col">
      <div className="flex items-center justify-between mb-5 shrink-0">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Board</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Drag issues across columns or click to change status
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90 transition-opacity"
        >
          <Plus size={16} />
          Create Issue
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto">
          <div className="flex gap-3 min-w-max pb-4" style={{ minHeight: "calc(100vh - 200px)" }}>
            {grouped.map((col) => (
              <div
                key={col.key}
                className="w-[280px] flex flex-col bg-muted/30 rounded-xl shrink-0"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const issueId = e.dataTransfer.getData("issueId");
                  if (issueId) moveMutation.mutate({ id: +issueId, status: col.key });
                }}
              >
                <div className="flex items-center gap-2 px-3 py-2.5 shrink-0">
                  <div className={`w-2 h-2 rounded-full ${col.color}`} />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {col.label}
                  </span>
                  <span className="text-xs text-muted-foreground/60 ml-auto">
                    {col.items.length}
                  </span>
                </div>
                <div className="flex-1 px-2 pb-2 space-y-2 overflow-y-auto scrollbar-thin">
                  {col.items.map((issue) => (
                    <div
                      key={issue.id}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("issueId", String(issue.id))
                      }
                      onClick={() => navigate(`/projects/${projectId}/issues/${issue.id}`)}
                      className="bg-card border border-border rounded-lg p-3 cursor-pointer hover:shadow-sm transition-shadow group"
                    >
                      <div className="flex items-start gap-2">
                        <GripVertical
                          size={14}
                          className="text-muted-foreground/30 mt-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-card-foreground font-medium leading-snug line-clamp-2">
                            {issue.title}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs text-muted-foreground font-mono">
                              {issue.key}
                            </span>
                            <span>{TYPE_ICONS[issue.issue_type] || "📋"}</span>
                            <span className={`text-xs font-medium ${PRIORITY_COLORS[issue.priority]}`}>
                              {issue.priority}
                            </span>
                          </div>
                          {issue.assignee && (
                            <div className="mt-2 flex items-center gap-1.5">
                              <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-semibold text-primary">
                                {issue.assignee.full_name.charAt(0)}
                              </div>
                              <span className="text-xs text-muted-foreground truncate">
                                {issue.assignee.full_name}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showCreate && (
        <CreateIssueModal
          projectId={+projectId!}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}

function CreateIssueModal({
  projectId,
  onClose,
}: {
  projectId: number;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    title: "",
    description: "",
    issue_type: "TASK" as string,
    priority: "MEDIUM" as string,
    project_id: projectId,
    assignee_id: undefined as number | undefined,
  });
  const [error, setError] = useState("");

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: () => api.get("/v1/users/").then((r) => r.data),
  });

  const mutation = useMutation({
    mutationFn: (data: typeof form) => api.post("/v1/issues/", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["issues"] });
      onClose();
    },
    onError: (err: any) =>
      setError(err.response?.data?.detail || "Failed to create issue"),
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border rounded-xl w-full max-w-lg shadow-xl animate-fade-in">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="text-lg font-semibold">Create Issue</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X size={18} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(form);
          }}
          className="p-5 space-y-4"
        >
          {error && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium">Title</label>
            <input
              required
              autoFocus
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Issue title"
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium">Type</label>
              <select
                value={form.issue_type}
                onChange={(e) => setForm((f) => ({ ...f, issue_type: e.target.value }))}
                className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary"
              >
                {["EPIC", "FEATURE", "TASK", "BUG", "SUBTASK"].map((t) => (
                  <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary"
              >
                {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((p) => (
                  <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium">Assignee</label>
              <select
                value={form.assignee_id ?? ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    assignee_id: e.target.value ? +e.target.value : undefined,
                  }))
                }
                className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.full_name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={3}
              placeholder="Optional description..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none resize-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="h-9 px-4 rounded-lg border border-border text-sm font-medium hover:bg-accent">
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || !form.title}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
            >
              {mutation.isPending && <Loader2 size={14} className="animate-spin" />}
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
