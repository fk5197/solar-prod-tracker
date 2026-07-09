import { Module } from '@nestjs/common';
import { PersonnelService } from './personnel.service';
import { PersonnelController } from './personnel.controller';

@Module({
  providers: [PersonnelService],
  controllers: [PersonnelController],
})
export class PersonnelModule {}
