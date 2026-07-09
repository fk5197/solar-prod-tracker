import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  CreateAttributeDto,
  CreateCategoryDto,
  CreateProjectDto,
  UpdateProjectDto,
  UpsertMembershipDto,
} from './dto/project.dto';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Projects ----------

  // Non-admin users see only the projects they have membership on.
  async listForUser(user: AuthenticatedUser) {
    if (user.isGlobalAdmin) {
      return this.prisma.project.findMany({ orderBy: { name: 'asc' } });
    }
    const memberships = await this.prisma.projectMembership.findMany({
      where: { userId: user.sub },
      include: { project: true },
    });
    return memberships.map((m) => m.project);
  }

  get(projectId: string) {
    return this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
  }

  create(dto: CreateProjectDto) {
    return this.prisma.project.create({
      data: {
        code: dto.code,
        name: dto.name,
        description: dto.description,
        timezone: dto.timezone ?? 'UTC',
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
      },
    });
  }

  update(projectId: string, dto: UpdateProjectDto) {
    return this.prisma.project.update({
      where: { id: projectId },
      data: {
        ...dto,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
    });
  }

  // ---------- Memberships ----------

  listMemberships(projectId: string) {
    return this.prisma.projectMembership.findMany({
      where: { projectId },
      include: { user: true, role: true },
    });
  }

  async upsertMembership(projectId: string, dto: UpsertMembershipDto) {
    const role = await this.prisma.role.findUnique({ where: { code: dto.roleCode } });
    if (!role) throw new BadRequestException(`Unknown role: ${dto.roleCode}`);
    return this.prisma.projectMembership.upsert({
      where: { userId_projectId: { userId: dto.userId, projectId } },
      update: { roleId: role.id },
      create: { userId: dto.userId, projectId, roleId: role.id },
    });
  }

  async removeMembership(projectId: string, userId: string) {
    await this.prisma.projectMembership.delete({
      where: { userId_projectId: { userId, projectId } },
    });
  }

  // ---------- Work categories & attributes ----------

  listCategories(projectId: string) {
    return this.prisma.workCategory.findMany({
      where: { projectId },
      include: { attributes: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { sortOrder: 'asc' },
    });
  }

  createCategory(projectId: string, dto: CreateCategoryDto) {
    return this.prisma.workCategory.create({
      data: { projectId, code: dto.code, name: dto.name, sortOrder: dto.sortOrder ?? 0 },
    });
  }

  async createAttribute(projectId: string, categoryId: string, dto: CreateAttributeDto) {
    const cat = await this.prisma.workCategory.findUnique({ where: { id: categoryId } });
    if (!cat || cat.projectId !== projectId) {
      throw new NotFoundException('Category not in this project');
    }
    return this.prisma.attributeDefinition.create({
      data: {
        categoryId,
        code: dto.code,
        name: dto.name,
        defaultUnit: dto.defaultUnit,
        budgetedQty: dto.budgetedQty,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
  }
}
