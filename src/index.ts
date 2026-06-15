import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { env } from './config/env';
import { logger } from './utils/logger';
import { cacheService } from './services/cache.service';
import flightsRoutes from './routes/flights.routes';

async function bootstrap() {
  const app = express();

  // Middleware
  app.use(helmet());
  app.use(cors());
  app.use(compression());
  app.use(express.json({ limit: '10mb' }));
  app.use(morgan('dev'));

  // Rate limit
  app.use(rateLimit({
    windowMs: env.rateLimit.window,
    max: env.rateLimit.max,
    message: { success: false, error: 'تعداد درخواست شما زیاد است. کمی صبر کنید.' },
  }));

  // اتصال Redis (اختیاری - اگه نباشه ادامه میده)
  await cacheService.connect();

  // Routes
  app.get('/', (_req, res) => res.json({
    name: 'FlyPersia Backend',
    version: '1.0.0',
    status: 'running',
  }));

  app.get('/health', (_req, res) => res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    redis: cacheService.isConnected(),
  }));

  app.use('/api/flights', flightsRoutes);

  // Error handler
  app.use((err: any, _req: any, res: any, _next: any) => {
    logger.error('Unhandled error:', err);
    res.status(500).json({ success: false, error: 'خطای داخلی سرور' });
  });

  app.listen(env.port, () => {
    logger.info(`🚀 سرور FlyPersia روی پورت ${env.port} اجرا شد`);
    logger.info(`🔗 http://localhost:${env.port}`);
  });
}

bootstrap().catch(e => {
  logger.error('❌ خطا در راه‌اندازی سرور:', e);
  process.exit(1);
});
