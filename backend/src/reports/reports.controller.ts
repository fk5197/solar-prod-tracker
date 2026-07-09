import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';
import { ProjectRoles } from '../common/decorators/project-roles.decorator';

@UseGuards(ProjectRoleGuard)
@ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
@Controller('projects/:projectId/reports')
export class ReportsController {
  constructor(private readonly svc: ReportsService) {}

  @Get('summary')
  summary(@Param('projectId') projectId: string) {
    return this.svc.projectSummary(projectId);
  }

  @Get('hours-by-activity')
  hours(
    @Param('projectId') projectId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.svc.hoursByActivity(projectId, from, to);
  }

  @Get('productivity')
  productivity(@Param('projectId') projectId: string) {
    return this.svc.productivityByAttribute(projectId);
  }
}
