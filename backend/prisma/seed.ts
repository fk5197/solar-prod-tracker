import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Per-project role codes the ProjectRoleGuard matches on.
const SYSTEM_ROLES = [
  { code: 'ADMIN',      name: 'Project Admin' },
  { code: 'PM',         name: 'Project Manager' },
  { code: 'SUPERVISOR', name: 'Supervisor' },
  { code: 'FIELD',      name: 'Field' },
  { code: 'VIEWER',     name: 'Viewer' },
];

async function main() {
  // 1. Roles
  for (const r of SYSTEM_ROLES) {
    await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, isSystem: true },
      create: { code: r.code, name: r.name, isSystem: true },
    });
  }

  // 2. Global admin
  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com';
  const pw = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe!123';
  const passwordHash = await bcrypt.hash(pw, 10);
  const admin = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, isGlobalAdmin: true, isActive: true },
    create: {
      email,
      passwordHash,
      firstName: 'Site',
      lastName: 'Admin',
      isGlobalAdmin: true,
    },
  });
  console.log(`Global admin: ${admin.email} / ${pw}`);

  // 3. Sample project + category + attributes
  const project = await prisma.project.upsert({
    where: { code: 'DEMO-01' },
    update: {},
    create: {
      code: 'DEMO-01',
      name: 'Demo Solar Site',
      description: 'Sample project for local development',
      timezone: 'America/Los_Angeles',
    },
  });

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { code: 'ADMIN' } });
  await prisma.projectMembership.upsert({
    where: { userId_projectId: { userId: admin.id, projectId: project.id } },
    update: { roleId: adminRole.id },
    create: { userId: admin.id, projectId: project.id, roleId: adminRole.id },
  });

  const categories = [
    { code: 'CIVIL',   name: 'Civil',           attrs: [
      { code: 'GRADING', name: 'Acres graded',  unit: 'ac', budgetedQty: 120 },
    ]},
    { code: 'PILES',   name: 'Pile driving',    attrs: [
      { code: 'INSTALLED', name: 'Piles installed', unit: 'ea', budgetedQty: 12000 },
    ]},
    { code: 'RACK',    name: 'Racking',         attrs: [
      { code: 'TABLES_INSTALLED', name: 'Tables installed', unit: 'ea', budgetedQty: 2400 },
    ]},
    { code: 'MODULES', name: 'Module install',  attrs: [
      { code: 'MODS_INSTALLED', name: 'Modules installed', unit: 'ea', budgetedQty: 60000 },
    ]},
  ];

  for (const c of categories) {
    const cat = await prisma.workCategory.upsert({
      where: { projectId_code: { projectId: project.id, code: c.code } },
      update: { name: c.name },
      create: { projectId: project.id, code: c.code, name: c.name },
    });
    for (const a of c.attrs) {
      await prisma.attributeDefinition.upsert({
        where: { categoryId_code: { categoryId: cat.id, code: a.code } },
        update: { name: a.name, defaultUnit: a.unit, budgetedQty: a.budgetedQty },
        create: {
          categoryId: cat.id,
          code: a.code,
          name: a.name,
          defaultUnit: a.unit,
          budgetedQty: a.budgetedQty,
        },
      });
    }
  }

  console.log(`Project "${project.name}" seeded with ${categories.length} categories.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
