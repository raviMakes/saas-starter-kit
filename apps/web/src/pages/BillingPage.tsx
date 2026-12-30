import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Sparkles } from 'lucide-react';
import { PlanConfig, PlanTier } from '@saas/shared';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface BillingSummary {
  demoMode: boolean;
  planTier: PlanTier;
  subscriptionStatus: string | null;
  plans: PlanConfig[];
  usage: { members: number; projects: number };
}

export function BillingPage() {
  const { activeOrg, can, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['billing', activeOrg?.id],
    queryFn: () => api.get<BillingSummary>('/billing'),
    enabled: Boolean(activeOrg?.id),
  });

  const checkoutMutation = useMutation({
    mutationFn: (planTier: PlanTier) =>
      api.post<{ demoMode: boolean; url: string | null }>('/billing/checkout', {
        planTier,
      }),
    onSuccess: async (res) => {
      if (res.url) {
        window.location.href = res.url;
        return;
      }
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['billing', activeOrg?.id] });
      queryClient.invalidateQueries({ queryKey: ['org-current', activeOrg?.id] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Billing & Plans</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage subscription tier and usage limits for {activeOrg?.name}.
          </p>
        </div>
        {data?.demoMode && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
            <Sparkles className="w-3.5 h-3.5" />
            Demo Billing Mode (Instant Plan Switching)
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="text-sm text-slate-500">Loading billing...</div>
      ) : (
        <div className="grid md:grid-cols-3 gap-5">
          {data?.plans.map((plan) => {
            const isCurrent = data.planTier === plan.tier;
            return (
              <div
                key={plan.tier}
                className={`p-6 rounded-2xl border flex flex-col justify-between bg-white dark:bg-slate-900 ${
                  isCurrent
                    ? 'border-brand-600 ring-2 ring-brand-600/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold">{plan.name}</h3>
                    {isCurrent && (
                      <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-200">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {plan.description}
                  </p>
                  <div className="text-3xl font-bold">
                    ${plan.monthlyPriceUsd}
                    <span className="text-sm font-normal text-slate-400">/mo</span>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  {can('billing:manage') ? (
                    <button
                      disabled={isCurrent || checkoutMutation.isPending}
                      onClick={() => checkoutMutation.mutate(plan.tier)}
                      className={`w-full py-2.5 rounded-lg text-sm font-medium transition ${
                        isCurrent
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default'
                          : 'bg-brand-600 hover:bg-brand-700 text-white'
                      }`}
                    >
                      {isCurrent ? 'Active Plan' : `Switch to ${plan.name}`}
                    </button>
                  ) : (
                    <div className="text-xs text-center text-slate-400">
                      Only Owners can manage billing
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
