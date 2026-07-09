import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs/promises';
import * as path from 'path';
import JSZip from 'jszip';
import { DOMParser } from 'xmldom';
import * as toGeoJSON from '@tmcw/togeojson';
import { PrismaService } from '../common/prisma/prisma.service';

export interface KmlFeature {
  type: 'Feature';
  geometry: { type: string; coordinates: unknown } | null;
  properties: Record<string, unknown> | null;
}

@Injectable()
export class KmzService {
  private readonly logger = new Logger('KMZ');

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async list(projectId: string) {
    return this.prisma.kmzFile.findMany({
      where: { projectId },
      include: { uploadedBy: { select: { id: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Returns features as GeoJSON. Geometry comes back via ST_AsGeoJSON.
  async listFeatures(projectId: string): Promise<{ type: 'FeatureCollection'; features: KmlFeature[] }> {
    const rows = await this.prisma.$queryRaw<
      { id: string; layer: string | null; name: string | null; properties: any; geojson: string }[]
    >`
      SELECT id, layer, name, properties, ST_AsGeoJSON(geom) AS geojson
      FROM "MapFeature"
      WHERE "projectId" = ${projectId}
    `;
    return {
      type: 'FeatureCollection',
      features: rows.map((r) => ({
        type: 'Feature',
        geometry: r.geojson ? JSON.parse(r.geojson) : null,
        properties: { id: r.id, layer: r.layer, name: r.name, ...(r.properties ?? {}) },
      })),
    };
  }

  async ingest(opts: {
    projectId: string;
    uploadedById: string;
    originalName: string;
    buffer: Buffer;
  }): Promise<{ kmzFileId: string; featureCount: number }> {
    const { projectId, uploadedById, originalName, buffer } = opts;

    // 1. Save the .kmz so it can be re-parsed if we ever need to.
    const uploadDir = path.resolve(this.config.get<string>('UPLOAD_DIR', './uploads'), 'kmz', projectId);
    await fs.mkdir(uploadDir, { recursive: true });
    const safeName = `${Date.now()}-${originalName.replace(/[^A-Za-z0-9._-]/g, '_')}`;
    const storagePath = path.join(uploadDir, safeName);
    await fs.writeFile(storagePath, buffer);

    // 2. KMZ is just a zipped folder. The KML is usually doc.kml.
    const kml = await this.extractKml(buffer);
    const dom = new DOMParser().parseFromString(kml, 'text/xml');
    const geojson = toGeoJSON.kml(dom as unknown as Document);

    if (!geojson || !Array.isArray(geojson.features) || geojson.features.length === 0) {
      throw new BadRequestException('No features found in KMZ');
    }

    // 3. Record the file + insert one MapFeature row per geometry.
    return this.prisma.$transaction(async (tx) => {
      const file = await tx.kmzFile.create({
        data: {
          projectId,
          filename: originalName,
          storagePath,
          uploadedById,
        },
      });

      let inserted = 0;
      for (const f of geojson.features as KmlFeature[]) {
        if (!f.geometry) continue;
        const props = (f.properties ?? {}) as Record<string, unknown>;
        const name = (props.name as string | undefined) ?? null;
        const layer = (props.folder as string | undefined) ?? null;
        const geomJson = JSON.stringify(f.geometry);

        // Prisma can't bind into an Unsupported column; do a raw insert that
        // calls ST_GeomFromGeoJSON. We use $executeRaw with parameterized
        // values so user-supplied data stays parameterized.
        await tx.$executeRaw`
          INSERT INTO "MapFeature" ("id", "projectId", "kmzFileId", "layer", "name", "properties", "geom", "createdAt")
          VALUES (
            gen_random_uuid()::text,
            ${projectId},
            ${file.id},
            ${layer},
            ${name},
            ${props}::jsonb,
            ST_SetSRID(ST_GeomFromGeoJSON(${geomJson}), 4326),
            NOW()
          )
        `;
        inserted++;
      }

      await tx.kmzFile.update({
        where: { id: file.id },
        data: { featureCount: inserted },
      });

      this.logger.log(`KMZ ${originalName}: ${inserted} features → project ${projectId}`);
      return { kmzFileId: file.id, featureCount: inserted };
    });
  }

  private async extractKml(buf: Buffer): Promise<string> {
    const zip = await JSZip.loadAsync(buf);
    // Prefer doc.kml; otherwise grab the first .kml entry.
    const entry =
      zip.file('doc.kml') ??
      Object.values(zip.files).find((f) => f.name.toLowerCase().endsWith('.kml'));
    if (!entry) throw new BadRequestException('No .kml file inside KMZ');
    return entry.async('string');
  }
}
