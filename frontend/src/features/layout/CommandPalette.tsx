import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Search, LayoutDashboard, FolderKanban, Kanban, List, Timer, Bug,
  BarChart3, Bell, Settings, UserCog, Moon, Sun, ArrowRight,
} from "lucide-react";
import api from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";
import type { Issue, Project } from "@/types";
import { TYPE_CONFIG, STATUS_CONFIG } from "@/lib/constants";

interface CommandItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  section: string;
  action: () => void;
  keywords?: string;
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: () => api.get("/v1/projects/").then((r) => r.data),
    enabled: open,
  });

  const { data: issues = [] } = useQuery<Issue[]>({
    queryKey: ["all-issues"],
    queryFn: () => api.get("/v1/issues/").then((r) => r.data),
    enabled: open && query.length > 0,
  });

  // Keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        setQuery("");
        setSelected(0);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  const go = useCallback((path: string) => { navigate(path); setOpen(false); }, [navigate]);

  // Build command items
  const commands: CommandItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={16} />, section: "Navigation", action: () => go("/dashboard"), keywords: "home" },
    { id: "projects", label: "Projects", icon: <FolderKanban size={16} />, section: "Navigation", action: () => go("/projects"), keywords: "project list" },
    { id: "search", label: "Search Issues", icon: <Search size={16} />, section: "Navigation", action: () => go("/search"), keywords: "find" },
    { id: "notifications", label: "Notifications", icon: <Bell size={16} />, section: "Navigation", action: () => go("/notifications"), keywords: "alerts inbox" },
    { id: "settings", label: "Settings", icon: <Settings size={16} />, section: "Navigation", action: () => go("/settings"), keywords: "profile account" },
    ...(user?.role === "ADMIN" ? [
      { id: "admin", label: "User Management", icon: <UserCog size={16} />, section: "Navigation", action: () => go("/admin"), keywords: "admin users roles" },
    ] : []),
    { id: "dark-mode", label: "Toggle Dark Mode", icon: <Moon size={16} />, section: "Actions", action: () => { toggleDarkMode(); setOpen(false); }, keywords: "theme light dark" },
    ...projects.map((p) => ({
      id: `project-${p.id}`,
      label: `${p.name} — Board`,
      icon: <Kanban size={16} />,
      section: "Projects",
      action: () => go(`/projects/${p.id}/board`),
      keywords: `${p.key} board kanban`,
    })),
    ...projects.map((p) => ({
      id: `backlog-${p.id}`,
      label: `${p.name} — Backlog`,
      icon: <List size={16} />,
      section: "Projects",
      action: () => go(`/projects/${p.id}/backlog`),
      keywords: `${p.key} backlog`,
    })),
    ...projects.map((p) => ({
      id: `sprints-${p.id}`,
      label: `${p.name} — Sprints`,
      icon: <Timer size={16} />,
      section: "Projects",
      action: () => go(`/projects/${p.id}/sprints`),
      keywords: `${p.key} sprints`,
    })),
  ];

  // Add matching issues
  if (query.length > 0) {
    const matchingIssues = issues
      .filter((i) =>
        i.title.toLowerCase().includes(query.toLowerCase()) ||
        i.key.toLowerCase().includes(query.toLowerCase())
      )
      .slice(0, 8);

    matchingIssues.forEach((i) => {
      commands.push({
        id: `issue-${i.id}`,
        label: `${i.key}: ${i.title}`,
        icon: <span className="text-sm">{TYPE_CONFIG[i.issue_type]?.icon}</span>,
        section: "Issues",
        action: () => go(`/projects/${i.project_id}/issues/${i.id}`),
        keywords: i.key,
      });
    });
  }

  // Filter commands
  const filtered = query
    ? commands.filter((c) =>
        c.label.toLowerCase().includes(query.toLowerCase()) ||
        (c.keywords?.toLowerCase().includes(query.toLowerCase()))
      )
    : commands.filter((c) => c.section !== "Issues");

  // Group by section
  const sections = new Map<string, CommandItem[]>();
  filtered.forEach((c) => {
    if (!sections.has(c.section)) sections.set(c.section, []);
    sections.get(c.section)!.push(c);
  });

  // Keyboard nav
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSelected((s) => Math.min(s + 1, filtered.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setSelected((s) => Math.max(s - 1, 0)); }
    if (e.key === "Enter" && filtered[selected]) { filtered[selected].action(); }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]" onClick={() => setOpen(false)}>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-lg bg-background border border-border rounded-xl shadow-2xl overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 border-b border-border">
          <Search size={16} className="text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelected(0); }}
            onKeyDown={handleKeyDown}
            placeholder="Search commands, issues, projects..."
            className="w-full h-12 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="hidden sm:inline-flex h-5 px-1.5 rounded border border-border text-[10px] text-muted-foreground items-center shrink-0">ESC</kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto scrollbar-thin py-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">No results found</div>
          ) : (
            Array.from(sections.entries()).map(([section, items]) => (
              <div key={section}>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-1.5">{section}</p>
                {items.map((item) => {
                  const idx = filtered.indexOf(item);
                  return (
                    <button
                      key={item.id}
                      onClick={item.action}
                      onMouseEnter={() => setSelected(idx)}
                      className={`w-full flex items-center gap-3 px-4 py-2 text-sm text-left transition-colors ${
                        idx === selected ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-accent/50"
                      }`}
                    >
                      <span className="text-muted-foreground shrink-0">{item.icon}</span>
                      <span className="flex-1 truncate">{item.label}</span>
                      {idx === selected && <ArrowRight size={12} className="text-muted-foreground shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center gap-4 px-4 py-2 border-t border-border text-[10px] text-muted-foreground">
          <span>↑↓ Navigate</span>
          <span>↵ Select</span>
          <span>esc Close</span>
        </div>
      </div>
    </div>
  );
}

function toggleDarkMode() {
  document.documentElement.classList.toggle("dark");
  const isDark = document.documentElement.classList.contains("dark");
  localStorage.setItem("cortex-theme", isDark ? "dark" : "light");
}

// Initialize theme from localStorage
export function initTheme() {
  const stored = localStorage.getItem("cortex-theme");
  if (stored === "dark" || (!stored && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
    document.documentElement.classList.add("dark");
  }
}
