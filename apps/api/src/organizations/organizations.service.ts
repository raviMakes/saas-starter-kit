import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CreateOrganizationInput,
  getPlanConfig,
  PlanTier,
  UpdateOrganizationInput,
} from '@saas/shared';
import * as crypto from 'crypto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private slugify(name: string): string {
    const base = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 36);
    const suffix = crypto.randomBytes(2).toString('hex');
    return `${base || 'org'}-${suffix}`;
  }

  async create(userId: string, input: CreateOrganizationInput) {
    const slug = input.slug?.trim() || this.slugify(input.name);
    const existing = await this.prisma.organization.findUnique({
      where: { slug },
    });
    if (existing) {
      throw new ConflictException('Organization slug is already taken');
    }

    const org = await this.prisma.$transaction(async (tx) => {
      const created = await tx.organization.create({
        data: {
          name: input.name.trim(),
          slug,
          planTier: 'FREE',
        },
      });
      await tx.membership.create({
        data: {
          userId,
          organizationId: created.id,
          role: 'OWNER',
        },
      });
      return created;
    });

    await this.auditLogs.log({
      organizationId: org.id,
      actorId: userId,
      action: 'organization.created',
      target: org.name,
    });

    return org;
  }

  async getCurrent(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        _count: {
          select: { memberships: true, projects: true, invitations: true },
        },
      },
    });
    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    const plan = getPlanConfig(org.planTier as PlanTier);

    return {
      ...org,
      plan,
      usage: {
        members: org._count.memberships,
        projects: org._count.projects,
      },
    };
  }

  async update(
    organizationId: string,
    actorId: string,
    input: UpdateOrganizationInput,
  ) {
    const updated = await this.prisma.organization.update({
      where: { id: organizationId },
      data: { name: input.name.trim() },
    });

    await this.auditLogs.log({
      organizationId,
      actorId,
      action: 'organization.updated',
      target: updated.name,
    });

    return updated;
  }

  async remove(organizationId: string) {
    await this.prisma.organization.delete({
      where: { id: organizationId },
    });
    return { deleted: true };
  }
}
