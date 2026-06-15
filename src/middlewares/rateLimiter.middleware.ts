import { Request, Response, NextFunction } from "express";
import RedisClient from "../config/redis";

export const rateLimiter = (maxRequests: number = 60, windowSeconds: number = 60) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      const key = `ratelimit:${ip}:${req.path}`;

      const current = await RedisClient.get(key);
      const count = current ? parseInt(current) : 0;

      if (count >= maxRequests) {
        res.status(429).json({
          success: false,
          message: "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی صبر کنید."
        });
        return;
      }

      const redis = RedisClient.getInstance();
      await redis.multi().incr(key).expire(key, windowSeconds).exec();
      next();
    } catch (error) {
      next();
    }
  };
};
