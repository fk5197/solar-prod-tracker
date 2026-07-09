import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  CreateCrewDto,
  CreatePersonnelDto,
  UpdateCrewDto,
  UpdatePersonnelDto,
} from './dto/personnel.dto';

@Injectable()
export class PersonnelService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Crews ----------

  listCrews(projectId: string) {
    return this.prisma.crew.findMany({
      where: { projectId },
      include: { supervisor: true, _count: { select: { personnel: true } } },
      orderBy: { name: 'asc' },
    });
  }

  createCrew(projectId: string, dto: CreateCrewDto) {
    return this.prisma.crew.create({
      data: { projectId, name: dto.name, supervisorId: dto.supervisorId },
    });
  }

  updateCrew(id: string, dto: UpdateCrewDto) {
    return this.prisma.crew.update({ where: { id }, data: dto });
  }

  // ---------- Personnel ----------

  listPersonnel(projectId: string) {
    return this.prisma.personnel.findMany({
      where: { projectId },
      include: { crew: true, user: { select: { id: true, email: true } } },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });
  }

  createPersonnel(projectId: string, dto: CreatePersonnelDto) {
    return this.prisma.personnel.create({
      data: {
        projectId,
        firstName: dto.firstName,
        lastName: dto.lastName,
        crewId: dto.crewId,
        userId: dto.userId,
        externalId: dto.externalId,
        trade: dto.trade,
      },
    });
  }

  updatePersonnel(id: string, dto: UpdatePersonnelDto) {
    return this.prisma.personnel.update({ where: { id }, data: dto });
  }
}
