import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Prisma');

  async onModuleInit() {
    // Non-fatal: if the DB isn't reachable at boot (early dev before the
    // database is created), the server still starts. Errors surface on
    // first actual query — endpoints that catch them (e.g. /setup/status)
    // can degrade gracefully.
    try {
      await this.$connect();
    } catch (e) {
      this.logger.warn(`DB not reachable at boot: ${(e as Error).message}`);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
