export const ROLES = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  'org:read',
  'org:update',
  'org:delete',
  'team:read',
  'team:invite',
  'team:update_role',
  'team:remove',
  'billing:read',
  'billing:manage',
  'project:read',
  'project:create',
  'project:update',
  'project:delete',
  'audit:read',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_HIERARCHY: Record<Role, number> = {
  OWNER: 4,
  ADMIN: 3,
  MEMBER: 2,
  VIEWER: 1,
};

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  OWNER: [...PERMISSIONS],
  ADMIN: [
    'org:read',
    'org:update',
    'team:read',
    'team:invite',
    'team:update_role',
    'team:remove',
    'billing:read',
    'project:read',
    'project:create',
    'project:update',
    'project:delete',
    'audit:read',
  ],
  MEMBER: [
    'org:read',
    'team:read',
    'project:read',
    'project:create',
    'project:update',
  ],
  VIEWER: [
    'org:read',
    'team:read',
    'project:read',
  ],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  const allowed = ROLE_PERMISSIONS[role];
  return allowed ? allowed.includes(permission) : false;
}

export function canManageRole(actorRole: Role, targetRole: Role): boolean {
  if (actorRole === 'OWNER') return true;
  if (actorRole === 'ADMIN') {
    return targetRole === 'MEMBER' || targetRole === 'VIEWER';
  }
  return false;
}
