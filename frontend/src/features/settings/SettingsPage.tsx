import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { User as UserIcon, Shield, Loader2, Check } from "lucide-react";
import api from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const queryClient = useQueryClient();
  const [name, setName] = useState(user?.full_name ?? "");
  const [saved, setSaved] = useState(false);

  const mutation = useMutation({
    mutationFn: (data: { full_name: string }) =>
      api.patch(`/v1/users/${user?.id}`, data).then((r) => r.data),
    onSuccess: (data) => {
      updateUser(data);
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
  });

  return (
    <div className="p-6 lg:p-8 max-w-2xl animate-fade-in">
      <h1 className="text-xl font-semibold text-foreground mb-1">Settings</h1>
      <p className="text-sm text-muted-foreground mb-8">Manage your account settings</p>

      {/* Profile section */}
      <div className="border border-border rounded-xl bg-card">
        <div className="px-5 py-4 border-b border-border flex items-center gap-2">
          <UserIcon size={16} className="text-muted-foreground" />
          <h2 className="text-sm font-semibold">Profile</h2>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
              {user?.full_name?.charAt(0).toUpperCase() || "?"}
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">{user?.full_name}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">Email</label>
            <input
              value={user?.email ?? ""}
              disabled
              className="w-full h-10 rounded-lg border border-input bg-muted px-3 text-sm text-muted-foreground"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => mutation.mutate({ full_name: name })}
              disabled={mutation.isPending || name === user?.full_name}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {mutation.isPending && <Loader2 size={14} className="animate-spin" />}
              {saved && <Check size={14} />}
              {saved ? "Saved!" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>

      {/* Role & Info */}
      <div className="border border-border rounded-xl bg-card mt-6">
        <div className="px-5 py-4 border-b border-border flex items-center gap-2">
          <Shield size={16} className="text-muted-foreground" />
          <h2 className="text-sm font-semibold">Account Info</h2>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Role</span>
            <span className="font-medium text-foreground px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs">
              {user?.role}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Account Status</span>
            <span className="text-green-600 font-medium">Active</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Member Since</span>
            <span>{user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
