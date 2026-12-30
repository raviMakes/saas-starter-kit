import React, { createContext, useContext, useEffect, useState } from 'react';
import { hasPermission, Permission, PlanTier, Role } from '@saas/shared';
import { api, getActiveOrgId, setAccessToken, setActiveOrgId } from '../api/client';

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  planTier: PlanTier;
  subscriptionStatus: string | null;
  role: Role;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  organizations: OrganizationSummary[];
}

interface AuthContextValue {
  user: UserProfile | null;
  activeOrg: OrganizationSummary | null;
  loading: boolean;
  switchOrg: (orgId: string) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    organizationName?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeOrgId, setActiveOrgState] = useState<string | null>(getActiveOrgId());
  const [loading, setLoading] = useState(true);

  const syncOrg = (profile: UserProfile | null) => {
    if (!profile || profile.organizations.length === 0) {
      setActiveOrgId(null);
      setActiveOrgState(null);
      return;
    }
    const stored = getActiveOrgId();
    const valid = profile.organizations.find((o) => o.id === stored);
    const chosen = valid ? valid.id : profile.organizations[0].id;
    setActiveOrgId(chosen);
    setActiveOrgState(chosen);
  };

  const refreshUser = async () => {
    try {
      const profile = await api.get<UserProfile>('/auth/me');
      setUser(profile);
      syncOrg(profile);
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const data = await api.post<{ accessToken: string; user: UserProfile }>(
          '/auth/refresh',
        );
        setAccessToken(data.accessToken);
        setUser(data.user);
        syncOrg(data.user);
      } catch {
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await api.post<{ accessToken: string; user: UserProfile }>(
      '/auth/login',
      { email, password },
    );
    setAccessToken(data.accessToken);
    setUser(data.user);
    syncOrg(data.user);
  };

  const register = async (input: {
    name: string;
    email: string;
    password: string;
    organizationName?: string;
  }) => {
    const data = await api.post<{ accessToken: string; user: UserProfile }>(
      '/auth/register',
      input,
    );
    setAccessToken(data.accessToken);
    setUser(data.user);
    syncOrg(data.user);
  };

  const logout = async () => {
    await api.post('/auth/logout');
    setAccessToken(null);
    setUser(null);
    setActiveOrgId(null);
    setActiveOrgState(null);
  };

  const switchOrg = (orgId: string) => {
    setActiveOrgId(orgId);
    setActiveOrgState(orgId);
  };

  const activeOrg =
    user?.organizations.find((o) => o.id === activeOrgId) ??
    user?.organizations[0] ??
    null;

  const can = (permission: Permission) => {
    if (!activeOrg) return false;
    return hasPermission(activeOrg.role, permission);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        activeOrg,
        loading,
        switchOrg,
        login,
        register,
        logout,
        refreshUser,
        can,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
