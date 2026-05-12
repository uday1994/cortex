// ─── Enums ───────────────────────────────────────────────────────────────────

export type Role = "ADMIN" | "MANAGER" | "DEV" | "QA" | "VIEWER";

export type IssueType = "EPIC" | "FEATURE" | "TASK" | "BUG" | "SUBTASK";

export type Priority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type Severity = "BLOCKER" | "CRITICAL" | "MAJOR" | "MINOR" | "TRIVIAL";

export type Environment = "PROD" | "QA" | "DEV" | "STAGING";

export type Status =
  | "TODO"
  | "IN_PROGRESS"
  | "SYSTEM_TEST"
  | "INTEGRATION_TEST"
  | "READY_FOR_QA"
  | "READY_FOR_PRODUCTION"
  | "PRODUCTION"
  | "DONE";

export type ProjectType = "SCRUM" | "KANBAN";

export type SprintStatus = "PLANNED" | "ACTIVE" | "COMPLETED";

export type LinkType =
  | "BLOCKS"
  | "BLOCKED_BY"
  | "RELATES_TO"
  | "DUPLICATES"
  | "DUPLICATED_BY"
  | "PARENT_OF"
  | "CHILD_OF";

export type NotificationType =
  | "ASSIGNED"
  | "MENTIONED"
  | "STATUS_CHANGED"
  | "COMMENTED"
  | "DUE_DATE";

// ─── Interfaces ──────────────────────────────────────────────────────────────

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: number;
  name: string;
  key: string;
  description: string | null;
  project_type: ProjectType;
  owner_id: number;
  owner: User | null;
  created_at: string;
  updated_at: string;
}

export interface Sprint {
  id: number;
  name: string;
  goal: string | null;
  project_id: number;
  status: SprintStatus;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Issue {
  id: number;
  key: string;
  title: string;
  description: string | null;
  issue_type: IssueType;
  status: Status;
  priority: Priority;
  severity: Severity | null;
  environment: Environment | null;
  story_points: number | null;
  labels: string | null;
  steps_to_reproduce: string | null;
  project_id: number;
  assignee_id: number | null;
  reporter_id: number;
  sprint_id: number | null;
  parent_id: number | null;
  order: number;
  due_date: string | null;
  assignee: User | null;
  reporter: User | null;
  created_at: string;
  updated_at: string;
}

export interface IssueLink {
  id: number;
  source_id: number;
  target_id: number;
  link_type: LinkType;
  created_at: string;
}

export interface Comment {
  id: number;
  body: string;
  issue_id: number;
  author_id: number;
  author: User | null;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  issue_id: number | null;
  created_at: string;
}

// ─── API Types ───────────────────────────────────────────────────────────────

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
  role?: Role;
}

export interface ApiError {
  detail: string;
  errors?: Array<{
    field: string;
    message: string;
    type: string;
  }>;
}

// ─── Utility Types ───────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
}

export const STATUS_ORDER: Status[] = [
  "TODO",
  "IN_PROGRESS",
  "SYSTEM_TEST",
  "INTEGRATION_TEST",
  "READY_FOR_QA",
  "READY_FOR_PRODUCTION",
  "PRODUCTION",
  "DONE",
];

export const STATUS_LABELS: Record<Status, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  SYSTEM_TEST: "System Test",
  INTEGRATION_TEST: "Integration Test",
  READY_FOR_QA: "Ready for QA",
  READY_FOR_PRODUCTION: "Ready for Production",
  PRODUCTION: "Production",
  DONE: "Done",
};

export const PRIORITY_ORDER: Priority[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

export const ISSUE_TYPE_LABELS: Record<IssueType, string> = {
  EPIC: "Epic",
  FEATURE: "Feature",
  TASK: "Task",
  BUG: "Bug",
  SUBTASK: "Sub-task",
};
