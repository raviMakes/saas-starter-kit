import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { hasPermission, Permission, Role } from '@saas/shared';
import { PERMISSION_KEY } from '../decorators/auth.decorators';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermission = this.reflector.getAllAndOverride<Permission>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermission) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const tenant = request.tenant as { role?: Role } | undefined;

    if (!tenant?.role) {
      throw new ForbiddenException('Tenant context missing for RBAC check');
    }

    if (!hasPermission(tenant.role, requiredPermission)) {
      throw new ForbiddenException(
        `Insufficient permissions: requires ${requiredPermission}`,
      );
    }

    return true;
  }
}
