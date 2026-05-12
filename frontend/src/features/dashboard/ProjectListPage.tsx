import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  FolderKanban,
  MoreHorizontal,
  Pencil,
  Trash2,
  Loader2,
  X,
} from "lucide-react";
import api from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";
import type { Project } from "@/types";

export default function ProjectListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canCreate = user?.role === "ADMIN" || user?.role === "MANAGER";
  const [showCreate, setShowCreate] = useState(false);
  const [menuOpen, setMenuOpen] = useState<number | null>(null);

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: () => api.get("/v1/projects/").then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/v1/projects/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });

  return (
    <div className="p-6 lg:p-8 max-w-6xl animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your team&apos;s projects
          </p>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowCreate(true)}
            className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90 transition-opacity"
          >
            <Plus size={16} />
            New Project
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : projects.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-12 text-center">
          <FolderKanban
            size={40}
            className="mx-auto text-muted-foreground/40 mb-4"
            strokeWidth={1.4}
          />
          <h3 className="text-lg font-medium text-foreground mb-1">
            No projects yet
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-4">
            Create your first project to start tracking issues and planning
            sprints.
          </p>
          {canCreate && (
            <button
              onClick={() => setShowCreate(true)}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <Plus size={16} />
              Create Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <div
              key={p.id}
              className="border border-border rounded-xl p-5 bg-card hover:shadow-sm transition-shadow cursor-pointer relative group"
              onClick={() => navigate(`/projects/${p.id}/board`)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                    {p.key.slice(0, 2)}
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-card-foreground">
                      {p.name}
                    </h3>
                    <span className="text-xs text-muted-foreground">{p.key}</span>
                  </div>
                </div>
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(menuOpen === p.id ? null : p.id);
                    }}
                    className="p-1 rounded hover:bg-accent text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <MoreHorizontal size={16} />
                  </button>
                  {menuOpen === p.id && (
                    <div
                      className="absolute right-0 top-8 w-36 bg-popover border border-border rounded-lg shadow-lg py-1 z-10"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => {
                          setMenuOpen(null);
                          navigate(`/projects/${p.id}/board`);
                        }}
                        className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent flex items-center gap-2"
                      >
                        <Pencil size={14} /> Open
                      </button>
                      {user?.role === "ADMIN" && (
                        <button
                          onClick={() => {
                            setMenuOpen(null);
                            if (confirm("Delete this project?"))
                              deleteMutation.mutate(p.id);
                          }}
                          className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent flex items-center gap-2 text-destructive"
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
              {p.description && (
                <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                  {p.description}
                </p>
              )}
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">
                  {p.project_type}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <CreateProjectModal onClose={() => setShowCreate(false)} />
      )}
    </div>
  );
}

function CreateProjectModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    key: "",
    description: "",
    project_type: "SCRUM" as "SCRUM" | "KANBAN",
  });
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: (data: typeof form) => api.post("/v1/projects/", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (err: any) => {
      setError(err.response?.data?.detail || "Failed to create project");
    },
  });

  const handleNameChange = (name: string) => {
    const autoKey = name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    setForm((f) => ({
      ...f,
      name,
      key: f.key === "" || f.key === form.name.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)
        ? autoKey
        : f.key,
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border rounded-xl w-full max-w-md shadow-xl animate-fade-in">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">
            New Project
          </h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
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
            <label className="block text-sm font-medium text-foreground">
              Name
            </label>
            <input
              type="text"
              required
              autoFocus
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="My Project"
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">
                Key
              </label>
              <input
                type="text"
                required
                value={form.key}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    key: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                  }))
                }
                maxLength={10}
                placeholder="PRJ"
                className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm font-mono outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">
                Type
              </label>
              <select
                value={form.project_type}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    project_type: e.target.value as "SCRUM" | "KANBAN",
                  }))
                }
                className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="SCRUM">Scrum</option>
                <option value="KANBAN">Kanban</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-foreground">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              rows={3}
              placeholder="Optional description..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none resize-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-border text-sm font-medium hover:bg-accent transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || !form.name || !form.key}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {mutation.isPending && (
                <Loader2 size={14} className="animate-spin" />
              )}
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
