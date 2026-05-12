import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Shield, Loader2, UserCog, UserCheck, UserX } from "lucide-react";
import api from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";
import type { User } from "@/types";

const ROLES = ["ADMIN", "MANAGER", "DEV", "QA", "VIEWER"] as const;

const ROLE_BADGE: Record<string, string> = {
  ADMIN: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  MANAGER: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  DEV: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  QA: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  VIEWER: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
};

export default function AdminPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: () => api.get("/v1/users/").then((r) => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number; role?: string; is_active?: boolean }) =>
      api.patch(`/v1/users/${id}`, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });

  if (currentUser?.role !== "ADMIN") {
    return (
      <div className="p-6 lg:p-8 max-w-4xl animate-fade-in">
        <div className="border border-border rounded-xl p-12 text-center">
          <Shield size={40} className="mx-auto text-muted-foreground/40 mb-4" strokeWidth={1.4} />
          <h3 className="text-lg font-medium text-foreground mb-1">Admin Only</h3>
          <p className="text-sm text-muted-foreground">You need admin privileges to access this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl animate-fade-in">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <UserCog size={20} />
          User Management
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {users.length} user{users.length !== 1 && "s"} registered
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left text-xs font-semibold text-muted-foreground uppercase px-5 py-3">User</th>
                <th className="text-left text-xs font-semibold text-muted-foreground uppercase px-5 py-3">Role</th>
                <th className="text-left text-xs font-semibold text-muted-foreground uppercase px-5 py-3">Status</th>
                <th className="text-left text-xs font-semibold text-muted-foreground uppercase px-5 py-3">Joined</th>
                <th className="text-left text-xs font-semibold text-muted-foreground uppercase px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-accent/30 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                        {u.full_name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{u.full_name}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => updateMutation.mutate({ id: u.id, role: e.target.value })}
                      disabled={u.id === currentUser?.id}
                      className="h-7 rounded-md border border-input bg-background px-2 text-xs outline-none disabled:opacity-50"
                    >
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </td>
                  <td className="px-5 py-3">
                    {u.is_active ? (
                      <span className="inline-flex items-center gap-1 text-xs text-green-600">
                        <UserCheck size={12} /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-red-500">
                        <UserX size={12} /> Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-xs text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3">
                    {u.id !== currentUser?.id && (
                      <button
                        onClick={() =>
                          updateMutation.mutate({ id: u.id, is_active: !u.is_active })
                        }
                        className={`text-xs font-medium px-2 py-1 rounded ${
                          u.is_active
                            ? "text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                            : "text-green-600 hover:bg-green-50 dark:hover:bg-green-950/30"
                        }`}
                      >
                        {u.is_active ? "Deactivate" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
