import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';

import { PrismaModule } from './common/prisma/prisma.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { HealthController } from './common/health.controller';

import { AuthModule } from './auth/auth.module';
import { SetupModule } from './setup/setup.module';
import { UsersModule } from './users/users.module';
import { ProjectsModule } from './projects/projects.module';
import { PersonnelModule } from './personnel/personnel.module';
import { KmzModule } from './kmz/kmz.module';
import { SchedulesModule } from './schedules/schedules.module';
import { ProductionModule } from './production/production.module';
import { TimesheetsModule } from './timesheets/timesheets.module';
import { ReportsModule } from './reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    SetupModule,
    UsersModule,
    ProjectsModule,
    PersonnelModule,
    KmzModule,
    SchedulesModule,
    ProductionModule,
    TimesheetsModule,
    ReportsModule,
  ],
  controllers: [HealthController],
  providers: [
    // JWT guard runs on every route; routes opt-out via @Public().
    { provide: APP_GUARD,  useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
