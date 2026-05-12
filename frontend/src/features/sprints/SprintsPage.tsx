import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Loader2,
  X,
  Play,
  CheckCircle2,
  Calendar,
  MoreHorizontal,
  Trash2,
  Pencil,
} from "lucide-react";
import api from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";
import type { Sprint, Issue } from "@/types";

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  PLANNED: { label: "Planned", cls: "bg-gray-100 text-gray-600" },
  ACTIVE: { label: "Active", cls: "bg-blue-100 text-blue-700" },
  COMPLETED: { label: "Completed", cls: "bg-green-100 text-green-700" },
};

export default function SprintsPage() {
  const { projectId } = useParams();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canManage = user?.role === "ADMIN" || user?.role === "MANAGER";
  const [showCreate, setShowCreate] = useState(false);
  const [editSprint, setEditSprint] = useState<Sprint | null>(null);

  const { data: sprints = [], isLoading } = useQuery<Sprint[]>({
    queryKey: ["sprints", projectId],
    queryFn: () =>
      api
        .get("/v1/sprints/", { params: { project_id: projectId } })
        .then((r) => r.data),
  });

  const activateMutation = useMutation({
    mutationFn: (id: number) => api.patch(`/v1/sprints/${id}`, { status: "ACTIVE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sprints", projectId] }),
  });

  const completeMutation = useMutation({
    mutationFn: (id: number) =>
      api.patch(`/v1/sprints/${id}`, { status: "COMPLETED" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sprints", projectId] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/v1/sprints/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sprints", projectId] }),
  });

  const activeSprints = sprints.filter((s) => s.status === "ACTIVE");
  const planningSprints = sprints.filter((s) => s.status === "PLANNED");
  const completedSprints = sprints.filter((s) => s.status === "COMPLETED");

  return (
    <div className="p-6 lg:p-8 max-w-4xl animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Sprints</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Plan and manage your team&apos;s sprints
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowCreate(true)}
            className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90 transition-opacity"
          >
            <Plus size={16} />
            New Sprint
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : sprints.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-12 text-center">
          <Calendar size={40} className="mx-auto text-muted-foreground/40 mb-4" strokeWidth={1.4} />
          <h3 className="text-lg font-medium text-foreground mb-1">No sprints yet</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-4">
            Create sprints to organize your work into time-boxed iterations.
          </p>
          {canManage && (
            <button
              onClick={() => setShowCreate(true)}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium inline-flex items-center gap-2 hover:opacity-90"
            >
              <Plus size={16} /> Create Sprint
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {activeSprints.length > 0 && (
            <SprintGroup
              title="Active"
              sprints={activeSprints}
              canManage={canManage}
              onComplete={(id) => completeMutation.mutate(id)}
              onDelete={(id) => deleteMutation.mutate(id)}
              onEdit={setEditSprint}
              projectId={projectId!}
            />
          )}
          {planningSprints.length > 0 && (
            <SprintGroup
              title="Planning"
              sprints={planningSprints}
              canManage={canManage}
              onActivate={(id) => activateMutation.mutate(id)}
              onDelete={(id) => deleteMutation.mutate(id)}
              onEdit={setEditSprint}
              projectId={projectId!}
            />
          )}
          {completedSprints.length > 0 && (
            <SprintGroup
              title="Completed"
              sprints={completedSprints}
              canManage={canManage}
              onDelete={(id) => deleteMutation.mutate(id)}
              onEdit={setEditSprint}
              projectId={projectId!}
            />
          )}
        </div>
      )}

      {(showCreate || editSprint) && (
        <SprintFormModal
          projectId={+projectId!}
          sprint={editSprint}
          onClose={() => {
            setShowCreate(false);
            setEditSprint(null);
          }}
        />
      )}
    </div>
  );
}

function SprintGroup({
  title,
  sprints,
  canManage,
  onActivate,
  onComplete,
  onDelete,
  onEdit,
  projectId,
}: {
  title: string;
  sprints: Sprint[];
  canManage: boolean;
  onActivate?: (id: number) => void;
  onComplete?: (id: number) => void;
  onDelete: (id: number) => void;
  onEdit: (s: Sprint) => void;
  projectId: string;
}) {
  return (
    <div>
      <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
        {title} ({sprints.length})
      </h2>
      <div className="space-y-3">
        {sprints.map((sprint) => (
          <SprintCard
            key={sprint.id}
            sprint={sprint}
            canManage={canManage}
            onActivate={onActivate}
            onComplete={onComplete}
            onDelete={onDelete}
            onEdit={onEdit}
            projectId={projectId}
          />
        ))}
      </div>
    </div>
  );
}

