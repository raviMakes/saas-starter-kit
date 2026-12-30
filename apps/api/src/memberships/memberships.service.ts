import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  canManageRole,
  getPlanConfig,
  InviteMemberInput,
  isWithinLimit,
  PlanTier,
  Role,
  UpdateMemberRoleInput,
} from '@saas/shared';
import * as crypto from 'crypto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MembershipsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async listTeam(organizationId: string) {
    const [members, invitations] = await Promise.all([
      this.prisma.membership.findMany({
        where: { organizationId },
        include: {
          user: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.invitation.findMany({
        where: {
          organizationId,
          acceptedAt: null,
          expiresAt: { gt: new Date() },
        },
        include: {
          invitedBy: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { members, invitations };
  }

  async invite(
    organizationId: string,
    actorId: string,
    actorRole: Role,
    input: InviteMemberInput,
  ) {
    if (!canManageRole(actorRole, input.role)) {
      throw new ForbiddenException(
        `Your role (${actorRole}) cannot invite members with role ${input.role}`,
      );
    }

    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        _count: {
          select: {
            memberships: true,
            invitations: { where: { acceptedAt: null, expiresAt: { gt: new Date() } } },
          },
        },
      },
    });
    if (!org) throw new NotFoundException('Organization not found');

    const plan = getPlanConfig(org.planTier as PlanTier);
    const totalSeats = org._count.memberships + org._count.invitations;
    if (!isWithinLimit(totalSeats, plan.maxMembers)) {
      throw new ForbiddenException(
        `Member limit reached for ${plan.name} plan (max ${plan.maxMembers}). Upgrade to invite more members.`,
      );
    }

    const normalizedEmail = input.email.toLowerCase().trim();

    const existingMember = await this.prisma.membership.findFirst({
      where: {
        organizationId,
        user: { email: normalizedEmail },
      },
    });
    if (existingMember) {
      throw new ConflictException('User is already a member of this organization');
    }

    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await this.prisma.invitation.create({
      data: {
        email: normalizedEmail,
        organizationId,
        role: input.role,
        token,
        expiresAt,
        invitedById: actorId,
      },
    });

    await this.auditLogs.log({
      organizationId,
      actorId,
      action: 'member.invited',
      target: normalizedEmail,
      metadata: { role: input.role },
    });

    return invitation;
  }

  async revokeInvitation(
    organizationId: string,
    actorId: string,
    invitationId: string,
  ) {
    const existing = await this.prisma.invitation.findFirst({
      where: { id: invitationId, organizationId },
    });
    if (!existing) throw new NotFoundException('Invitation not found');

    await this.prisma.invitation.delete({ where: { id: invitationId } });

    await this.auditLogs.log({
      organizationId,
      actorId,
      action: 'invitation.revoked',
      target: existing.email,
    });

    return { deleted: true };
  }

  async acceptInvitation(token: string, userId: string, userEmail: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token },
      include: { organization: true },
    });

    if (!invitation || invitation.acceptedAt || invitation.expiresAt < new Date()) {
      throw new BadRequestException('Invitation is invalid or has expired');
    }

    if (invitation.email.toLowerCase() !== userEmail.toLowerCase()) {
      throw new ForbiddenException(
        `This invitation was sent to ${invitation.email}. Please sign in with that email.`,
      );
    }

    const existingMembership = await this.prisma.membership.findUnique({
      where: {
        userId_organizationId: {
          userId,
          organizationId: invitation.organizationId,
        },
      },
    });

    if (existingMembership) {
      await this.prisma.invitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      });
      return { organization: invitation.organization, membership: existingMembership };
    }

    const membership = await this.prisma.$transaction(async (tx) => {
      const created = await tx.membership.create({
        data: {
          userId,
          organizationId: invitation.organizationId,
          role: invitation.role,
        },
      });
      await tx.invitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      });
      return created;
    });

    await this.auditLogs.log({
      organizationId: invitation.organizationId,
      actorId: userId,
      action: 'member.joined',
      target: userEmail,
      metadata: { role: invitation.role },
    });

    return { organization: invitation.organization, membership };
  }

  async updateRole(
    organizationId: string,
    actorId: string,
    actorRole: Role,
    membershipId: string,
    input: UpdateMemberRoleInput,
  ) {
    const target = await this.prisma.membership.findFirst({
      where: { id: membershipId, organizationId },
      include: { user: { select: { email: true } } },
    });
    if (!target) throw new NotFoundException('Membership not found');

    if (!canManageRole(actorRole, target.role as Role)) {
      throw new ForbiddenException('You cannot modify this member');
    }
    if (!canManageRole(actorRole, input.role)) {
      throw new ForbiddenException(`You cannot assign role ${input.role}`);
    }

    if (target.role === 'OWNER' && input.role !== 'OWNER') {
      const ownerCount = await this.prisma.membership.count({
        where: { organizationId, role: 'OWNER' },
      });
      if (ownerCount <= 1) {
        throw new BadRequestException(
          'Cannot demote the last OWNER. Transfer ownership first.',
        );
      }
    }

    const updated = await this.prisma.membership.update({
      where: { id: membershipId },
      data: { role: input.role },
    });

    await this.auditLogs.log({
      organizationId,
      actorId,
      action: 'member.role_updated',
      target: target.user.email,
      metadata: { from: target.role, to: input.role },
    });

    return updated;
  }

  async removeMember(
    organizationId: string,
    actorId: string,
    actorRole: Role,
    membershipId: string,
  ) {
    const target = await this.prisma.membership.findFirst({
      where: { id: membershipId, organizationId },
      include: { user: { select: { email: true } } },
    });
    if (!target) throw new NotFoundException('Membership not found');

    if (!canManageRole(actorRole, target.role as Role)) {
      throw new ForbiddenException('You cannot remove this member');
    }

    if (target.role === 'OWNER') {
      const ownerCount = await this.prisma.membership.count({
        where: { organizationId, role: 'OWNER' },
      });
      if (ownerCount <= 1) {
        throw new BadRequestException('Cannot remove the last OWNER');
      }
    }

    await this.prisma.membership.delete({ where: { id: membershipId } });

    await this.auditLogs.log({
      organizationId,
      actorId,
      action: 'member.removed',
      target: target.user.email,
    });

    return { deleted: true };
  }
}
