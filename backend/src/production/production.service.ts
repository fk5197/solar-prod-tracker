import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  CreateProductionDto,
  ProductionQuery,
  UpdateProductionDto,
} from './dto/production.dto';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class ProductionService {
  constructor(private readonly prisma: PrismaService) {}

  async list(projectId: string, q: ProductionQuery) {
    const where: Prisma.ProductionRecordWhereInput = { projectId };
    if (q.from || q.to) {
      where.date = {};
      if (q.from) where.date.gte = new Date(q.from);
      if (q.to) where.date.lte = new Date(q.to);
    }
    if (q.categoryId) where.categoryId = q.categoryId;
    if (q.attributeId) where.attributeId = q.attributeId;
    if (q.crewId) where.crewId = q.crewId;
    if (q.activityId) where.activityId = q.activityId;

    return this.prisma.productionRecord.findMany({
      where,
      include: { attribute: true, category: true, crew: true, personnel: true },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: 500,
    });
  }

  async create(projectId: string, userId: string, dto: CreateProductionDto) {
    let featureId = dto.featureId ?? null;

    // If caller gave a point but no explicit feature, try to assign one.
    if (!featureId && dto.lat != null && dto.lng != null) {
      const found = await this.prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM "MapFeature"
        WHERE "projectId" = ${projectId}
          AND ST_Contains(geom, ST_SetSRID(ST_MakePoint(${dto.lng}, ${dto.lat}), 4326))
        LIMIT 1
      `;
      featureId = found[0]?.id ?? null;
    }

    return this.prisma.productionRecord.create({
      data: {
        projectId,
        date: new Date(dto.date),
        categoryId: dto.categoryId,
        attributeId: dto.attributeId,
        qty: dto.qty,
        unit: dto.unit,
        notes: dto.notes,
        activityId: dto.activityId,
        featureId,
        crewId: dto.crewId,
        personnelId: dto.personnelId,
        createdById: userId,
      },
    });
  }

  async update(id: string, user: AuthenticatedUser, roleCode: string | null, dto: UpdateProductionDto) {
    const record = await this.prisma.productionRecord.findUniqueOrThrow({ where: { id } });
    // FIELD role can only edit their own records.
    if (!user.isGlobalAdmin && roleCode === 'FIELD' && record.createdById !== user.sub) {
      throw new ForbiddenException('Field users can only edit their own records');
    }
    return this.prisma.productionRecord.update({
      where: { id },
      data: {
        ...dto,
        date: dto.date ? new Date(dto.date) : undefined,
      },
    });
  }

  async remove(id: string, user: AuthenticatedUser, roleCode: string | null) {
    const record = await this.prisma.productionRecord.findUniqueOrThrow({ where: { id } });
    if (!user.isGlobalAdmin && roleCode === 'FIELD' && record.createdById !== user.sub) {
      throw new ForbiddenException('Field users can only delete their own records');
    }
    await this.prisma.productionRecord.delete({ where: { id } });
  }

  // ---------- Progress aggregates ----------

  // Sum qty by (category, attribute) and divide by budgetedQty for a % complete.
  async progressByAttribute(projectId: string) {
    const rows = await this.prisma.$queryRaw<
      {
        categoryId: string;
        categoryCode: string;
        categoryName: string;
        attributeId: string;
        attributeCode: string;
        attributeName: string;
        unit: string;
        budgetedQty: string | null;
        actualQty: string;
      }[]
    >`
      SELECT
        c.id   AS "categoryId",
        c.code AS "categoryCode",
        c.name AS "categoryName",
        a.id   AS "attributeId",
        a.code AS "attributeCode",
        a.name AS "attributeName",
        a."defaultUnit" AS unit,
        a."budgetedQty" AS "budgetedQty",
        COALESCE(SUM(r.qty), 0) AS "actualQty"
      FROM "AttributeDefinition" a
      JOIN "WorkCategory" c ON c.id = a."categoryId"
      LEFT JOIN "ProductionRecord" r
        ON r."attributeId" = a.id AND r."projectId" = ${projectId}
      WHERE c."projectId" = ${projectId}
      GROUP BY c.id, c.code, c.name, a.id, a.code, a.name, a."defaultUnit", a."budgetedQty"
      ORDER BY c."sortOrder", c.name, a."sortOrder", a.name
    `;

    return rows.map((r) => {
      const budgeted = r.budgetedQty != null ? Number(r.budgetedQty) : null;
      const actual = Number(r.actualQty);
      const pct = budgeted && budgeted > 0 ? Math.min(100, (actual / budgeted) * 100) : null;
      return {
        category: { id: r.categoryId, code: r.categoryCode, name: r.categoryName },
        attribute: { id: r.attributeId, code: r.attributeCode, name: r.attributeName, unit: r.unit },
        budgetedQty: budgeted,
        actualQty: actual,
        pctComplete: pct,
      };
    });
  }

  // Sum qty per feature for a chosen attribute. Drives the choropleth.
  async progressByFeature(projectId: string, attributeId: string) {
    return this.prisma.$queryRaw<
      { featureId: string; layer: string | null; name: string | null; qty: string }[]
    >`
      SELECT
        f.id        AS "featureId",
        f.layer     AS layer,
        f.name      AS name,
        COALESCE(SUM(r.qty), 0) AS qty
      FROM "MapFeature" f
      LEFT JOIN "ProductionRecord" r
        ON r."featureId" = f.id AND r."attributeId" = ${attributeId}
      WHERE f."projectId" = ${projectId}
      GROUP BY f.id, f.layer, f.name
    `;
  }
}
