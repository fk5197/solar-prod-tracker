import {
  Body, ConflictException, Controller, Get, HttpCode, Post,
} from '@nestjs/common';
import { IsEmail, IsString, MinLength } from 'class-validator';
import * as bcrypt from 'bcryptjs';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../common/prisma/prisma.service';

class SetupDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(8) password!: string;
  @IsString() firstName!: string;
  @IsString() lastName!: string;
}

@Public()
@Controller('setup')
export class SetupController {
  constructor(private readonly prisma: PrismaService) {}

  // Frontend calls this on first paint to decide between /setup and /login.
  // If the DB is unreachable (early dev, before DATABASE_URL is configured),
  // we still report needsSetup: true so the user at least sees the wizard.
  // The eventual POST /setup will surface the real DB error.
  @Get('status')
  async status() {
    try {
      const adminCount = await this.prisma.user.count({ where: { isGlobalAdmin: true } });
      return { needsSetup: adminCount === 0, dbReachable: true };
    } catch {
      return { needsSetup: true, dbReachable: false };
    }
  }

  // Creates the first global admin. 409s after anyone exists — single-use by design.
  @Post()
  @HttpCode(201)
  async create(@Body() dto: SetupDto) {
    const adminCount = await this.prisma.user.count({ where: { isGlobalAdmin: true } });
    if (adminCount > 0) {
      throw new ConflictException('Setup already complete');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        isGlobalAdmin: true,
      },
    });
    return { ok: true };
  }
}
