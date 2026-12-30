import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as { userId: string } | undefined;

    if (!user?.userId) {
      throw new ForbiddenException('Authentication required');
    }

    const orgIdHeader = request.headers['x-organization-id'];
    const orgId =
      (typeof orgIdHeader === 'string' && orgIdHeader.trim()) ||
      request.params?.orgId;

    if (!orgId) {
      throw new BadRequestException(
        'Active organization is required (x-organization-id header)',
      );
    }

    const membership = await this.prisma.membership.findUnique({
      where: {
        userId_organizationId: {
          userId: user.userId,
          organizationId: orgId,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have access to this organization',
      );
    }

    request.tenant = {
      organizationId: membership.organizationId,
      membershipId: membership.id,
      role: membership.role,
    };

    return true;
  }
}
