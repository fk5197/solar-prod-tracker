import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { initDb } from './init-db';

async function bootstrap() {
  // Idempotent: extensions, GiST index, system roles, optional admin seed.
  // Safe to run on every boot. Non-fatal in dev — if the DB isn't reachable
  // the server still starts and the /setup endpoints show the user a useful
  // first-run state rather than crashing the process.
  try {
    await initDb();
  } catch (e) {
    new Logger('initDb').warn(
      `Skipped DB init (${(e as Error).message}). Server will start; DB-backed routes will 503 until the DB is reachable.`,
    );
  }

  const app = await NestFactory.create(AppModule, { bufferLogs: false });
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Build the CORS allow-list from:
  //  1. FRONTEND_HOST (Render fromService → host, auto-injected at deploy time)
  //  2. CORS_ORIGIN   (comma-separated full URLs, optional for custom domains)
  //  3. localhost dev fallback
  const frontendHost = config.get<string>('FRONTEND_HOST');
  const corsRaw = config.get<string>('CORS_ORIGIN', '');
  const origins = [
    ...(frontendHost ? [`https://${frontendHost}`] : []),
    ...corsRaw.split(',').map((s) => s.trim()).filter(Boolean),
    'http://localhost:5173',
  ];
  app.enableCors({ origin: origins, credentials: true });

  const port = parseInt(config.get<string>('PORT', '4000'), 10);
  // 0.0.0.0 so PaaS hosts (Render/Railway/Fly) can reach the container.
  await app.listen(port, '0.0.0.0');
  new Logger('Bootstrap').log(`Listening on :${port}/api — CORS: ${origins.join(', ')}`);
}

bootstrap().catch((e) => {
  // eslint-disable-next-line no-console
  console.error('Fatal boot error:', e);
  process.exit(1);
});
