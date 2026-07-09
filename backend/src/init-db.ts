// Boot-time idempotent setup. Runs before the Nest app starts, on every deploy.
// 1. Ensure PostGIS + pgcrypto extensions (Prisma extensions block usually handles
//    PostGIS, but not pgcrypto — and being explicit here is cheap insurance).
// 2. Ensure GiST index on MapFeature.geom (Prisma can't manage indexes on
//    Unsupported() columns).
// 3. Upsert system roles.
// 4. If SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD are set and no global admin exists,
//    create one. Skipped silently otherwise — never overwrites an existing admin.

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const SYSTEM_ROLES = [
  { code: 'ADMIN',      name: 'Project Admin' },
  { code: 'PM',         name: 'Project Manager' },
  { code: 'SUPERVISOR', name: 'Supervisor' },
  { code: 'FIELD',      name: 'Field' },
  { code: 'VIEWER',     name: 'Viewer' },
];

export async function initDb(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS postgis');
    await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
    await prisma.$executeRawUnsafe(
      'CREATE INDEX IF NOT EXISTS "MapFeature_geom_gist_idx" ON "MapFeature" USING GIST ("geom")',
    );

    for (const r of SYSTEM_ROLES) {
      await prisma.role.upsert({
        where: { code: r.code },
        update: { name: r.name, isSystem: true },
        create: { code: r.code, name: r.name, isSystem: true },
      });
    }

    const adminEmail = process.env.SEED_ADMIN_EMAIL;
    const adminPw = process.env.SEED_ADMIN_PASSWORD;
    if (adminEmail && adminPw) {
      const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
      if (!existing) {
        const passwordHash = await bcrypt.hash(adminPw, 10);
        await prisma.user.create({
          data: {
            email: adminEmail,
            passwordHash,
            firstName: 'Site',
            lastName: 'Admin',
            isGlobalAdmin: true,
          },
        });
        console.log(`[init-db] created global admin ${adminEmail}`);
      }
    }

    console.log('[init-db] done');
  } finally {
    await prisma.$disconnect();
  }
}

// Allow running standalone via `node dist/init-db.js`.
if (require.main === module) {
  initDb().catch((e) => {
    console.error('[init-db] failed:', e);
    process.exit(1);
  });
}
