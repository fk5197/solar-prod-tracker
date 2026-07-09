import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PROJECT_ROLES_KEY, ProjectRoleCode } from '../decorators/project-roles.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../decorators/current-user.decorator';

@Injectable()
export class ProjectRoleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<ProjectRoleCode[]>(PROJECT_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    // No metadata = JwtAuthGuard already covered it.
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest();
    const user = req.user as AuthenticatedUser | undefined;
    if (!user) throw new ForbiddenException('Not authenticated');

    // Global admin bypass.
    if (user.isGlobalAdmin) return true;

    const projectId: string | undefined =
      req.params?.projectId ?? req.body?.projectId ?? req.query?.projectId;
    if (!projectId) {
      throw new BadRequestException('projectId is required for this route');
    }

    const membership = await this.prisma.projectMembership.findUnique({
      where: { userId_projectId: { userId: user.sub, projectId } },
      include: { role: true },
    });
    if (!membership) throw new ForbiddenException('Not a member of this project');

    if (!required.includes(membership.role.code as ProjectRoleCode)) {
      throw new ForbiddenException(`Requires one of: ${required.join(', ')}`);
    }
    return true;
  }
}
