import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import {
  CreateAttributeDto,
  CreateCategoryDto,
  CreateProjectDto,
  UpdateProjectDto,
  UpsertMembershipDto,
} from './dto/project.dto';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { GlobalAdminGuard } from '../common/guards/global-admin.guard';
import { ProjectRoles } from '../common/decorators/project-roles.decorator';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  // List is filtered by membership unless caller is global admin.
  @Get() list(@CurrentUser() user: AuthenticatedUser) { return this.projects.listForUser(user); }

  @UseGuards(GlobalAdminGuard)
  @Post()
  create(@Body() dto: CreateProjectDto) { return this.projects.create(dto); }

  @UseGuards(ProjectRoleGuard)
  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get(':projectId')
  get(@Param('projectId') projectId: string) { return this.projects.get(projectId); }

  @UseGuards(ProjectRoleGuard)
  @ProjectRoles('ADMIN', 'PM')
  @Patch(':projectId')
  update(@Param('projectId') projectId: string, @Body() dto: UpdateProjectDto) {
    return this.projects.update(projectId, dto);
  }

  // ---------- Memberships ----------

  @UseGuards(ProjectRoleGuard)
  @ProjectRoles('ADMIN', 'PM')
  @Get(':projectId/memberships')
  listMemberships(@Param('projectId') projectId: string) {
    return this.projects.listMemberships(projectId);
  }

  // Only global admins can assign other users; per-project admins manage within their project.
  @UseGuards(ProjectRoleGuard)
  @ProjectRoles('ADMIN')
  @Post(':projectId/memberships')
  upsertMembership(@Param('projectId') projectId: string, @Body() dto: UpsertMembershipDto) {
    return this.projects.upsertMembership(projectId, dto);
  }

  @UseGuards(ProjectRoleGuard)
  @ProjectRoles('ADMIN')
  @Delete(':projectId/memberships/:userId')
  removeMembership(
    @Param('projectId') projectId: string,
    @Param('userId') userId: string,
  ) {
    return this.projects.removeMembership(projectId, userId);
  }

  // ---------- Categories & attributes ----------

  @UseGuards(ProjectRoleGuard)
  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get(':projectId/categories')
  listCategories(@Param('projectId') projectId: string) {
    return this.projects.listCategories(projectId);
  }

  @UseGuards(ProjectRoleGuard)
  @ProjectRoles('ADMIN', 'PM')
  @Post(':projectId/categories')
  createCategory(@Param('projectId') projectId: string, @Body() dto: CreateCategoryDto) {
    return this.projects.createCategory(projectId, dto);
  }

  @UseGuards(ProjectRoleGuard)
  @ProjectRoles('ADMIN', 'PM')
  @Post(':projectId/categories/:categoryId/attributes')
  createAttribute(
    @Param('projectId') projectId: string,
    @Param('categoryId') categoryId: string,
    @Body() dto: CreateAttributeDto,
  ) {
    return this.projects.createAttribute(projectId, categoryId, dto);
  }
}
