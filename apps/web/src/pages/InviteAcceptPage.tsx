import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function InviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const { user, refreshUser, switchOrg } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'idle' | 'accepting' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !token) return;
    (async () => {
      setStatus('accepting');
      try {
        const res = await api.post<{ organization: { id: string } }>(
          `/team/invitations/${token}/accept`,
        );
        await refreshUser();
        switchOrg(res.organization.id);
        navigate('/dashboard/team');
      } catch (err) {
        setStatus('error');
        setError(err instanceof ApiError ? err.message : 'Failed to accept invitation');
      }
    })();
  }, [user, token]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4">
          <h1 className="text-xl font-bold">Workspace Invitation</h1>
          <p className="text-sm text-slate-500">
            Please sign in or register with the invited email address to join this workspace.
          </p>
          <div className="flex gap-3 justify-center">
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium"
            >
              Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-center space-y-3">
        {status === 'error' ? (
          <>
            <h1 className="text-xl font-bold text-red-600">Invitation Error</h1>
            <p className="text-sm text-slate-500">{error}</p>
            <Link to="/dashboard" className="inline-block text-sm text-brand-600 hover:underline">
              Back to Dashboard
            </Link>
          </>
        ) : (
          <p className="text-sm text-slate-500">Accepting workspace invitation...</p>
        )}
      </div>
    </div>
  );
}
