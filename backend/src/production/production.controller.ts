import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProductionService } from './production.service';
import {
  CreateProductionDto,
  ProductionQuery,
  UpdateProductionDto,
} from './dto/production.dto';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';
import { ProjectRoles } from '../common/decorators/project-roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../common/prisma/prisma.service';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/production')
export class ProductionController {
  constructor(
    private readonly svc: ProductionService,
    private readonly prisma: PrismaService,
  ) {}

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get()
  list(@Param('projectId') projectId: string, @Query() q: ProductionQuery) {
    return this.svc.list(projectId, q);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD')
  @Post()
  create(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProductionDto,
  ) {
    return this.svc.create(projectId, user.sub, dto);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD')
  @Patch(':id')
  async update(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProductionDto,
  ) {
    const role = await this.lookupRole(projectId, user.sub);
    return this.svc.update(id, user, role, dto);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD')
  @Delete(':id')
  async remove(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const role = await this.lookupRole(projectId, user.sub);
    return this.svc.remove(id, user, role);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get('progress/by-attribute')
  byAttribute(@Param('projectId') projectId: string) {
    return this.svc.progressByAttribute(projectId);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get('progress/by-feature')
  byFeature(
    @Param('projectId') projectId: string,
    @Query('attributeId') attributeId: string,
  ) {
    return this.svc.progressByFeature(projectId, attributeId);
  }

  private async lookupRole(projectId: string, userId: string): Promise<string | null> {
    const m = await this.prisma.projectMembership.findUnique({
      where: { userId_projectId: { userId, projectId } },
      include: { role: true },
    });
    return m?.role.code ?? null;
  }
}
