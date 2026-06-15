import "reflect-metadata";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import dotenv from "dotenv";

import { AppDataSource } from "./config/database";
import RedisClient from "./config/redis";
import { startScraperWorker } from "./workers/scraper.worker";

// Routes
import authRoutes from "./modules/auth/routes/auth.routes";
import flightRoutes from "./modules/flight/routes/flight.routes";
import bookingRoutes from "./modules/booking/routes/booking.routes";
import paymentRoutes from "./modules/payment/routes/payment.routes";
import adsRoutes from "./modules/ads/routes/ads.routes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan("combined"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Static files
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "FlyPersia API",
    version: "1.0.0",
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/flights", flightRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/ads", adsRoutes);

// Webhook: پس از تأیید پرداخت
app.post("/api/webhook/post-payment", async (req, res) => {
  try {
    const { bookingId } = req.body;
    const { PostBookingWorker } = await import("./workers/postBooking.worker");
    const result = await PostBookingWorker.processConfirmedBooking(bookingId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: "مسیر مورد نظر یافت نشد" });
});

// Start server
async function bootstrap() {
  try {
    // اتصال به دیتابیس
    await AppDataSource.initialize();
    console.log("✅ Database connected");

    // همگام‌سازی جداول
    await AppDataSource.synchronize();
    console.log("✅ Database synchronized");

    // اتصال به Redis
    await RedisClient.getInstance().connect();
    console.log("✅ Redis connected");

    // شروع اسکرپر
    startScraperWorker();

    // اجرای سرور
    app.listen(PORT, () => {
      console.log(`🚀 FlyPersia API running on port ${PORT}`);
      console.log(`📋 Health: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error("❌ Bootstrap error:", error);
    process.exit(1);
  }
}

bootstrap();

export default app;
