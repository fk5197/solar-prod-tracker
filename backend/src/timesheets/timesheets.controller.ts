import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TimesheetsService } from './timesheets.service';
import {
  CreateTimesheetDto,
  RejectDto,
  TimesheetQuery,
  UpdateTimesheetDto,
} from './dto/timesheets.dto';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';
import { ProjectRoles } from '../common/decorators/project-roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/timesheets')
export class TimesheetsController {
  constructor(private readonly svc: TimesheetsService) {}

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get()
  list(@Param('projectId') projectId: string, @Query() q: TimesheetQuery) {
    return this.svc.list(projectId, q);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get(':id')
  get(@Param('id') id: string) { return this.svc.get(id); }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD')
  @Post()
  create(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTimesheetDto,
  ) {
    return this.svc.create(projectId, user.sub, dto);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTimesheetDto) {
    return this.svc.update(id, dto);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD')
  @Post(':id/submit')
  submit(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.svc.transition(id, 'SUBMITTED', user.sub);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR')
  @Post(':id/approve')
  approve(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.svc.transition(id, 'APPROVED', user.sub);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR')
  @Post(':id/reject')
  reject(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RejectDto,
  ) {
    return this.svc.transition(id, 'REJECTED', user.sub, dto.reason);
  }
}
