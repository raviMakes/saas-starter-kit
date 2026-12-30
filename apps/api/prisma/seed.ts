import { PrismaClient, PlanTier, Role, ProjectStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SaaS Starter Kit database...');

  const passwordHash = await bcrypt.hash('Password123!', 10);

  const owner = await prisma.user.upsert({
    where: { email: 'owner@acme.dev' },
    update: {},
    create: {
      email: 'owner@acme.dev',
      name: 'Ravi Sharma',
      passwordHash,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@acme.dev' },
    update: {},
    create: {
      email: 'admin@acme.dev',
      name: 'Elena Rostova',
      passwordHash,
    },
  });

  const member = await prisma.user.upsert({
    where: { email: 'member@acme.dev' },
    update: {},
    create: {
      email: 'member@acme.dev',
      name: 'Marcus Vance',
      passwordHash,
    },
  });

  const acme = await prisma.organization.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: {
      name: 'Acme Corp',
      slug: 'acme-corp',
      planTier: PlanTier.PRO,
      subscriptionStatus: 'active',
    },
  });

  const startupLab = await prisma.organization.upsert({
    where: { slug: 'startup-lab' },
    update: {},
    create: {
      name: 'Startup Lab',
      slug: 'startup-lab',
      planTier: PlanTier.FREE,
      subscriptionStatus: 'active',
    },
  });

  // Memberships for Acme Corp
  await prisma.membership.upsert({
    where: { userId_organizationId: { userId: owner.id, organizationId: acme.id } },
    update: { role: Role.OWNER },
    create: { userId: owner.id, organizationId: acme.id, role: Role.OWNER },
  });
  await prisma.membership.upsert({
    where: { userId_organizationId: { userId: admin.id, organizationId: acme.id } },
    update: { role: Role.ADMIN },
    create: { userId: admin.id, organizationId: acme.id, role: Role.ADMIN },
  });
  await prisma.membership.upsert({
    where: { userId_organizationId: { userId: member.id, organizationId: acme.id } },
    update: { role: Role.MEMBER },
    create: { userId: member.id, organizationId: acme.id, role: Role.MEMBER },
  });

  // Membership for Startup Lab
  await prisma.membership.upsert({
    where: { userId_organizationId: { userId: owner.id, organizationId: startupLab.id } },
    update: { role: Role.OWNER },
    create: { userId: owner.id, organizationId: startupLab.id, role: Role.OWNER },
  });

  // Sample Projects
  const existingProjects = await prisma.project.count({ where: { organizationId: acme.id } });
  if (existingProjects === 0) {
    await prisma.project.createMany({
      data: [
        {
          name: 'Customer Portal v2',
          description: 'Self-service billing and analytics dashboard for enterprise clients.',
          status: ProjectStatus.ACTIVE,
          organizationId: acme.id,
        },
        {
          name: 'API Gateway Migration',
          description: 'Zero-downtime migration to multi-region edge routing.',
          status: ProjectStatus.ACTIVE,
          organizationId: acme.id,
        },
        {
          name: 'MVP Launchpad',
          description: 'Initial prototype workspace for Startup Lab.',
          status: ProjectStatus.ACTIVE,
          organizationId: startupLab.id,
        },
      ],
    });
  }

  // Sample Audit Logs
  const existingLogs = await prisma.auditLog.count({ where: { organizationId: acme.id } });
  if (existingLogs === 0) {
    await prisma.auditLog.createMany({
      data: [
        {
          organizationId: acme.id,
          actorId: owner.id,
          action: 'organization.created',
          target: acme.name,
          metadata: { planTier: 'PRO' },
        },
        {
          organizationId: acme.id,
          actorId: owner.id,
          action: 'member.invited',
          target: 'admin@acme.dev',
          metadata: { role: 'ADMIN' },
        },
        {
          organizationId: acme.id,
          actorId: admin.id,
          action: 'project.created',
          target: 'Customer Portal v2',
        },
      ],
    });
  }

  console.log('Seed complete! Demo accounts:');
  console.log('  owner@acme.dev  / Password123! (OWNER of Acme Corp & Startup Lab)');
  console.log('  admin@acme.dev  / Password123! (ADMIN of Acme Corp)');
  console.log('  member@acme.dev / Password123! (MEMBER of Acme Corp)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
