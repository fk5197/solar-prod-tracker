import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Express } from 'express';
import { SchedulesService } from './schedules.service';
import { ImportMetaDto, LinkFeaturesDto } from './dto/schedules.dto';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';
import { ProjectRoles } from '../common/decorators/project-roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/schedules')
export class SchedulesController {
  constructor(private readonly svc: SchedulesService) {}

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get('imports')
  listImports(@Param('projectId') projectId: string) {
    return this.svc.listImports(projectId);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get('activities')
  listActivities(@Param('projectId') projectId: string) {
    return this.svc.listActivities(projectId);
  }

  @ProjectRoles('ADMIN', 'PM')
  @Post('import')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024 } }))
  ingest(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
    @Query() meta: ImportMetaDto,
  ) {
    if (!file) throw new BadRequestException('Missing file');
    return this.svc.ingestCsv({
      projectId,
      importedById: user.sub,
      source: meta.source,
      filename: file.originalname,
      csv: file.buffer.toString('utf8'),
    });
  }

  @ProjectRoles('ADMIN', 'PM')
  @Post('activities/:activityId/features')
  linkFeatures(@Param('activityId') activityId: string, @Body() dto: LinkFeaturesDto) {
    return this.svc.linkActivityToFeatures(activityId, dto.featureIds);
  }
}
