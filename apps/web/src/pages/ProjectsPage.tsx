import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
  createdAt: string;
}

export function ProjectsPage() {
  const { activeOrg, can } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects', activeOrg?.id],
    queryFn: () => api.get<Project[]>('/projects'),
    enabled: Boolean(activeOrg?.id),
  });

  const createMutation = useMutation({
    mutationFn: (payload: { name: string; description?: string }) =>
      api.post<Project>('/projects', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', activeOrg?.id] });
      queryClient.invalidateQueries({ queryKey: ['org-current', activeOrg?.id] });
      setName('');
      setDescription('');
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Failed to create project');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', activeOrg?.id] });
      queryClient.invalidateQueries({ queryKey: ['org-current', activeOrg?.id] });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createMutation.mutate({ name, description: description || undefined });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Projects</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Tenant-isolated workspace projects gated by plan limits and RBAC.
        </p>
      </div>

      {can('project:create') && (
        <form
          onSubmit={handleCreate}
          className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
        >
          <div className="text-sm font-medium">Create New Project</div>
          {error && (
            <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-xs text-red-600 dark:text-red-300">
              {error}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Project name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              type="text"
              placeholder="Short description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {createMutation.isPending ? 'Creating...' : 'Create Project'}
          </button>
        </form>
      )}

      {isLoading ? (
        <div className="text-sm text-slate-500">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-500">
          No projects yet in {activeOrg?.name}.
        </div>
      ) : (
        <div className="grid gap-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">{project.name}</h3>
                  <span className="px-2 py-0.5 text-[11px] rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-medium">
                    {project.status}
                  </span>
                </div>
                {project.description && (
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    {project.description}
                  </p>
                )}
              </div>
              {can('project:delete') && (
                <button
                  onClick={() => deleteMutation.mutate(project.id)}
                  className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                  title="Delete project"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
