import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { PersonnelService } from './personnel.service';
import {
  CreateCrewDto,
  CreatePersonnelDto,
  UpdateCrewDto,
  UpdatePersonnelDto,
} from './dto/personnel.dto';
import { ProjectRoles } from '../common/decorators/project-roles.decorator';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId')
export class PersonnelController {
  constructor(private readonly svc: PersonnelService) {}

  // ---------- Crews ----------

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get('crews')
  listCrews(@Param('projectId') projectId: string) {
    return this.svc.listCrews(projectId);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR')
  @Post('crews')
  createCrew(@Param('projectId') projectId: string, @Body() dto: CreateCrewDto) {
    return this.svc.createCrew(projectId, dto);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR')
  @Patch('crews/:id')
  updateCrew(@Param('id') id: string, @Body() dto: UpdateCrewDto) {
    return this.svc.updateCrew(id, dto);
  }

  // ---------- Personnel ----------

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get('personnel')
  listPersonnel(@Param('projectId') projectId: string) {
    return this.svc.listPersonnel(projectId);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR')
  @Post('personnel')
  createPersonnel(@Param('projectId') projectId: string, @Body() dto: CreatePersonnelDto) {
    return this.svc.createPersonnel(projectId, dto);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR')
  @Patch('personnel/:id')
  updatePersonnel(@Param('id') id: string, @Body() dto: UpdatePersonnelDto) {
    return this.svc.updatePersonnel(id, dto);
  }
}