function SprintCard({
  sprint,
  canManage,
  onActivate,
  onComplete,
  onDelete,
  onEdit,
  projectId,
}: {
  sprint: Sprint;
  canManage: boolean;
  onActivate?: (id: number) => void;
  onComplete?: (id: number) => void;
  onDelete: (id: number) => void;
  onEdit: (s: Sprint) => void;
  projectId: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const { data: issues = [] } = useQuery<Issue[]>({
    queryKey: ["sprint-issues", sprint.id],
    queryFn: () =>
      api
        .get("/v1/issues/", { params: { project_id: projectId, sprint_id: sprint.id } })
        .then((r) => r.data),
  });

  const doneCount = issues.filter((i) => i.status === "DONE").length;
  const totalPoints = issues.reduce((s, i) => s + (i.story_points || 0), 0);
  const badge = STATUS_BADGE[sprint.status] ?? STATUS_BADGE.PLANNED!;

  return (
    <div className="border border-border rounded-xl p-4 bg-card hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-sm font-semibold text-card-foreground">{sprint.name}</h3>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${badge.cls}`}>
              {badge.label}
            </span>
          </div>
          {sprint.goal && (
            <p className="text-xs text-muted-foreground line-clamp-1">{sprint.goal}</p>
          )}
        </div>
        {canManage && (
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1 rounded hover:bg-accent text-muted-foreground"
            >
              <MoreHorizontal size={16} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-8 w-40 bg-popover border border-border rounded-lg shadow-lg py-1 z-10">
                <button
                  onClick={() => { setMenuOpen(false); onEdit(sprint); }}
                  className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent flex items-center gap-2"
                >
                  <Pencil size={14} /> Edit
                </button>
                {onActivate && sprint.status === "PLANNED" && (
                  <button
                    onClick={() => { setMenuOpen(false); onActivate(sprint.id); }}
                    className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent flex items-center gap-2"
                  >
                    <Play size={14} /> Start Sprint
                  </button>
                )}
                {onComplete && sprint.status === "ACTIVE" && (
                  <button
                    onClick={() => { setMenuOpen(false); onComplete(sprint.id); }}
                    className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent flex items-center gap-2"
                  >
                    <CheckCircle2 size={14} /> Complete
                  </button>
                )}
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    if (confirm("Delete this sprint?")) onDelete(sprint.id);
                  }}
                  className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent flex items-center gap-2 text-destructive"
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        {sprint.start_date && (
          <span>
            {new Date(sprint.start_date).toLocaleDateString()} →{" "}
            {sprint.end_date ? new Date(sprint.end_date).toLocaleDateString() : "..."}
          </span>
        )}
        <span>{issues.length} issues</span>
        <span>{doneCount} done</span>
        <span>{totalPoints} pts</span>
        {issues.length > 0 && (
          <div className="flex-1 max-w-[120px]">
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all"
                style={{ width: `${(doneCount / issues.length) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SprintFormModal({
  projectId,
  sprint,
  onClose,
}: {
  projectId: number;
  sprint: Sprint | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = !!sprint;
  const [form, setForm] = useState({
    name: sprint?.name || "",
    goal: sprint?.goal || "",
    start_date: sprint?.start_date?.split("T")[0] || "",
    end_date: sprint?.end_date?.split("T")[0] || "",
    project_id: projectId,
  });
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: (data: typeof form) =>
      isEdit
        ? api.patch(`/v1/sprints/${sprint!.id}`, data)
        : api.post("/v1/sprints/", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sprints"] });
      onClose();
    },
    onError: (err: any) =>
      setError(err.response?.data?.detail || "Failed to save sprint"),
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border rounded-xl w-full max-w-md shadow-xl animate-fade-in">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="text-lg font-semibold">{isEdit ? "Edit" : "New"} Sprint</h2>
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
            <label className="block text-sm font-medium">Name</label>
            <input
              required
              autoFocus
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Sprint 1"
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium">Goal</label>
            <input
              value={form.goal}
              onChange={(e) => setForm((f) => ({ ...f, goal: e.target.value }))}
              placeholder="What should this sprint accomplish?"
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium">Start Date</label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium">End Date</label>
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="h-9 px-4 rounded-lg border border-border text-sm font-medium hover:bg-accent">
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || !form.name}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
            >
              {mutation.isPending && <Loader2 size={14} className="animate-spin" />}
              {isEdit ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
