import { Module } from '@nestjs/common';
import { KmzService } from './kmz.service';
import { KmzController } from './kmz.controller';

@Module({
  providers: [KmzService],
  controllers: [KmzController],
})
export class KmzModule {}
