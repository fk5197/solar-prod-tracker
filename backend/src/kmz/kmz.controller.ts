import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Express } from 'express';
import { KmzService } from './kmz.service';
import { ProjectRoleGuard } from '../common/guards/project-role.guard';
import { ProjectRoles } from '../common/decorators/project-roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/kmz')
export class KmzController {
  constructor(private readonly svc: KmzService) {}

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get()
  list(@Param('projectId') projectId: string) {
    return this.svc.list(projectId);
  }

  @ProjectRoles('ADMIN', 'PM', 'SUPERVISOR', 'FIELD', 'VIEWER')
  @Get('features')
  features(@Param('projectId') projectId: string) {
    return this.svc.listFeatures(projectId);
  }

  @ProjectRoles('ADMIN', 'PM')
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
    }),
  )
  upload(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Missing file');
    if (!file.originalname.toLowerCase().endsWith('.kmz')) {
      throw new BadRequestException('Expected a .kmz file');
    }
    return this.svc.ingest({
      projectId,
      uploadedById: user.sub,
      originalName: file.originalname,
      buffer: file.buffer,
    });
  }
}
