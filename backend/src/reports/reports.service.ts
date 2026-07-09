import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  // Top-level project dashboard: counts + recent activity.
  async projectSummary(projectId: string) {
    const [crews, personnel, kmz, features, activities, recentProd, recentTs] = await Promise.all([
      this.prisma.crew.count({ where: { projectId } }),
      this.prisma.personnel.count({ where: { projectId, isActive: true } }),
      this.prisma.kmzFile.count({ where: { projectId } }),
      this.prisma.mapFeature.count({ where: { projectId } }),
      this.prisma.activity.count({ where: { projectId } }),
      this.prisma.productionRecord.count({
        where: { projectId, date: { gte: this.daysAgo(7) } },
      }),
      this.prisma.timesheet.count({
        where: { projectId, status: 'SUBMITTED' },
      }),
    ]);
    return {
      counts: { crews, personnel, kmz, features, activities },
      last7DaysProductionRecords: recentProd,
      pendingTimesheetApprovals: recentTs,
    };
  }

  // Hours rolled up by activity. Useful for productivity (hours per qty).
  async hoursByActivity(projectId: string, from?: string, to?: string) {
    const fromFrag = from ? Prisma.sql`AND t.date >= ${new Date(from)}` : Prisma.empty;
    const toFrag   = to   ? Prisma.sql`AND t.date <= ${new Date(to)}`   : Prisma.empty;
    return this.prisma.$queryRaw<
      {
        activityId: string | null;
        externalId: string | null;
        name: string | null;
        regularHrs: string;
        overtimeHrs: string;
        doubleHrs: string;
        totalHrs: string;
      }[]
    >`
      SELECT
        a.id          AS "activityId",
        a."externalId" AS "externalId",
        a.name        AS name,
        COALESCE(SUM(l."regularHrs"),  0) AS "regularHrs",
        COALESCE(SUM(l."overtimeHrs"), 0) AS "overtimeHrs",
        COALESCE(SUM(l."doubleHrs"),   0) AS "doubleHrs",
        COALESCE(SUM(l."regularHrs" + l."overtimeHrs" + l."doubleHrs"), 0) AS "totalHrs"
      FROM "TimesheetLine" l
      JOIN "TimesheetEntry" e ON e.id = l."entryId"
      JOIN "Timesheet"      t ON t.id = e."timesheetId"
      LEFT JOIN "Activity"  a ON a.id = l."activityId"
      WHERE t."projectId" = ${projectId}
        AND t.status = 'APPROVED'
        ${fromFrag}
        ${toFrag}
      GROUP BY a.id, a."externalId", a.name
      ORDER BY "totalHrs" DESC
    `;
  }

  // Productivity ratio: actual qty / hours for each attribute, scoped to APPROVED timesheets.
  async productivityByAttribute(projectId: string) {
    return this.prisma.$queryRaw<
      {
        attributeId: string;
        attributeName: string;
        unit: string;
        actualQty: string;
        totalHrs: string;
        qtyPerHour: string | null;
      }[]
    >`
      WITH prod AS (
        SELECT r."attributeId" AS attr_id, SUM(r.qty) AS qty
        FROM "ProductionRecord" r
        WHERE r."projectId" = ${projectId}
        GROUP BY r."attributeId"
      ),
      hrs AS (
        SELECT l."categoryId" AS cat_id,
               SUM(l."regularHrs" + l."overtimeHrs" + l."doubleHrs") AS total
        FROM "TimesheetLine" l
        JOIN "TimesheetEntry" e ON e.id = l."entryId"
        JOIN "Timesheet"      t ON t.id = e."timesheetId"
        WHERE t."projectId" = ${projectId} AND t.status = 'APPROVED'
        GROUP BY l."categoryId"
      )
      SELECT
        a.id   AS "attributeId",
        a.name AS "attributeName",
        a."defaultUnit" AS unit,
        COALESCE(prod.qty, 0) AS "actualQty",
        COALESCE(hrs.total, 0) AS "totalHrs",
        CASE WHEN COALESCE(hrs.total, 0) > 0
             THEN COALESCE(prod.qty, 0) / hrs.total
             ELSE NULL
        END AS "qtyPerHour"
      FROM "AttributeDefinition" a
      JOIN "WorkCategory" c ON c.id = a."categoryId"
      LEFT JOIN prod ON prod.attr_id = a.id
      LEFT JOIN hrs  ON hrs.cat_id   = c.id
      WHERE c."projectId" = ${projectId}
      ORDER BY c."sortOrder", a."sortOrder"
    `;
  }

  private daysAgo(n: number): Date {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d;
  }
}
