import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function SettingsPage() {
  const { activeOrg, can, refreshUser } = useAuth();
  const [name, setName] = useState(activeOrg?.name ?? '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setName(activeOrg?.name ?? '');
  }, [activeOrg?.id, activeOrg?.name]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.patch('/organizations/current', { name: name.trim() });
    await refreshUser();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold">Workspace Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Update organization profile for {activeOrg?.name}.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
      >
        <div>
          <label className="block text-sm font-medium mb-1">Workspace Name</label>
          <input
            type="text"
            disabled={!can('org:update')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Workspace Slug</label>
          <input
            type="text"
            disabled
            value={activeOrg?.slug ?? ''}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm text-slate-500"
          />
        </div>
        {can('org:update') && (
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium"
          >
            {saved ? 'Saved!' : 'Save Changes'}
          </button>
        )}
      </form>
    </div>
  );
}
