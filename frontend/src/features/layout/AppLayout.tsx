import { NavLink, Outlet, useNavigate, useParams, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Search,
  Bell,
  LogOut,
  FolderKanban,
  Kanban,
  List,
  Timer,
  Bug,
  BarChart3,
  Plus,
  ChevronRight,
  Settings,
  UserCog,
  Moon,
  Sun,
  Command,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import api from "@/lib/axios";
import type { Project } from "@/types";
import CommandPalette from "./CommandPalette";

const mainNav = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/projects", icon: FolderKanban, label: "Projects" },
  { to: "/search", icon: Search, label: "Search" },
  { to: "/notifications", icon: Bell, label: "Notifications" },
];

const projectNav = [
  { path: "board", icon: Kanban, label: "Board" },
  { path: "backlog", icon: List, label: "Backlog" },
  { path: "sprints", icon: Timer, label: "Sprints" },
  { path: "bugs", icon: Bug, label: "Bugs" },
  { path: "reports", icon: BarChart3, label: "Reports" },
];

export default function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const { projectId } = useParams();
  const location = useLocation();
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: () => api.get("/v1/projects/").then((r) => r.data),
  });

  const { data: notifCount = 0 } = useQuery<number>({
    queryKey: ["notification-count"],
    queryFn: () => api.get("/v1/notifications/count").then((r) => r.data?.count ?? r.data),
    refetchInterval: 30000,
  });

  const activeProject = projects.find((p) => String(p.id) === projectId);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-[240px] border-r border-border bg-sidebar flex flex-col shrink-0">
        {/* Brand */}
        <div className="h-14 flex items-center gap-2.5 px-5 border-b border-border shrink-0">
          <div className="w-7 h-7 rounded-md bg-sidebar-accent flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">C</span>
          </div>
          <span className="text-base font-semibold tracking-tight text-sidebar-foreground">
            Cortex
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-3 space-y-0.5 overflow-y-auto scrollbar-thin">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2">
            Menu
          </p>
          {mainNav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/projects"}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-sidebar-foreground hover:bg-accent"
                }`
              }
            >
              <Icon size={18} strokeWidth={1.8} />
              {label}
              {label === "Notifications" && notifCount > 0 && (
                <span className="ml-auto text-[10px] font-bold bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center">
                  {notifCount > 9 ? "9+" : notifCount}
                </span>
              )}
            </NavLink>
          ))}

          {/* Projects section */}
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-2 mt-5 mb-2">
            Projects
          </p>
          {projects.length === 0 ? (
            <div className="px-2.5 py-2 text-xs text-muted-foreground italic">
              No projects yet
            </div>
          ) : (
            projects.map((p) => {
              const isActive = String(p.id) === projectId;
              return (
                <div key={p.id}>
                  <NavLink
                    to={`/projects/${p.id}/board`}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-md text-sm transition-colors ${
                      isActive
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-sidebar-foreground hover:bg-accent"
                    }`}
                  >
                    <div className="w-5 h-5 rounded bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                      {p.key.slice(0, 2)}
                    </div>
                    <span className="truncate flex-1">{p.name}</span>
                    <ChevronRight size={14} className={`text-muted-foreground transition-transform ${isActive ? "rotate-90" : ""}`} />
                  </NavLink>
                  {isActive && (
                    <div className="ml-5 pl-2.5 border-l border-border space-y-0.5 mt-0.5 mb-1">
                      {projectNav.map(({ path, icon: Icon, label }) => {
                        const to = `/projects/${p.id}/${path}`;
                        const active = location.pathname === to;
                        return (
                          <NavLink
                            key={path}
                            to={to}
                            className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition-colors ${
                              active
                                ? "text-primary font-medium"
                                : "text-muted-foreground hover:text-sidebar-foreground hover:bg-accent"
                            }`}
                          >
                            <Icon size={14} strokeWidth={1.8} />
                            {label}
                          </NavLink>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>

        {/* User footer */}
        <div className="border-t border-border p-3 shrink-0 space-y-1">
          {/* Quick search hint */}
          <button
            onClick={() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }))}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-muted-foreground hover:bg-accent transition-colors"
          >
            <Command size={14} />
            <span className="flex-1 text-left">Search</span>
            <kbd className="text-[10px] border border-border rounded px-1">⌘K</kbd>
          </button>

          {/* Settings */}
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                isActive ? "text-primary font-medium" : "text-muted-foreground hover:text-sidebar-foreground hover:bg-accent"
              }`
            }
          >
            <Settings size={14} strokeWidth={1.8} />
            Settings
          </NavLink>

          {/* Admin (ADMIN only) */}
          {user?.role === "ADMIN" && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                  isActive ? "text-primary font-medium" : "text-muted-foreground hover:text-sidebar-foreground hover:bg-accent"
                }`
              }
            >
              <UserCog size={14} strokeWidth={1.8} />
              User Management
            </NavLink>
          )}

          {/* Dark mode toggle */}
          <button
            onClick={() => {
              document.documentElement.classList.toggle("dark");
              const dark = document.documentElement.classList.contains("dark");
              localStorage.setItem("cortex-theme", dark ? "dark" : "light");
              setIsDark(dark);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-muted-foreground hover:text-sidebar-foreground hover:bg-accent transition-colors"
          >
            {isDark ? <Sun size={14} strokeWidth={1.8} /> : <Moon size={14} strokeWidth={1.8} />}
            {isDark ? "Light Mode" : "Dark Mode"}
          </button>

          {/* User info */}
          <div className="flex items-center gap-2.5 px-2 pt-2 border-t border-border mt-2">`
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary shrink-0">
              {user?.full_name?.charAt(0).toUpperCase() || "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {user?.full_name}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {user?.email}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="text-muted-foreground hover:text-destructive transition-colors p-1"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <main className="flex-1 overflow-y-auto scrollbar-thin">
        <Outlet />
      </main>

      {/* Command Palette */}
      <CommandPalette />
    </div>
  );
}
