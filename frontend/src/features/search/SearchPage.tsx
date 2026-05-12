import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search as SearchIcon, Loader2, SlidersHorizontal } from "lucide-react";
import api from "@/lib/axios";
import type { Issue, Project } from "@/types";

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

export default function SearchPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [filterProject, setFilterProject] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: () => api.get("/v1/projects/").then((r) => r.data),
  });

  // Fetch all issues (across projects) and filter client-side
  const { data: allIssues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ["all-issues"],
    queryFn: () => api.get("/v1/issues/").then((r) => r.data),
  });

  const results = allIssues.filter((i) => {
    if (!query && !filterProject && !filterType && !filterStatus) return false;
    if (
      query &&
      !i.title.toLowerCase().includes(query.toLowerCase()) &&
      !i.key.toLowerCase().includes(query.toLowerCase()) &&
      !(i.description || "").toLowerCase().includes(query.toLowerCase())
    )
      return false;
    if (filterProject && String(i.project_id) !== filterProject) return false;
    if (filterType && i.issue_type !== filterType) return false;
    if (filterStatus && i.status !== filterStatus) return false;
    return true;
  });

  const showResults = query || filterProject || filterType || filterStatus;

  return (
    <div className="p-6 lg:p-8 max-w-4xl animate-fade-in">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground">Search</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Find issues across all projects
        </p>
      </div>

      {/* Search bar */}
      <div className="relative mb-4">
        <SearchIcon
          size={18}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title, key, or description..."
          autoFocus
          className="w-full h-11 pl-10 pr-4 rounded-xl border border-input bg-background text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <select
          value={filterProject}
          onChange={(e) => setFilterProject(e.target.value)}
          className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none"
        >
          <option value="">All projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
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
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none"
        >
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        {(filterProject || filterType || filterStatus) && (
          <button
            onClick={() => {
              setFilterProject("");
              setFilterType("");
              setFilterStatus("");
            }}
            className="h-8 px-2 text-xs text-destructive hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {/* Results */}
      {!showResults ? (
        <div className="text-center py-20">
          <SearchIcon
            size={48}
            className="mx-auto text-muted-foreground/20 mb-4"
            strokeWidth={1.2}
          />
          <p className="text-sm text-muted-foreground">
            Start typing to search across all issues
          </p>
        </div>
      ) : isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-sm text-muted-foreground">No results found</p>
        </div>
      ) : (
        <div>
          <p className="text-xs text-muted-foreground mb-3">
            {results.length} result{results.length !== 1 && "s"}
          </p>
          <div className="border border-border rounded-xl overflow-hidden divide-y divide-border">
            {results.map((issue) => (
              <div
                key={issue.id}
                className="flex items-center gap-3 px-4 py-3 hover:bg-accent/30 cursor-pointer transition-colors"
                onClick={() => navigate(`/projects/${issue.project_id}/issues/${issue.id}`)}
              >
                <span className="text-sm">{TYPE_ICONS[issue.issue_type]}</span>
                <span className="text-xs font-mono text-muted-foreground w-20 shrink-0">
                  {issue.key}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">{issue.title}</p>
                  {issue.description && (
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {issue.description}
                    </p>
                  )}
                </div>
                <div className={`w-2 h-2 rounded-full shrink-0 ${PRIORITY_DOT[issue.priority]}`} />
                <div className="flex items-center gap-1.5 shrink-0">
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
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
