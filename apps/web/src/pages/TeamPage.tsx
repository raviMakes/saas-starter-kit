import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Trash2, UserPlus } from 'lucide-react';
import { Role } from '@saas/shared';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface TeamResponse {
  members: Array<{
    id: string;
    role: Role;
    user: { id: string; name: string; email: string };
  }>;
  invitations: Array<{
    id: string;
    email: string;
    role: Role;
    token: string;
    expiresAt: string;
  }>;
}

export function TeamPage() {
  const { activeOrg, can } = useAuth();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('MEMBER');
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['team', activeOrg?.id],
    queryFn: () => api.get<TeamResponse>('/team'),
    enabled: Boolean(activeOrg?.id),
  });

  const inviteMutation = useMutation({
    mutationFn: (payload: { email: string; role: Role }) =>
      api.post('/team/invitations', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team', activeOrg?.id] });
      setEmail('');
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Failed to invite member');
    },
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, nextRole }: { id: string; nextRole: Role }) =>
      api.patch(`/team/members/${id}/role`, { role: nextRole }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team', activeOrg?.id] });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Failed to update role');
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/team/members/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team', activeOrg?.id] });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/team/invitations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team', activeOrg?.id] });
    },
  });

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    inviteMutation.mutate({ email, role });
  };

  const copyInviteLink = (id: string, token: string) => {
    const url = `${window.location.origin}/invite/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Team & Access Control</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage members, roles, and pending invitations for {activeOrg?.name}.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      {can('team:invite') && (
        <form
          onSubmit={handleInvite}
          className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap gap-3 items-end"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium mb-1">Invite by Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="colleague@company.com"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="ADMIN">ADMIN</option>
              <option value="MEMBER">MEMBER</option>
              <option value="VIEWER">VIEWER</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={inviteMutation.isPending}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-50"
          >
            <UserPlus className="w-4 h-4" />
            Send Invite
          </button>
        </form>
      )}

      {isLoading ? (
        <div className="text-sm text-slate-500">Loading team...</div>
      ) : (
        <>
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-semibold text-sm">
              Members ({data?.members.length ?? 0})
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {data?.members.map((m) => (
                <div
                  key={m.id}
                  className="px-4 py-3 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-medium text-sm">{m.user.name}</div>
                    <div className="text-xs text-slate-500">{m.user.email}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {can('team:update_role') && m.role !== 'OWNER' ? (
                      <select
                        value={m.role}
                        onChange={(e) =>
                          roleMutation.mutate({
                            id: m.id,
                            nextRole: e.target.value as Role,
                          })
                        }
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="MEMBER">MEMBER</option>
                        <option value="VIEWER">VIEWER</option>
                      </select>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800">
                        {m.role}
                      </span>
                    )}
                    {can('team:remove') && m.role !== 'OWNER' && (
                      <button
                        onClick={() => removeMutation.mutate(m.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                        title="Remove member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {(data?.invitations.length ?? 0) > 0 && (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-semibold text-sm">
                Pending Invitations ({data?.invitations.length})
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {data?.invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="px-4 py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-medium text-sm">{inv.email}</div>
                      <div className="text-xs text-slate-500">Role: {inv.role}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyInviteLink(inv.id, inv.token)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copiedId === inv.id ? 'Copied!' : 'Copy Link'}
                      </button>
                      {can('team:invite') && (
                        <button
                          onClick={() => revokeMutation.mutate(inv.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                          title="Revoke invitation"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
