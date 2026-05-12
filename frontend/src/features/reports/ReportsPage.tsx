import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Loader2,
  PieChart as PieIcon,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import api from "@/lib/axios";
import type { Issue } from "@/types";

const STATUS_LABELS: Record<string, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  SYSTEM_TEST: "Sys Test",
  INTEGRATION_TEST: "Int Test",
  READY_FOR_QA: "QA",
  READY_FOR_PRODUCTION: "Ready Prod",
  PRODUCTION: "Prod",
  DONE: "Done",
};

const STATUS_COLORS: Record<string, string> = {
  TODO: "#9ca3af",
  IN_PROGRESS: "#3b82f6",
  SYSTEM_TEST: "#8b5cf6",
  INTEGRATION_TEST: "#a855f7",
  READY_FOR_QA: "#f59e0b",
  READY_FOR_PRODUCTION: "#10b981",
  PRODUCTION: "#06b6d4",
  DONE: "#22c55e",
};

const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: "#ef4444",
  HIGH: "#f97316",
  MEDIUM: "#eab308",
  LOW: "#9ca3af",
};

const TYPE_COLORS: Record<string, string> = {
  EPIC: "#8b5cf6",
  FEATURE: "#3b82f6",
  TASK: "#22c55e",
  BUG: "#ef4444",
  SUBTASK: "#f59e0b",
};

export default function ReportsPage() {
  const { projectId } = useParams();

  const { data: issues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ["issues", projectId],
    queryFn: () =>
      api
        .get("/v1/issues/", { params: { project_id: projectId } })
        .then((r) => r.data),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-muted-foreground" size={24} />
      </div>
    );
  }

  if (issues.length === 0) {
    return (
      <div className="p-6 lg:p-8 max-w-5xl animate-fade-in">
        <h1 className="text-xl font-semibold text-foreground mb-2">Reports</h1>
        <div className="border border-dashed border-border rounded-xl p-12 text-center">
          <BarChart3 size={40} className="mx-auto text-muted-foreground/40 mb-4" strokeWidth={1.4} />
          <p className="text-sm text-muted-foreground">
            Create some issues to see reports and analytics
          </p>
        </div>
      </div>
    );
  }

  // Build chart data
  const statusData = Object.entries(STATUS_LABELS).map(([key, label]) => ({
    name: label,
    count: issues.filter((i) => i.status === key).length,
    fill: STATUS_COLORS[key],
  })).filter((d) => d.count > 0);

  const priorityData = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((key) => ({
    name: key.charAt(0) + key.slice(1).toLowerCase(),
    value: issues.filter((i) => i.priority === key).length,
    fill: PRIORITY_COLORS[key],
  })).filter((d) => d.value > 0);

  const typeData = ["EPIC", "FEATURE", "TASK", "BUG", "SUBTASK"].map((key) => ({
    name: key.charAt(0) + key.slice(1).toLowerCase(),
    value: issues.filter((i) => i.issue_type === key).length,
    fill: TYPE_COLORS[key],
  })).filter((d) => d.value > 0);

  const totalPoints = issues.reduce((s, i) => s + (i.story_points || 0), 0);
  const donePoints = issues
    .filter((i) => i.status === "DONE")
    .reduce((s, i) => s + (i.story_points || 0), 0);
  const avgCycle = "—"; // Would need timestamps for real calculation

  return (
    <div className="p-6 lg:p-8 max-w-6xl animate-fade-in">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground">Reports</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Project analytics and issue distribution
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Total Issues", value: issues.length },
          { label: "Open Issues", value: issues.filter((i) => i.status !== "DONE").length },
          { label: "Story Points", value: `${donePoints}/${totalPoints}` },
          { label: "Completion", value: `${issues.length > 0 ? Math.round((issues.filter((i) => i.status === "DONE").length / issues.length) * 100) : 0}%` },
        ].map((s) => (
          <div key={s.label} className="border border-border rounded-xl p-4 bg-card">
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution (Bar) */}
        <div className="border border-border rounded-xl p-5 bg-card">
          <h3 className="text-sm font-semibold text-card-foreground mb-4">
            Issues by Status
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={statusData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {statusData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Priority Distribution (Pie) */}
        <div className="border border-border rounded-xl p-5 bg-card">
          <h3 className="text-sm font-semibold text-card-foreground mb-4">
            Issues by Priority
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={priorityData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={90}
                innerRadius={50}
                paddingAngle={2}
              >
                {priorityData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 11 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Type Distribution (Pie) */}
        <div className="border border-border rounded-xl p-5 bg-card">
          <h3 className="text-sm font-semibold text-card-foreground mb-4">
            Issues by Type
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={typeData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={90}
                innerRadius={50}
                paddingAngle={2}
              >
                {typeData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 11 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Assignee Workload */}
        <div className="border border-border rounded-xl p-5 bg-card">
          <h3 className="text-sm font-semibold text-card-foreground mb-4">
            Assignee Workload
          </h3>
          <AssigneeChart issues={issues} />
        </div>
      </div>
    </div>
  );
}

function AssigneeChart({ issues }: { issues: Issue[] }) {
  const assigneeMap = new Map<string, number>();
  let unassigned = 0;
  issues.forEach((i) => {
    if (i.assignee) {
      assigneeMap.set(
        i.assignee.full_name,
        (assigneeMap.get(i.assignee.full_name) || 0) + 1
      );
    } else {
      unassigned++;
    }
  });

  const data = [...assigneeMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
  if (unassigned > 0) data.push({ name: "Unassigned", count: unassigned });

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[260px] text-sm text-muted-foreground">
        No data
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
        <XAxis
          type="number"
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <YAxis
          dataKey="name"
          type="category"
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          axisLine={false}
          tickLine={false}
          width={100}
        />
        <Tooltip
          contentStyle={{
            background: "hsl(var(--popover))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Bar dataKey="count" fill="hsl(243 75% 59%)" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
