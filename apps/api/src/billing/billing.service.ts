import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PLAN_CONFIGS, PlanTier } from '@saas/shared';
import Stripe from 'stripe';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private readonly stripe: Stripe | null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly auditLogs: AuditLogsService,
  ) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    this.stripe = secretKey ? new Stripe(secretKey) : null;
    if (!this.stripe) {
      this.logger.warn(
        'STRIPE_SECRET_KEY not set — running BillingModule in Demo Billing Mode',
      );
    }
  }

  isDemoMode(): boolean {
    return !this.stripe;
  }

  async getBillingSummary(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: { _count: { select: { memberships: true, projects: true } } },
    });
    if (!org) throw new NotFoundException('Organization not found');

    return {
      demoMode: this.isDemoMode(),
      planTier: org.planTier,
      subscriptionStatus: org.subscriptionStatus,
      currentPeriodEnd: org.currentPeriodEnd,
      plans: Object.values(PLAN_CONFIGS),
      usage: {
        members: org._count.memberships,
        projects: org._count.projects,
      },
    };
  }

  async createCheckout(
    organizationId: string,
    actorId: string,
    planTier: PlanTier,
  ) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!org) throw new NotFoundException('Organization not found');

    // Demo Billing Mode fallback when Stripe keys are not configured
    if (!this.stripe) {
      const updated = await this.prisma.organization.update({
        where: { id: organizationId },
        data: {
          planTier,
          subscriptionStatus: 'active',
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      await this.auditLogs.log({
        organizationId,
        actorId,
        action: 'billing.plan_changed_demo',
        target: planTier,
      });

      return {
        demoMode: true,
        url: null,
        organization: updated,
      };
    }

    if (planTier === 'FREE') {
      throw new BadRequestException(
        'Use the Customer Portal to downgrade to the Free plan',
      );
    }

    const priceId =
      planTier === 'PRO'
        ? this.configService.get<string>('STRIPE_PRICE_PRO_MONTHLY')
        : this.configService.get<string>('STRIPE_PRICE_ENTERPRISE_MONTHLY');

    if (!priceId) {
      throw new BadRequestException(
        `Stripe price ID for ${planTier} is not configured`,
      );
    }

    const origin =
      this.configService.get<string>('CORS_ORIGIN') || 'http://localhost:5173';

    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: org.stripeCustomerId || undefined,
      line_items: [{ price: priceId, quantity: 1 }],
      metadata: { organizationId, planTier },
      success_url: `${origin}/dashboard/billing?success=true`,
      cancel_url: `${origin}/dashboard/billing?canceled=true`,
    });

    return { demoMode: false, url: session.url };
  }

  async createPortal(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!org) throw new NotFoundException('Organization not found');

    if (!this.stripe) {
      return {
        demoMode: true,
        url: null,
        message: 'Demo Billing Mode active — manage plans directly in UI.',
      };
    }

    if (!org.stripeCustomerId) {
      throw new BadRequestException('No Stripe customer linked to this workspace');
    }

    const origin =
      this.configService.get<string>('CORS_ORIGIN') || 'http://localhost:5173';

    const portal = await this.stripe.billingPortal.sessions.create({
      customer: org.stripeCustomerId,
      return_url: `${origin}/dashboard/billing`,
    });

    return { demoMode: false, url: portal.url };
  }

  async handleWebhook(signature: string | undefined, rawBody: Buffer) {
    if (!this.stripe) {
      return { received: true, demoMode: true };
    }

    const webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
    );
    if (!webhookSecret || !signature) {
      throw new BadRequestException('Missing Stripe webhook signature or secret');
    }

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret,
      );
    } catch (err) {
      throw new BadRequestException(
        `Webhook signature verification failed: ${(err as Error).message}`,
      );
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orgId = session.metadata?.organizationId;
        const planTier = (session.metadata?.planTier as PlanTier) || 'PRO';
        if (orgId) {
          await this.prisma.organization.update({
            where: { id: orgId },
            data: {
              planTier,
              stripeCustomerId: session.customer as string,
              stripeSubscriptionId: session.subscription as string,
              subscriptionStatus: 'active',
            },
          });
          await this.auditLogs.log({
            organizationId: orgId,
            action: 'billing.subscription_activated',
            target: planTier,
          });
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const org = await this.prisma.organization.findFirst({
          where: { stripeSubscriptionId: subscription.id },
        });
        if (org) {
          await this.prisma.organization.update({
            where: { id: org.id },
            data: {
              planTier: 'FREE',
              subscriptionStatus: 'canceled',
              stripeSubscriptionId: null,
            },
          });
          await this.auditLogs.log({
            organizationId: org.id,
            action: 'billing.subscription_canceled',
            target: 'FREE',
          });
        }
        break;
      }
      default:
        break;
    }

    return { received: true };
  }
}
