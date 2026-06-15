import Redis from "ioredis";
import dotenv from "dotenv";
dotenv.config();

class RedisClient {
  private static instance: Redis;

  static getInstance(): Redis {
    if (!RedisClient.instance) {
      RedisClient.instance = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
        maxRetriesPerRequest: 3,
        retryDelayOnFailover: 1000,
        lazyConnect: true,
      });

      RedisClient.instance.on("connect", () => console.log("✅ Redis connected"));
      RedisClient.instance.on("error", (err) => console.error("❌ Redis error:", err));
    }
    return RedisClient.instance;
  }

  static async get(key: string): Promise<string | null> {
    return this.getInstance().get(key);
  }

  static async set(key: string, value: string, ttlSeconds: number = 300): Promise<void> {
    await this.getInstance().setex(key, ttlSeconds, value);
  }

  static async del(key: string): Promise<void> {
    await this.getInstance().del(key);
  }

  static async flushByPattern(pattern: string): Promise<void> {
    const keys = await this.getInstance().keys(pattern);
    if (keys.length > 0) {
      await this.getInstance().del(...keys);
    }
  }
}

export default RedisClient;
