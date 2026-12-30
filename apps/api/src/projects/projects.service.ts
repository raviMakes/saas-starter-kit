import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CreateProjectInput,
  getPlanConfig,
  isWithinLimit,
  PlanTier,
  UpdateProjectInput,
} from '@saas/shared';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async list(organizationId: string) {
    return this.prisma.project.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(
    organizationId: string,
    actorId: string,
    input: CreateProjectInput,
  ) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: { _count: { select: { projects: true } } },
    });
    if (!org) throw new NotFoundException('Organization not found');

    const plan = getPlanConfig(org.planTier as PlanTier);
    if (!isWithinLimit(org._count.projects, plan.maxProjects)) {
      throw new ForbiddenException(
        `Project limit reached for ${plan.name} plan (max ${plan.maxProjects}). Upgrade to add more projects.`,
      );
    }

    const project = await this.prisma.project.create({
      data: {
        name: input.name.trim(),
        description: input.description?.trim(),
        status: input.status ?? 'ACTIVE',
        organizationId,
      },
    });

    await this.auditLogs.log({
      organizationId,
      actorId,
      action: 'project.created',
      target: project.name,
    });

    return project;
  }

  async update(
    organizationId: string,
    actorId: string,
    projectId: string,
    input: UpdateProjectInput,
  ) {
    const existing = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Project not found in this organization');
    }

    const updated = await this.prisma.project.update({
      where: { id: projectId },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description.trim() }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
    });

    await this.auditLogs.log({
      organizationId,
      actorId,
      action: 'project.updated',
      target: updated.name,
    });

    return updated;
  }

  async remove(organizationId: string, actorId: string, projectId: string) {
    const existing = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Project not found in this organization');
    }

    await this.prisma.project.delete({ where: { id: projectId } });

    await this.auditLogs.log({
      organizationId,
      actorId,
      action: 'project.deleted',
      target: existing.name,
    });

    return { deleted: true };
  }
}
