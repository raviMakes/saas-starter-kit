import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { TenantGuard } from './tenant.guard';

describe('TenantGuard', () => {
  const createContext = (userId?: string, orgHeader?: string) => {
    const request: any = {
      user: userId ? { userId } : undefined,
      headers: orgHeader ? { 'x-organization-id': orgHeader } : {},
      params: {},
    };
    return {
      request,
      ctx: {
        switchToHttp: () => ({
          getRequest: () => request,
        }),
      } as any,
    };
  };

  it('throws BadRequestException when x-organization-id is missing', async () => {
    const prisma = { membership: { findUnique: jest.fn() } } as any;
    const guard = new TenantGuard(prisma);
    const { ctx } = createContext('user-1');

    await expect(guard.canActivate(ctx)).rejects.toThrow(BadRequestException);
  });

  it('throws ForbiddenException when user is not a member of the organization', async () => {
    const prisma = {
      membership: { findUnique: jest.fn().mockResolvedValue(null) },
    } as any;
    const guard = new TenantGuard(prisma);
    const { ctx } = createContext('user-1', 'org-99');

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('attaches tenant context when membership exists', async () => {
    const prisma = {
      membership: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'mem-1',
          organizationId: 'org-1',
          role: 'ADMIN',
        }),
      },
    } as any;
    const guard = new TenantGuard(prisma);
    const { ctx, request } = createContext('user-1', 'org-1');

    const allowed = await guard.canActivate(ctx);
    expect(allowed).toBe(true);
    expect(request.tenant).toEqual({
      organizationId: 'org-1',
      membershipId: 'mem-1',
      role: 'ADMIN',
    });
  });
});
