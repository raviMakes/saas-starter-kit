import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RbacGuard } from './rbac.guard';

describe('RbacGuard', () => {
  const createContext = (role?: string) =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          tenant: role ? { role } : undefined,
        }),
      }),
    }) as any;

  it('allows request when no permission metadata is set', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RbacGuard(reflector);
    expect(guard.canActivate(createContext('VIEWER'))).toBe(true);
  });

  it('allows OWNER to manage billing', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue('billing:manage'),
    } as unknown as Reflector;
    const guard = new RbacGuard(reflector);
    expect(guard.canActivate(createContext('OWNER'))).toBe(true);
  });

  it('blocks MEMBER from managing billing', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue('billing:manage'),
    } as unknown as Reflector;
    const guard = new RbacGuard(reflector);
    expect(() => guard.canActivate(createContext('MEMBER'))).toThrow(
      ForbiddenException,
    );
  });

  it('blocks VIEWER from creating projects', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue('project:create'),
    } as unknown as Reflector;
    const guard = new RbacGuard(reflector);
    expect(() => guard.canActivate(createContext('VIEWER'))).toThrow(
      ForbiddenException,
    );
  });
});
