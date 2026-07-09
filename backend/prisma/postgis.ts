// Run after `prisma migrate dev` to create indexes Prisma can't manage on
// the Unsupported() geometry column.
import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  try {
    await prisma.$executeRawUnsafe(
      'CREATE INDEX IF NOT EXISTS "MapFeature_geom_gist_idx" ON "MapFeature" USING GIST ("geom");',
    );
    console.log('GiST index ensured on MapFeature.geom');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
