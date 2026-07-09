import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { AuthService, toPublicUser } from './auth.service';
import { LoginDto, RefreshDto } from './dto/login.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../common/prisma/prisma.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@CurrentUser() user: AuthenticatedUser) {
    await this.auth.logout(user.sub);
  }

  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: user.sub } });
    const memberships = await this.prisma.projectMembership.findMany({
      where: { userId: user.sub },
      include: { project: true, role: true },
    });
    return {
      user: toPublicUser(u),
      memberships: memberships.map((m) => ({
        projectId: m.projectId,
        projectName: m.project.name,
        projectCode: m.project.code,
        roleCode: m.role.code,
        roleName: m.role.name,
      })),
    };
  }
}
