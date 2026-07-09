import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import * as Papa from 'papaparse';
import { PrismaService } from '../common/prisma/prisma.service';

type Source = 'P6' | 'MSP' | 'Other';

// Tolerant header mapping. Pick whatever the CSV has.
const HEADERS = {
  externalId:  ['Activity ID', 'ActivityID', 'Task ID', 'UniqueID', 'UID'],
  wbs:         ['WBS', 'WBS Code', 'Outline Number'],
  name:        ['Activity Name', 'Task Name', 'Name'],
  startDate:   ['Start', 'Start Date', 'Planned Start', 'BL Start'],
  finishDate:  ['Finish', 'Finish Date', 'Planned Finish', 'BL Finish'],
  budgetedQty: ['Budgeted Quantity', 'Budgeted Total Units', 'BudgetedTotalUnits', 'Budget Qty'],
  unit:        ['Unit of Measure', 'UOM', 'Unit'],
};

function pick(row: Record<string, string>, keys: string[]): string | undefined {
  for (const k of keys) {
    if (row[k] != null && row[k] !== '') return row[k];
  }
  return undefined;
}

function parseDate(s: string | undefined): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

@Injectable()
export class SchedulesService {
  private readonly logger = new Logger('Schedules');
  constructor(private readonly prisma: PrismaService) {}

  listImports(projectId: string) {
    return this.prisma.scheduleImport.findMany({
      where: { projectId },
      include: { importedBy: { select: { id: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  listActivities(projectId: string) {
    return this.prisma.activity.findMany({
      where: { projectId },
      orderBy: { startDate: 'asc' },
    });
  }

  async ingestCsv(opts: {
    projectId: string;
    importedById: string;
    source: Source;
    filename: string;
    csv: string;
  }) {
    const { projectId, importedById, source, filename, csv } = opts;

    const parsed = Papa.parse<Record<string, string>>(csv, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
    });
    if (parsed.errors.length) {
      throw new BadRequestException(`CSV parse error: ${parsed.errors[0].message}`);
    }
    if (!parsed.data.length) throw new BadRequestException('CSV is empty');

    return this.prisma.$transaction(async (tx) => {
      const imp = await tx.scheduleImport.create({
        data: { projectId, source, filename, importedById },
      });

      let count = 0;
      for (const row of parsed.data) {
        const externalId = pick(row, HEADERS.externalId);
        const name = pick(row, HEADERS.name);
        if (!externalId || !name) continue;
        const budgetedRaw = pick(row, HEADERS.budgetedQty);
        const budgetedQty = budgetedRaw ? Number(budgetedRaw) : null;

        await tx.activity.upsert({
          where: { projectId_externalId: { projectId, externalId } },
          update: {
            scheduleImportId: imp.id,
            wbs: pick(row, HEADERS.wbs),
            name,
            startDate: parseDate(pick(row, HEADERS.startDate)),
            finishDate: parseDate(pick(row, HEADERS.finishDate)),
            budgetedQty: Number.isFinite(budgetedQty) ? budgetedQty : null,
            unit: pick(row, HEADERS.unit),
          },
          create: {
            projectId,
            scheduleImportId: imp.id,
            externalId,
            wbs: pick(row, HEADERS.wbs),
            name,
            startDate: parseDate(pick(row, HEADERS.startDate)),
            finishDate: parseDate(pick(row, HEADERS.finishDate)),
            budgetedQty: Number.isFinite(budgetedQty) ? budgetedQty : null,
            unit: pick(row, HEADERS.unit),
          },
        });
        count++;
      }

      await tx.scheduleImport.update({
        where: { id: imp.id },
        data: { activityCount: count },
      });
      this.logger.log(`Schedule ${filename}: ${count} activities → project ${projectId}`);
      return { scheduleImportId: imp.id, activityCount: count };
    });
  }

  linkActivityToFeatures(activityId: string, featureIds: string[]) {
    return this.prisma.$transaction(async (tx) => {
      await tx.activityFeature.deleteMany({ where: { activityId } });
      if (featureIds.length === 0) return { linked: 0 };
      await tx.activityFeature.createMany({
        data: featureIds.map((featureId) => ({ activityId, featureId })),
        skipDuplicates: true,
      });
      return { linked: featureIds.length };
    });
  }
}
