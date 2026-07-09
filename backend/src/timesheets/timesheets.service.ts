import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TimesheetStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  CreateTimesheetDto,
  TimesheetEntryDto,
  TimesheetQuery,
  UpdateTimesheetDto,
} from './dto/timesheets.dto';

@Injectable()
export class TimesheetsService {
  constructor(private readonly prisma: PrismaService) {}

  list(projectId: string, q: TimesheetQuery) {
    const where: Prisma.TimesheetWhereInput = { projectId };
    if (q.status) where.status = q.status;
    if (q.submittedById) where.submittedById = q.submittedById;
    if (q.from || q.to) {
      where.date = {};
      if (q.from) where.date.gte = new Date(q.from);
      if (q.to) where.date.lte = new Date(q.to);
    }
    return this.prisma.timesheet.findMany({
      where,
      include: {
        submittedBy: { select: { id: true, email: true } },
        approvedBy:  { select: { id: true, email: true } },
        entries: { include: { personnel: true, lines: true } },
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: 200,
    });
  }

  get(id: string) {
    return this.prisma.timesheet.findUniqueOrThrow({
      where: { id },
      include: {
        submittedBy: { select: { id: true, email: true } },
        approvedBy:  { select: { id: true, email: true } },
        entries: { include: { personnel: true, lines: true } },
      },
    });
  }

  create(projectId: string, userId: string, dto: CreateTimesheetDto) {
    this.assertEntriesUnique(dto.entries);
    return this.prisma.timesheet.create({
      data: {
        projectId,
        date: new Date(dto.date),
        notes: dto.notes,
        status: 'DRAFT',
        submittedById: userId,
        entries: { create: dto.entries.map((e) => this.entryCreate(e)) },
      },
      include: { entries: { include: { lines: true, personnel: true } } },
    });
  }

  // Replace entries + lines in a single transaction. Only allowed in DRAFT or REJECTED.
  async update(id: string, dto: UpdateTimesheetDto) {
    const ts = await this.prisma.timesheet.findUniqueOrThrow({ where: { id } });
    if (ts.status !== 'DRAFT' && ts.status !== 'REJECTED') {
      throw new BadRequestException(`Cannot edit timesheet in status ${ts.status}`);
    }
    if (dto.entries) this.assertEntriesUnique(dto.entries);

    return this.prisma.$transaction(async (tx) => {
      await tx.timesheet.update({
        where: { id },
        data: {
          date: dto.date ? new Date(dto.date) : undefined,
          notes: dto.notes,
          // Re-submitting a rejected sheet drops it back to DRAFT for a fresh review.
          status: ts.status === 'REJECTED' ? 'DRAFT' : undefined,
          rejectionReason: ts.status === 'REJECTED' ? null : undefined,
        },
      });
      if (dto.entries) {
        await tx.timesheetEntry.deleteMany({ where: { timesheetId: id } });
        for (const e of dto.entries) {
          await tx.timesheetEntry.create({
            data: { timesheetId: id, ...this.entryCreate(e) },
          });
        }
      }
      return tx.timesheet.findUniqueOrThrow({
        where: { id },
        include: { entries: { include: { lines: true, personnel: true } } },
      });
    });
  }

  async transition(id: string, target: TimesheetStatus, userId: string, reason?: string) {
    const ts = await this.prisma.timesheet.findUnique({ where: { id } });
    if (!ts) throw new NotFoundException('Timesheet not found');

    const valid: Record<TimesheetStatus, TimesheetStatus[]> = {
      DRAFT:     ['SUBMITTED'],
      SUBMITTED: ['APPROVED', 'REJECTED'],
      REJECTED:  ['SUBMITTED'], // resubmit after fixing
      APPROVED:  [],
    };
    if (!valid[ts.status].includes(target)) {
      throw new BadRequestException(`Cannot move ${ts.status} → ${target}`);
    }
    return this.prisma.timesheet.update({
      where: { id },
      data: {
        status: target,
        submittedAt:    target === 'SUBMITTED' ? new Date() : undefined,
        approvedById:   target === 'APPROVED'  ? userId    : undefined,
        approvedAt:     target === 'APPROVED'  ? new Date() : undefined,
        rejectionReason: target === 'REJECTED' ? reason    : undefined,
      },
    });
  }

  private entryCreate(e: TimesheetEntryDto) {
    return {
      personnelId: e.personnelId,
      lines: {
        create: e.lines.map((l) => ({
          regularHrs:  l.regularHrs,
          overtimeHrs: l.overtimeHrs ?? 0,
          doubleHrs:   l.doubleHrs ?? 0,
          notes:       l.notes,
          activityId:  l.activityId,
          categoryId:  l.categoryId,
          featureId:   l.featureId,
        })),
      },
    };
  }

  private assertEntriesUnique(entries: TimesheetEntryDto[]) {
    const seen = new Set<string>();
    for (const e of entries) {
      if (seen.has(e.personnelId)) {
        throw new BadRequestException(`Duplicate personnel entry: ${e.personnelId}`);
      }
      seen.add(e.personnelId);
    }
  }
}
