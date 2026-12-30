import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Post,
  RawBodyRequest,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CheckoutInput, checkoutSchema } from '@saas/shared';
import { Request } from 'express';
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
import { BillingService } from './billing.service';

@ApiTags('Billing')
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get()
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @RequirePermission('billing:read')
  getBilling(@CurrentTenant() tenant: TenantContext) {
    return this.billingService.getBillingSummary(tenant.organizationId);
  }

  @Post('checkout')
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @RequirePermission('billing:manage')
  createCheckout(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(checkoutSchema)) body: CheckoutInput,
  ) {
    return this.billingService.createCheckout(
      tenant.organizationId,
      user.userId,
      body.planTier,
    );
  }

  @Post('portal')
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-organization-id', required: true })
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @RequirePermission('billing:manage')
  createPortal(@CurrentTenant() tenant: TenantContext) {
    return this.billingService.createPortal(tenant.organizationId);
  }

  @Post('webhook')
  webhook(
    @Headers('stripe-signature') signature: string | undefined,
    @Req() req: RawBodyRequest<Request>,
  ) {
    if (!req.rawBody) {
      throw new BadRequestException('Raw body missing for Stripe webhook');
    }
    return this.billingService.handleWebhook(signature, req.rawBody);
  }
}
