// ─── Shared constants for status, priority, type across all pages ─────────

export const STATUS_CONFIG: Record<string, { label: string; dot: string; bg: string }> = {
  TODO: { label: "To Do", dot: "bg-gray-400", bg: "bg-gray-100 text-gray-700" },
  IN_PROGRESS: { label: "In Progress", dot: "bg-blue-500", bg: "bg-blue-100 text-blue-700" },
  SYSTEM_TEST: { label: "System Test", dot: "bg-violet-500", bg: "bg-violet-100 text-violet-700" },
  INTEGRATION_TEST: { label: "Integration Test", dot: "bg-purple-500", bg: "bg-purple-100 text-purple-700" },
  READY_FOR_QA: { label: "Ready for QA", dot: "bg-amber-500", bg: "bg-amber-100 text-amber-700" },
  READY_FOR_PRODUCTION: { label: "Ready for Prod", dot: "bg-emerald-500", bg: "bg-emerald-100 text-emerald-700" },
  PRODUCTION: { label: "Production", dot: "bg-cyan-500", bg: "bg-cyan-100 text-cyan-700" },
  DONE: { label: "Done", dot: "bg-green-500", bg: "bg-green-100 text-green-700" },
};

export const PRIORITY_CONFIG: Record<string, { label: string; dot: string; color: string }> = {
  CRITICAL: { label: "Critical", dot: "bg-red-500", color: "text-red-500" },
  HIGH: { label: "High", dot: "bg-orange-500", color: "text-orange-500" },
  MEDIUM: { label: "Medium", dot: "bg-yellow-500", color: "text-yellow-500" },
  LOW: { label: "Low", dot: "bg-gray-400", color: "text-gray-400" },
};

export const TYPE_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  EPIC: { label: "Epic", icon: "⚡", color: "text-violet-500" },
  FEATURE: { label: "Feature", icon: "✨", color: "text-blue-500" },
  TASK: { label: "Task", icon: "✅", color: "text-green-500" },
  BUG: { label: "Bug", icon: "🐛", color: "text-red-500" },
  SUBTASK: { label: "Subtask", icon: "📌", color: "text-amber-500" },
};

export const SEVERITY_OPTIONS = ["BLOCKER", "CRITICAL", "MAJOR", "MINOR", "TRIVIAL"];
export const ENVIRONMENT_OPTIONS = ["PROD", "QA", "DEV", "STAGING"];

export const LINK_TYPE_LABELS: Record<string, string> = {
  BLOCKS: "blocks",
  BLOCKED_BY: "is blocked by",
  RELATES_TO: "relates to",
  DUPLICATES: "duplicates",
  DUPLICATED_BY: "is duplicated by",
  PARENT_OF: "is parent of",
  CHILD_OF: "is child of",
};

export function formatTimeAgo(dateStr: string): string {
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
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return date.toLocaleDateString();
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
