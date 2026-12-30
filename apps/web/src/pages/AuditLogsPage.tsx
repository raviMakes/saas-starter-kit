import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface AuditLogEntry {
  id: string;
  action: string;
  target: string | null;
  createdAt: string;
  actor: { name: string; email: string } | null;
}

export function AuditLogsPage() {
  const { activeOrg } = useAuth();

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['audit-logs', activeOrg?.id],
    queryFn: () => api.get<AuditLogEntry[]>('/audit-logs'),
    enabled: Boolean(activeOrg?.id),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Security Audit Logs</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Chronological activity trail for {activeOrg?.name}.
        </p>
      </div>

      {isLoading ? (
        <div className="text-sm text-slate-500">Loading audit logs...</div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {logs.map((log) => (
              <div
                key={log.id}
                className="px-4 py-3 flex items-center justify-between gap-4 text-sm"
              >
                <div>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 mr-2">
                    {log.action}
                  </span>
                  {log.target && <span className="font-medium">{log.target}</span>}
                  <div className="text-xs text-slate-500 mt-0.5">
                    by {log.actor ? `${log.actor.name} (${log.actor.email})` : 'System'}
                  </div>
                </div>
                <div className="text-xs text-slate-400 shrink-0">
                  {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
