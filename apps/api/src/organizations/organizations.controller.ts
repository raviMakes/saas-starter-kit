import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import {
  CreateOrganizationInput,
  createOrganizationSchema,
  UpdateOrganizationInput,
  updateOrganizationSchema,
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
import { OrganizationsService } from './organizations.service';

@ApiTags('Organizations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createOrganizationSchema))
    body: CreateOrganizationInput,
  ) {
    return this.organizationsService.create(user.userId, body);
  }

  @Get('current')
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(TenantGuard, RbacGuard)
  @RequirePermission('org:read')
  getCurrent(@CurrentTenant() tenant: TenantContext) {
    return this.organizationsService.getCurrent(tenant.organizationId);
  }

  @Patch('current')
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(TenantGuard, RbacGuard)
  @RequirePermission('org:update')
  updateCurrent(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateOrganizationSchema))
    body: UpdateOrganizationInput,
  ) {
    return this.organizationsService.update(
      tenant.organizationId,
      user.userId,
      body,
    );
  }

  @Delete('current')
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(TenantGuard, RbacGuard)
  @RequirePermission('org:delete')
  removeCurrent(@CurrentTenant() tenant: TenantContext) {
    return this.organizationsService.remove(tenant.organizationId);
  }
}
