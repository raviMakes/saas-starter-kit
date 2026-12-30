import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import {
  InviteMemberInput,
  inviteMemberSchema,
  UpdateMemberRoleInput,
  updateMemberRoleSchema,
} from '@saas/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AuthenticatedUser,
  CurrentTenant,
  CurrentUser,
  RequirePermission,
  TenantContext,
} from '../common/decorators/auth.decorators';
import { RbacGuard } from '../common/guards/rbac.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { MembershipsService } from './memberships.service';

@ApiTags('Team & Memberships')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('team')
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Get()
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(TenantGuard, RbacGuard)
  @RequirePermission('team:read')
  listTeam(@CurrentTenant() tenant: TenantContext) {
    return this.membershipsService.listTeam(tenant.organizationId);
  }

  @Post('invitations')
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(TenantGuard, RbacGuard)
  @RequirePermission('team:invite')
  invite(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(inviteMemberSchema)) body: InviteMemberInput,
  ) {
    return this.membershipsService.invite(
      tenant.organizationId,
      user.userId,
      tenant.role,
      body,
    );
  }

  @Delete('invitations/:id')
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(TenantGuard, RbacGuard)
  @RequirePermission('team:invite')
  revokeInvitation(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.membershipsService.revokeInvitation(
      tenant.organizationId,
      user.userId,
      id,
    );
  }

  @Post('invitations/:token/accept')
  acceptInvitation(
    @Param('token') token: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.membershipsService.acceptInvitation(
      token,
      user.userId,
      user.email,
    );
  }

  @Patch('members/:id/role')
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(TenantGuard, RbacGuard)
  @RequirePermission('team:update_role')
  updateRole(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateMemberRoleSchema))
    body: UpdateMemberRoleInput,
  ) {
    return this.membershipsService.updateRole(
      tenant.organizationId,
      user.userId,
      tenant.role,
      id,
      body,
    );
  }

  @Delete('members/:id')
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(TenantGuard, RbacGuard)
  @RequirePermission('team:remove')
  removeMember(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.membershipsService.removeMember(
      tenant.organizationId,
      user.userId,
      tenant.role,
      id,
    );
  }
}
