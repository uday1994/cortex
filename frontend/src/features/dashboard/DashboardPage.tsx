import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  FolderKanban, Users, Bug, CheckCircle2, ArrowRight, Loader2,
  TrendingUp, Clock, AlertTriangle,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { STATUS_CONFIG, PRIORITY_CONFIG, TYPE_CONFIG, formatTimeAgo } from "@/lib/constants";
import api from "@/lib/axios";
import type { Project, Issue, User } from "@/types";

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const { data: projects = [], isLoading: loadingP } = useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: () => api.get("/v1/projects/").then((r) => r.data),
  });

  const { data: allIssues = [], isLoading: loadingI } = useQuery<Issue[]>({
    queryKey: ["all-issues"],
    queryFn: () => api.get("/v1/issues/").then((r) => r.data),
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: () => api.get("/v1/users/").then((r) => r.data),
  });

  const isLoading = loadingP || loadingI;
  const openIssues = allIssues.filter((i) => i.status !== "DONE");
  const doneIssues = allIssues.filter((i) => i.status === "DONE");
  const myIssues = allIssues.filter((i) => i.assignee_id === user?.id && i.status !== "DONE");
  const criticalOpen = openIssues.filter((i) => i.priority === "CRITICAL");
  const recentIssues = [...allIssues].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()).slice(0, 8);

  const stats = [
    { label: "Projects", value: projects.length, icon: FolderKanban, color: "text-primary" },
    { label: "Team Members", value: users.length, icon: Users, color: "text-blue-500" },
    { label: "Open Issues", value: openIssues.length, icon: Bug, color: "text-amber-500" },
    { label: "Completed", value: doneIssues.length, icon: CheckCircle2, color: "text-emerald-500" },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-6xl animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-foreground">
          Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"},{" "}
          {user?.full_name?.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Here&apos;s what&apos;s happening across your projects
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-muted-foreground" size={24} /></div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {stats.map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="border border-border rounded-xl p-5 bg-card hover:shadow-sm transition-shadow">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-muted-foreground">{label}</span>
                  <Icon size={18} className={color} strokeWidth={1.8} />
                </div>
                <p className="text-3xl font-semibold text-card-foreground">{value}</p>
              </div>
            ))}
          </div>

          {/* Alert: Critical issues */}
          {criticalOpen.length > 0 && (
            <div className="mb-6 border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle size={18} className="text-red-500 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">
                  {criticalOpen.length} Critical issue{criticalOpen.length !== 1 && "s"} need attention
                </h3>
                <div className="mt-2 space-y-1">
                  {criticalOpen.slice(0, 3).map((i) => (
                    <button
                      key={i.id}
                      onClick={() => navigate(`/projects/${i.project_id}/issues/${i.id}`)}
                      className="block text-sm text-red-600 dark:text-red-400 hover:underline"
                    >
                      {i.key}: {i.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* My assigned issues */}
            <div className="lg:col-span-2 border border-border rounded-xl bg-card">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <h2 className="text-sm font-semibold text-card-foreground flex items-center gap-2">
                  <Clock size={16} className="text-muted-foreground" />
                  Recent Activity
                </h2>
                <span className="text-xs text-muted-foreground">{allIssues.length} total issues</span>
              </div>
              {recentIssues.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted-foreground">No issues yet</div>
              ) : (
                <div className="divide-y divide-border">
                  {recentIssues.map((issue) => {
                    const st = STATUS_CONFIG[issue.status];
                    const ty = TYPE_CONFIG[issue.issue_type];
                    const pr = PRIORITY_CONFIG[issue.priority];
                    return (
                      <button
                        key={issue.id}
                        onClick={() => navigate(`/projects/${issue.project_id}/issues/${issue.id}`)}
                        className="w-full flex items-center gap-3 px-5 py-3 hover:bg-accent/30 transition-colors text-left"
                      >
                        <span className="text-sm">{ty?.icon}</span>
                        <span className="text-xs font-mono text-muted-foreground w-16 shrink-0">{issue.key}</span>
                        <p className="text-sm text-card-foreground flex-1 truncate">{issue.title}</p>
                        <div className={`w-2 h-2 rounded-full shrink-0 ${pr?.dot}`} title={issue.priority} />
                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${st?.bg}`}>{st?.label}</span>
                        <span className="text-xs text-muted-foreground w-16 text-right shrink-0">{formatTimeAgo(issue.updated_at)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* My tasks sidebar */}
            <div className="border border-border rounded-xl bg-card">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <h2 className="text-sm font-semibold text-card-foreground flex items-center gap-2">
                  <TrendingUp size={16} className="text-muted-foreground" />
                  Assigned to Me
                </h2>
                <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                  {myIssues.length}
                </span>
              </div>
              {myIssues.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  No open issues assigned to you
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {myIssues.slice(0, 8).map((issue) => (
                    <button
                      key={issue.id}
                      onClick={() => navigate(`/projects/${issue.project_id}/issues/${issue.id}`)}
                      className="w-full flex items-center gap-2.5 px-5 py-2.5 hover:bg-accent/30 transition-colors text-left"
                    >
                      <div className={`w-2 h-2 rounded-full shrink-0 ${STATUS_CONFIG[issue.status]?.dot}`} />
                      <p className="text-sm flex-1 truncate">{issue.title}</p>
                      <span className="text-xs text-muted-foreground">{issue.key}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Projects grid */}
          {projects.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-foreground">Projects</h2>
                <button
                  onClick={() => navigate("/projects")}
                  className="text-xs text-primary font-medium flex items-center gap-1 hover:underline"
                >
                  View all <ArrowRight size={12} />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.slice(0, 6).map((p) => {
                  const pIssues = allIssues.filter((i) => i.project_id === p.id);
                  const pDone = pIssues.filter((i) => i.status === "DONE").length;
                  return (
                    <button
                      key={p.id}
                      onClick={() => navigate(`/projects/${p.id}/board`)}
                      className="border border-border rounded-xl p-4 bg-card hover:shadow-sm transition-shadow text-left"
                    >
                      <div className="flex items-center gap-2.5 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                          {p.key.slice(0, 2)}
                        </div>
                        <div>
                          <h3 className="text-sm font-medium">{p.name}</h3>
                          <span className="text-xs text-muted-foreground">{p.key} · {p.project_type}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
                        <span>{pIssues.length} issues</span>
                        <span>{pDone} done</span>
                        {pIssues.length > 0 && (
                          <div className="flex-1 max-w-[80px]">
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-green-500 rounded-full" style={{ width: `${(pDone / pIssues.length) * 100}%` }} />
                            </div>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty state when no projects */}
          {projects.length === 0 && (
            <div className="border border-dashed border-border rounded-xl p-12 text-center mt-4">
              <FolderKanban size={40} className="mx-auto text-muted-foreground/40 mb-4" strokeWidth={1.4} />
              <h3 className="text-lg font-medium text-foreground mb-1">No projects yet</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                Create your first project to start tracking issues, planning sprints, and collaborating with your team.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
