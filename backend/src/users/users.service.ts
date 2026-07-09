import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { toPublicUser } from '../auth/auth.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const users = await this.prisma.user.findMany({ orderBy: { email: 'asc' } });
    return users.map(toPublicUser);
  }

  async create(dto: CreateUserDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const u = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        isGlobalAdmin: dto.isGlobalAdmin ?? false,
      },
    });
    return toPublicUser(u);
  }

  async update(id: string, dto: UpdateUserDto) {
    const u = await this.prisma.user.update({ where: { id }, data: dto });
    return toPublicUser(u);
  }

  async resetPassword(id: string, password: string) {
    const passwordHash = await bcrypt.hash(password, 10);
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash, refreshHash: null },
    });
  }

  async deactivate(id: string) {
    await this.prisma.user.update({
      where: { id },
      data: { isActive: false, refreshHash: null },
    });
  }
}
