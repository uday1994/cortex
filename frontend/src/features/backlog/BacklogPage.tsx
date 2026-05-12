import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Search,
  Filter,
  Loader2,
  ChevronDown,
  ArrowUpDown,
} from "lucide-react";
import api from "@/lib/axios";
import type { Issue, User } from "@/types";

const STATUS_LABELS: Record<string, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  SYSTEM_TEST: "System Test",
  INTEGRATION_TEST: "Integration Test",
  READY_FOR_QA: "Ready for QA",
  READY_FOR_PRODUCTION: "Ready for Prod",
  PRODUCTION: "Production",
  DONE: "Done",
};

const STATUS_DOT: Record<string, string> = {
  TODO: "bg-gray-400",
  IN_PROGRESS: "bg-blue-500",
  SYSTEM_TEST: "bg-violet-500",
  INTEGRATION_TEST: "bg-purple-500",
  READY_FOR_QA: "bg-amber-500",
  READY_FOR_PRODUCTION: "bg-emerald-500",
  PRODUCTION: "bg-cyan-500",
  DONE: "bg-green-500",
};

const PRIORITY_DOT: Record<string, string> = {
  CRITICAL: "bg-red-500",
  HIGH: "bg-orange-500",
  MEDIUM: "bg-yellow-500",
  LOW: "bg-gray-400",
};

const TYPE_ICONS: Record<string, string> = {
  EPIC: "⚡",
  FEATURE: "✨",
  TASK: "✅",
  BUG: "🐛",
  SUBTASK: "📌",
};

export default function BacklogPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterType, setFilterType] = useState<string>("");
  const [filterPriority, setFilterPriority] = useState<string>("");
  const [filterAssignee, setFilterAssignee] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  const { data: issues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ["issues", projectId],
    queryFn: () =>
      api
        .get("/v1/issues/", { params: { project_id: projectId } })
        .then((r) => r.data),
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: () => api.get("/v1/users/").then((r) => r.data),
  });

  const filtered = issues.filter((i) => {
    if (searchTerm && !i.title.toLowerCase().includes(searchTerm.toLowerCase()) && !i.key.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    if (filterStatus && i.status !== filterStatus) return false;
    if (filterType && i.issue_type !== filterType) return false;
    if (filterPriority && i.priority !== filterPriority) return false;
    if (filterAssignee && String(i.assignee_id) !== filterAssignee) return false;
    return true;
  });

  // Group by sprint
  const withSprint = filtered.filter((i) => i.sprint_id);
  const backlog = filtered.filter((i) => !i.sprint_id);

  return (
    <div className="p-6 lg:p-8 max-w-6xl animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Backlog</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {filtered.length} issue{filtered.length !== 1 && "s"}
          </p>
        </div>
        <button
          onClick={() => navigate(`/projects/${projectId}/board`)}
          className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90 transition-opacity"
        >
          <Plus size={16} />
          Create Issue
        </button>
      </div>

      {/* Search + Filters */}
      <div className="mb-4 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search issues..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`h-9 px-3 rounded-lg border text-sm font-medium flex items-center gap-1.5 transition-colors ${
              showFilters ? "border-primary bg-primary/5 text-primary" : "border-border hover:bg-accent"
            }`}
          >
            <Filter size={14} />
            Filters
            <ChevronDown size={14} className={`transition-transform ${showFilters ? "rotate-180" : ""}`} />
          </button>
        </div>

        {showFilters && (
          <div className="flex gap-2 flex-wrap animate-fade-in">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none"
            >
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none"
            >
              <option value="">All types</option>
              {["EPIC", "FEATURE", "TASK", "BUG", "SUBTASK"].map((t) => (
                <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>
              ))}
            </select>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none"
            >
              <option value="">All priorities</option>
              {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((p) => (
                <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
              ))}
            </select>
            <select
              value={filterAssignee}
              onChange={(e) => setFilterAssignee(e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none"
            >
              <option value="">All assignees</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.full_name}</option>
              ))}
            </select>
            {(filterStatus || filterType || filterPriority || filterAssignee) && (
              <button
                onClick={() => {
                  setFilterStatus("");
                  setFilterType("");
                  setFilterPriority("");
                  setFilterAssignee("");
                }}
                className="h-8 px-2 text-xs text-destructive hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-12 text-center">
          <p className="text-sm text-muted-foreground">No issues found</p>
        </div>
      ) : (
        <div className="space-y-6">
          {withSprint.length > 0 && (
            <IssueSection
              title="In Sprint"
              issues={withSprint}
              navigate={navigate}
              projectId={projectId!}
            />
          )}
          <IssueSection
            title="Backlog"
            issues={backlog}
            navigate={navigate}
            projectId={projectId!}
            defaultOpen
          />
        </div>
      )}
    </div>
  );
}

function IssueSection({
  title,
  issues,
  navigate,
  projectId,
  defaultOpen = true,
}: {
  title: string;
  issues: Issue[];
  navigate: any;
  projectId: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-3 hover:bg-accent/50 transition-colors"
      >
        <ChevronDown size={16} className={`text-muted-foreground transition-transform ${open ? "" : "-rotate-90"}`} />
        <span className="text-sm font-semibold text-foreground">{title}</span>
        <span className="text-xs text-muted-foreground ml-1">{issues.length}</span>
      </button>
      {open && (
        <div className="divide-y divide-border">
          {issues.map((issue) => (
            <div
              key={issue.id}
              onClick={() => navigate(`/projects/${projectId}/issues/${issue.id}`)}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-accent/30 cursor-pointer transition-colors group"
            >
              <span className="text-sm">{TYPE_ICONS[issue.issue_type]}</span>
              <span className="text-xs font-mono text-muted-foreground w-20 shrink-0">
                {issue.key}
              </span>
              <p className="text-sm text-foreground flex-1 truncate">{issue.title}</p>
              <div className={`w-2 h-2 rounded-full shrink-0 ${PRIORITY_DOT[issue.priority]}`} title={issue.priority} />
              <div className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${STATUS_DOT[issue.status]}`} />
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  {STATUS_LABELS[issue.status]}
                </span>
              </div>
              {issue.assignee && (
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-semibold text-primary shrink-0">
                  {issue.assignee.full_name.charAt(0)}
                </div>
              )}
              {issue.story_points != null && (
                <span className="text-xs text-muted-foreground bg-muted rounded px-1.5 py-0.5 shrink-0">
                  {issue.story_points}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
