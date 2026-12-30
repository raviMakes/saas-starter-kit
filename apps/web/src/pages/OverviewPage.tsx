import { useQuery } from '@tanstack/react-query';
import { CreditCard, FolderKanban, Shield, Users } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface OrgDetails {
  id: string;
  name: string;
  slug: string;
  planTier: string;
  plan: { maxMembers: number; maxProjects: number; name: string };
  usage: { members: number; projects: number };
}

export function OverviewPage() {
  const { activeOrg } = useAuth();

  const { data } = useQuery({
    queryKey: ['org-current', activeOrg?.id],
    queryFn: () => api.get<OrgDetails>('/organizations/current'),
    enabled: Boolean(activeOrg?.id),
  });

  const memberLimit =
    data?.plan.maxMembers === -1 ? 'Unlimited' : data?.plan.maxMembers ?? '—';
  const projectLimit =
    data?.plan.maxProjects === -1 ? 'Unlimited' : data?.plan.maxProjects ?? '—';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{activeOrg?.name} Overview</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Multi-tenant workspace summary and active RBAC permissions.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
            <span>Active Plan</span>
            <CreditCard className="w-4 h-4 text-brand-500" />
          </div>
          <div className="text-2xl font-bold">{data?.plan.name ?? activeOrg?.planTier}</div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
            <span>Your Role</span>
            <Shield className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold">{activeOrg?.role}</div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
            <span>Team Members</span>
            <Users className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-bold">
            {data?.usage.members ?? 0}{' '}
            <span className="text-sm font-normal text-slate-400">/ {memberLimit}</span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
            <span>Projects</span>
            <FolderKanban className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold">
            {data?.usage.projects ?? 0}{' '}
            <span className="text-sm font-normal text-slate-400">/ {projectLimit}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
