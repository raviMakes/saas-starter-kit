export const PLAN_TIERS = ['FREE', 'PRO', 'ENTERPRISE'] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export interface PlanConfig {
  tier: PlanTier;
  name: string;
  description: string;
  monthlyPriceUsd: number;
  maxMembers: number; // -1 for unlimited
  maxProjects: number; // -1 for unlimited
  features: string[];
}

export const PLAN_CONFIGS: Record<PlanTier, PlanConfig> = {
  FREE: {
    tier: 'FREE',
    name: 'Free',
    description: 'For side projects and small teams getting started.',
    monthlyPriceUsd: 0,
    maxMembers: 3,
    maxProjects: 2,
    features: [
      'Up to 3 team members',
      'Up to 2 workspace projects',
      'Role-based access control',
      'Community support',
    ],
  },
  PRO: {
    tier: 'PRO',
    name: 'Pro',
    description: 'For growing teams needing higher limits and audit logs.',
    monthlyPriceUsd: 29,
    maxMembers: 15,
    maxProjects: 25,
    features: [
      'Up to 15 team members',
      'Up to 25 workspace projects',
      'Full security audit logs',
      'Priority email support',
    ],
  },
  ENTERPRISE: {
    tier: 'ENTERPRISE',
    name: 'Enterprise',
    description: 'Unlimited scale with dedicated support and custom SLA.',
    monthlyPriceUsd: 99,
    maxMembers: -1,
    maxProjects: -1,
    features: [
      'Unlimited team members',
      'Unlimited workspace projects',
      'Full security audit logs',
      'Dedicated SLA & onboarding',
    ],
  },
};

export function getPlanConfig(tier: PlanTier): PlanConfig {
  return PLAN_CONFIGS[tier] ?? PLAN_CONFIGS.FREE;
}

export function isWithinLimit(currentCount: number, limit: number): boolean {
  if (limit === -1) return true;
  return currentCount < limit;
}
