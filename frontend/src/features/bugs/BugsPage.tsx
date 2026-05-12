import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Loader2, Bug } from "lucide-react";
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

export default function BugsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");

  const { data: bugs = [], isLoading } = useQuery<Issue[]>({
    queryKey: ["bugs", projectId],
    queryFn: () =>
      api
        .get("/v1/issues/", {
          params: { project_id: projectId, issue_type: "BUG" },
        })
        .then((r) => r.data),
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: () => api.get("/v1/users/").then((r) => r.data),
  });

  const filtered = bugs.filter((i) => {
    if (
      searchTerm &&
      !i.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !i.key.toLowerCase().includes(searchTerm.toLowerCase())
    )
      return false;
    if (filterStatus && i.status !== filterStatus) return false;
    if (filterPriority && i.priority !== filterPriority) return false;
    return true;
  });

  const criticalCount = bugs.filter((b) => b.priority === "CRITICAL").length;
  const openCount = bugs.filter((b) => b.status !== "DONE").length;

  return (
    <div className="p-6 lg:p-8 max-w-5xl animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Bug size={20} className="text-red-500" />
            Bugs
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {openCount} open · {criticalCount} critical
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        {[
          { label: "Total", value: bugs.length, color: "text-foreground" },
          { label: "Open", value: openCount, color: "text-blue-500" },
          { label: "Critical", value: criticalCount, color: "text-red-500" },
          {
            label: "Resolved",
            value: bugs.filter((b) => b.status === "DONE").length,
            color: "text-green-500",
          },
        ].map((s) => (
          <div key={s.label} className="border border-border rounded-xl p-3 text-center bg-card">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search bugs..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-9 rounded-lg border border-input bg-background px-2 text-sm outline-none"
        >
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="h-9 rounded-lg border border-input bg-background px-2 text-sm outline-none"
        >
          <option value="">All priorities</option>
          {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((p) => (
            <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-12 text-center">
          <Bug size={40} className="mx-auto text-muted-foreground/40 mb-4" strokeWidth={1.4} />
          <p className="text-sm text-muted-foreground">
            {bugs.length === 0 ? "No bugs reported — great job!" : "No bugs match your filters"}
          </p>
        </div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden divide-y divide-border">
          {filtered.map((bug) => (
            <div
              key={bug.id}
              className="flex items-center gap-3 px-4 py-3 hover:bg-accent/30 cursor-pointer transition-colors"
              onClick={() => navigate(`/projects/${projectId}/issues/${issue.id}`)}
            >
              <div className={`w-2 h-2 rounded-full shrink-0 ${PRIORITY_DOT[bug.priority]}`} />
              <span className="text-xs font-mono text-muted-foreground w-20 shrink-0">{bug.key}</span>
              <p className="text-sm text-foreground flex-1 truncate">{bug.title}</p>
              <div className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${STATUS_DOT[bug.status]}`} />
                <span className="text-xs text-muted-foreground">{STATUS_LABELS[bug.status]}</span>
              </div>
              {bug.assignee && (
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-semibold text-primary shrink-0">
                  {bug.assignee.full_name.charAt(0)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
