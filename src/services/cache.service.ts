import Redis from 'ioredis';
import { env } from '../config/env';
import { logger } from '../utils/logger';

class CacheService {
  private client: Redis | null = null;
  private connected = false;

  async connect(): Promise<void> {
    try {
      this.client = new Redis({
        host: env.redis.host,
        port: env.redis.port,
        password: env.redis.password,
        retryStrategy: (times) => {
          if (times > 3) {
            logger.warn('⚠️  Redis: تعداد تلاش‌ها تمام شد. کش غیرفعال شد.');
            return null;
          }
          return Math.min(times * 200, 2000);
        },
        maxRetriesPerRequest: 1,
      });

      this.client.on('connect', () => {
        this.connected = true;
        logger.info('✅ Redis connected');
      });

      this.client.on('error', (err) => {
        this.connected = false;
        if (err.message.includes('ECONNREFUSED')) {
          logger.warn('⚠️  Redis در دسترس نیست. کش بدون Redis کار می‌کند.');
        }
      });
    } catch (e) {
      logger.error('❌ خطا در اتصال Redis:', e);
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.connected || !this.client) return null;
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) as T : null;
    } catch (e) {
      logger.error('Redis get error:', e);
      return null;
    }
  }

  async set(key: string, value: any, ttlSeconds: number): Promise<void> {
    if (!this.connected || !this.client) return;
    try {
      await this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (e) {
      logger.error('Redis set error:', e);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.connected || !this.client) return;
    try {
      await this.client.del(key);
    } catch (e) {
      logger.error('Redis del error:', e);
    }
  }

  isConnected(): boolean {
    return this.connected;
  }
}

export const cacheService = new CacheService();
