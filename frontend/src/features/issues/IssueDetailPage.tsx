import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, Loader2, Trash2, Calendar, Link2, MessageSquare,
  History, Tag, GitBranch, AlertTriangle, Globe, Pencil, Check, X,
} from "lucide-react";
import api from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";
import {
  STATUS_CONFIG, PRIORITY_CONFIG, TYPE_CONFIG, SEVERITY_OPTIONS,
  ENVIRONMENT_OPTIONS, LINK_TYPE_LABELS, formatTimeAgo, formatDate,
} from "@/lib/constants";
import type { Issue, IssueLink, Comment, User, Sprint } from "@/types";

interface Activity {
  id: number; action: string; entity_type: string; entity_id: number;
  field_name: string | null; old_value: string | null; new_value: string | null;
  detail: string | null; user: User | null; created_at: string;
}

export default function IssueDetailPage() {
  const { projectId, issueId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [activeTab, setActiveTab] = useState<"comments" | "activity" | "links">("comments");

  const { data: issue, isLoading } = useQuery<Issue>({
    queryKey: ["issue", issueId],
    queryFn: () => api.get(`/v1/issues/${issueId}`).then((r) => r.data),
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: () => api.get("/v1/users/").then((r) => r.data),
  });

  const { data: sprints = [] } = useQuery<Sprint[]>({
    queryKey: ["sprints", projectId],
    queryFn: () => api.get("/v1/sprints/", { params: { project_id: projectId } }).then((r) => r.data),
  });

  const { data: allIssues = [] } = useQuery<Issue[]>({
    queryKey: ["issues", projectId],
    queryFn: () => api.get("/v1/issues/", { params: { project_id: projectId } }).then((r) => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, any>) => api.patch(`/v1/issues/${issueId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["issue", issueId] });
      queryClient.invalidateQueries({ queryKey: ["issues"] });
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/v1/issues/${issueId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["issues"] });
      navigate(`/projects/${projectId}/board`);
    },
  });

  if (isLoading || !issue) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-muted-foreground" size={24} />
      </div>
    );
  }

  const status = STATUS_CONFIG[issue.status];
  const priority = PRIORITY_CONFIG[issue.priority];
  const type = TYPE_CONFIG[issue.issue_type];

  return (
    <div className="animate-fade-in h-full overflow-y-auto scrollbar-thin">
      {/* Top bar */}
      <div className="sticky top-0 bg-background/80 backdrop-blur-sm z-10 border-b border-border px-6 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground">
          <ArrowLeft size={18} />
        </button>
        <span className="text-sm font-mono text-muted-foreground">{issue.key}</span>
        <span>{type?.icon}</span>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${status?.bg}`}>{status?.label}</span>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => { if (confirm("Delete this issue?")) deleteMutation.mutate(); }}
            className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
            title="Delete issue"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row">
        {/* Main content */}
        <div className="flex-1 p-6 lg:p-8 min-w-0">
          {/* Title */}
          <EditableTitle issue={issue} onSave={(title) => updateMutation.mutate({ title })} />

          {/* Description */}
          <EditableTextarea
            label="Description"
            value={issue.description}
            onSave={(description) => updateMutation.mutate({ description })}
            placeholder="Add a description..."
          />

          {/* Bug-specific fields */}
          {issue.issue_type === "BUG" && (
            <EditableTextarea
              label="Steps to Reproduce"
              value={issue.steps_to_reproduce}
              onSave={(steps_to_reproduce) => updateMutation.mutate({ steps_to_reproduce })}
              placeholder="1. Go to...\n2. Click on...\n3. Observe..."
            />
          )}

          {/* Tabs */}
          <div className="mt-8 border-b border-border">
            <div className="flex gap-1">
              {(["comments", "activity", "links"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors capitalize ${
                    activeTab === tab
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab === "comments" && <MessageSquare size={14} className="inline mr-1.5 -mt-0.5" />}
                  {tab === "activity" && <History size={14} className="inline mr-1.5 -mt-0.5" />}
                  {tab === "links" && <Link2 size={14} className="inline mr-1.5 -mt-0.5" />}
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            {activeTab === "comments" && <CommentsTab issueId={issue.id} />}
            {activeTab === "activity" && <ActivityTab issueId={issue.id} />}
            {activeTab === "links" && (
              <LinksTab
                issueId={issue.id}
                issueKey={issue.key}
                projectIssues={allIssues.filter((i) => i.id !== issue.id)}
              />
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-border p-6 space-y-5 shrink-0">
          <SidebarField label="Status">
            <select
              value={issue.status}
              onChange={(e) => updateMutation.mutate({ status: e.target.value })}
              className="w-full h-8 rounded-lg border border-input bg-background px-2 text-sm"
            >
              {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </SidebarField>

          <SidebarField label="Priority">
            <select
              value={issue.priority}
              onChange={(e) => updateMutation.mutate({ priority: e.target.value })}
              className="w-full h-8 rounded-lg border border-input bg-background px-2 text-sm"
            >
              {Object.entries(PRIORITY_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </SidebarField>

          <SidebarField label="Assignee">
            <select
              value={issue.assignee_id ?? ""}
              onChange={(e) => updateMutation.mutate({ assignee_id: e.target.value ? +e.target.value : null })}
              className="w-full h-8 rounded-lg border border-input bg-background px-2 text-sm"
            >
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}
            </select>
          </SidebarField>

          <SidebarField label="Sprint">
            <select
              value={issue.sprint_id ?? ""}
              onChange={(e) => updateMutation.mutate({ sprint_id: e.target.value ? +e.target.value : null })}
              className="w-full h-8 rounded-lg border border-input bg-background px-2 text-sm"
            >
              <option value="">No sprint</option>
              {sprints.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </SidebarField>

          <SidebarField label="Type">
            <div className="text-sm flex items-center gap-1.5">
              <span>{type?.icon}</span> {type?.label}
            </div>
          </SidebarField>

          <SidebarField label="Story Points">
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              defaultValue={issue.story_points ?? ""}
              onBlur={(e) => {
                const val = e.target.value ? parseFloat(e.target.value) : null;
                if (val !== issue.story_points) updateMutation.mutate({ story_points: val });
              }}
              className="w-full h-8 rounded-lg border border-input bg-background px-2 text-sm"
              placeholder="—"
            />
          </SidebarField>

          {issue.issue_type === "BUG" && (
            <>
              <SidebarField label="Severity">
                <select
                  value={issue.severity ?? ""}
                  onChange={(e) => updateMutation.mutate({ severity: e.target.value || null })}
                  className="w-full h-8 rounded-lg border border-input bg-background px-2 text-sm"
                >
                  <option value="">None</option>
                  {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                </select>
              </SidebarField>
              <SidebarField label="Environment">
                <select
                  value={issue.environment ?? ""}
                  onChange={(e) => updateMutation.mutate({ environment: e.target.value || null })}
                  className="w-full h-8 rounded-lg border border-input bg-background px-2 text-sm"
                >
                  <option value="">None</option>
                  {ENVIRONMENT_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </SidebarField>
            </>
          )}

          <SidebarField label="Labels">
            <input
              type="text"
              defaultValue={issue.labels ?? ""}
              onBlur={(e) => {
                if (e.target.value !== (issue.labels ?? "")) updateMutation.mutate({ labels: e.target.value || null });
              }}
              className="w-full h-8 rounded-lg border border-input bg-background px-2 text-sm"
              placeholder="comma-separated"
            />
          </SidebarField>

          <SidebarField label="Due Date">
            <input
              type="date"
              defaultValue={issue.due_date?.split("T")[0] ?? ""}
              onChange={(e) => updateMutation.mutate({ due_date: e.target.value || null })}
              className="w-full h-8 rounded-lg border border-input bg-background px-2 text-sm"
            />
          </SidebarField>

          <SidebarField label="Parent Issue">
            <select
              value={issue.parent_id ?? ""}
              onChange={(e) => updateMutation.mutate({ parent_id: e.target.value ? +e.target.value : null })}
              className="w-full h-8 rounded-lg border border-input bg-background px-2 text-sm"
            >
              <option value="">None</option>
              {allIssues
                .filter((i) => i.id !== issue.id && (i.issue_type === "EPIC" || i.issue_type === "FEATURE"))
                .map((i) => <option key={i.id} value={i.id}>{i.key} — {i.title}</option>)}
            </select>
          </SidebarField>

          <div className="border-t border-border pt-4 space-y-2 text-xs text-muted-foreground">
            <p>Reporter: <span className="text-foreground">{issue.reporter?.full_name ?? "—"}</span></p>
            <p>Created: <span className="text-foreground">{formatDate(issue.created_at)}</span></p>
            <p>Updated: <span className="text-foreground">{formatTimeAgo(issue.updated_at)}</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Sub Components ──────────────────────────────────────────────────────────

function SidebarField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

function EditableTitle({ issue, onSave }: { issue: Issue; onSave: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(issue.title);

  if (!editing) {
    return (
      <h1
        onClick={() => setEditing(true)}
        className="text-xl font-semibold text-foreground cursor-text hover:bg-accent/50 rounded-lg px-2 py-1 -mx-2 transition-colors group"
      >
        {issue.title}
        <Pencil size={14} className="inline ml-2 opacity-0 group-hover:opacity-40" />
      </h1>
    );
  }

  return (
    <div className="flex items-center gap-2 mb-2">
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") { onSave(value); setEditing(false); }
          if (e.key === "Escape") { setValue(issue.title); setEditing(false); }
        }}
        className="flex-1 text-xl font-semibold bg-background border border-input rounded-lg px-2 py-1 outline-none focus:border-primary"
      />
      <button onClick={() => { onSave(value); setEditing(false); }} className="p-1 text-green-500"><Check size={18} /></button>
      <button onClick={() => { setValue(issue.title); setEditing(false); }} className="p-1 text-muted-foreground"><X size={18} /></button>
    </div>
  );
}

function EditableTextarea({ label, value, onSave, placeholder }: {
  label: string; value: string | null; onSave: (v: string | null) => void; placeholder: string;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value ?? "");

  if (!editing) {
    return (
      <div className="mt-5">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{label}</h3>
        <div
          onClick={() => { setText(value ?? ""); setEditing(true); }}
          className="text-sm text-foreground whitespace-pre-wrap cursor-text hover:bg-accent/50 rounded-lg p-3 -m-3 transition-colors min-h-[40px]"
        >
          {value || <span className="text-muted-foreground italic">{placeholder}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{label}</h3>
      <textarea
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none resize-y focus:border-primary focus:ring-2 focus:ring-primary/20"
        placeholder={placeholder}
      />
      <div className="flex gap-2 mt-2">
        <button
          onClick={() => { onSave(text || null); setEditing(false); }}
          className="h-7 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium"
        >
          Save
        </button>
        <button
          onClick={() => setEditing(false)}
          className="h-7 px-3 rounded-md border border-border text-xs"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function CommentsTab({ issueId }: { issueId: number }) {
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState("");

  const { data: comments = [] } = useQuery<Comment[]>({
    queryKey: ["comments", issueId],
    queryFn: () => api.get("/v1/comments/", { params: { issue_id: issueId } }).then((r) => r.data),
  });

  const addMutation = useMutation({
    mutationFn: (body: string) => api.post("/v1/comments/", { body, issue_id: issueId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", issueId] });
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      setNewComment("");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/v1/comments/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["comments", issueId] }),
  });

  return (
    <div>
      <form
        onSubmit={(e) => { e.preventDefault(); if (newComment.trim()) addMutation.mutate(newComment.trim()); }}
        className="flex gap-2 mb-5"
      >
        <input
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a comment..."
          className="flex-1 h-9 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
        <button
          type="submit"
          disabled={!newComment.trim() || addMutation.isPending}
          className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50"
        >
          Comment
        </button>
      </form>
      {comments.length === 0 ? (
        <p className="text-sm text-muted-foreground italic py-4">No comments yet</p>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <div key={c.id} className="group rounded-lg bg-muted/40 p-3">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                  {c.author?.full_name?.charAt(0) || "?"}
                </div>
                <span className="text-xs font-medium">{c.author?.full_name}</span>
                <span className="text-xs text-muted-foreground">{formatTimeAgo(c.created_at)}</span>
                <button
                  onClick={() => { if (confirm("Delete comment?")) deleteMutation.mutate(c.id); }}
                  className="ml-auto p-0.5 rounded hover:bg-accent text-muted-foreground opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <p className="text-sm text-foreground whitespace-pre-wrap pl-8">{c.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ActivityTab({ issueId }: { issueId: number }) {
  const { data: activities = [], isLoading } = useQuery<Activity[]>({
    queryKey: ["activities", issueId],
    queryFn: () => api.get("/v1/activities/", { params: { issue_id: issueId } }).then((r) => r.data),
  });

  if (isLoading) return <Loader2 className="animate-spin text-muted-foreground mx-auto" size={20} />;

  if (activities.length === 0) return <p className="text-sm text-muted-foreground italic py-4">No activity yet</p>;

  return (
    <div className="space-y-0">
      {activities.map((a, i) => (
        <div key={a.id} className="flex gap-3 py-2.5 relative">
          {i < activities.length - 1 && (
            <div className="absolute left-[11px] top-10 bottom-0 w-px bg-border" />
          )}
          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground shrink-0 z-[1]">
            {a.user?.full_name?.charAt(0) || "?"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm">
              <span className="font-medium text-foreground">{a.user?.full_name}</span>{" "}
              <span className="text-muted-foreground">
                {a.detail || formatActivity(a)}
              </span>
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">{formatTimeAgo(a.created_at)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function formatActivity(a: Activity): string {
  if (a.action === "STATUS_CHANGED") {
    const from = STATUS_CONFIG[a.old_value ?? ""]?.label ?? a.old_value;
    const to = STATUS_CONFIG[a.new_value ?? ""]?.label ?? a.new_value;
    return `changed status from ${from} to ${to}`;
  }
  if (a.action === "ASSIGNED") return `assigned to ${a.new_value || "unassigned"}`;
  if (a.action === "UPDATED") return `updated ${a.field_name}`;
  if (a.action === "CREATED") return "created this issue";
  if (a.action === "COMMENTED") return "added a comment";
  return a.action.toLowerCase();
}

function LinksTab({ issueId, issueKey, projectIssues }: {
  issueId: number; issueKey: string; projectIssues: Issue[];
}) {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [linkType, setLinkType] = useState("RELATES_TO");
  const [targetId, setTargetId] = useState<number | null>(null);

  // Fetch links where this issue is source or target
  const { data: allIssueLinks = [] } = useQuery<IssueLink[]>({
    queryKey: ["issue-links", issueId],
    queryFn: async () => {
      // We don't have a dedicated links list endpoint, so we get issue details
      // For now just return empty — links endpoint returns on creation
      return [];
    },
    enabled: false, // Disable for now — links can still be created
  });

  const createLinkMutation = useMutation({
    mutationFn: (data: { source_id: number; target_id: number; link_type: string }) =>
      api.post("/v1/issues/links", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["issue-links"] });
      setShowAdd(false);
      setTargetId(null);
    },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-muted-foreground">Issue relationships</p>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="h-7 px-3 rounded-md border border-border text-xs font-medium hover:bg-accent"
        >
          {showAdd ? "Cancel" : "+ Add Link"}
        </button>
      </div>

      {showAdd && (
        <div className="bg-muted/40 rounded-lg p-3 mb-4 space-y-3 animate-fade-in">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={linkType}
              onChange={(e) => setLinkType(e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
            >
              {Object.entries(LINK_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{issueKey} {v}...</option>
              ))}
            </select>
            <select
              value={targetId ?? ""}
              onChange={(e) => setTargetId(+e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
            >
              <option value="">Select issue...</option>
              {projectIssues.map((i) => (
                <option key={i.id} value={i.id}>{i.key} — {i.title}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => {
              if (targetId) createLinkMutation.mutate({ source_id: issueId, target_id: targetId, link_type: linkType });
            }}
            disabled={!targetId || createLinkMutation.isPending}
            className="h-7 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium disabled:opacity-50"
          >
            Create Link
          </button>
        </div>
      )}

      <p className="text-xs text-muted-foreground italic py-2">
        Links are saved and can be viewed in future updates.
      </p>
    </div>
  );
}
