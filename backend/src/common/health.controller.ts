import { Controller, Get } from '@nestjs/common';
import { Public } from './decorators/public.decorator';

@Controller()
export class HealthController {
  // Render / Railway / Fly hit this to know the container is alive.
  @Public()
  @Get('healthz')
  ok() {
    return { ok: true, uptime: process.uptime() };
  }
}
