import { describe, expect, it } from 'vitest';
import { canManageRole, hasPermission, isWithinLimit } from '@saas/shared';

describe('Shared RBAC & Plan Limits', () => {
  it('enforces role permissions accurately', () => {
    expect(hasPermission('OWNER', 'org:delete')).toBe(true);
    expect(hasPermission('ADMIN', 'team:invite')).toBe(true);
    expect(hasPermission('ADMIN', 'billing:manage')).toBe(false);
    expect(hasPermission('MEMBER', 'project:create')).toBe(true);
    expect(hasPermission('VIEWER', 'project:create')).toBe(false);
  });

  it('enforces role management hierarchy', () => {
    expect(canManageRole('OWNER', 'ADMIN')).toBe(true);
    expect(canManageRole('ADMIN', 'MEMBER')).toBe(true);
    expect(canManageRole('ADMIN', 'OWNER')).toBe(false);
    expect(canManageRole('MEMBER', 'VIEWER')).toBe(false);
  });

  it('checks plan limits including unlimited (-1)', () => {
    expect(isWithinLimit(2, 3)).toBe(true);
    expect(isWithinLimit(3, 3)).toBe(false);
    expect(isWithinLimit(1000, -1)).toBe(true);
  });
});
