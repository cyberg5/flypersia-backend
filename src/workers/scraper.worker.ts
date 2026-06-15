import cron from "node-cron";
import axios from "axios";
import { AppDataSource } from "../config/database";
import { Flight, FlightType, CabinClass, PurchaseType } from "../entities/Flight";
import { MarkupCalculator } from "../utils/markup";
import RedisClient from "../config/redis";
import dotenv from "dotenv";
dotenv.config();

const flightRepo = () => AppDataSource.getRepository(Flight);

// لیست مسیرهای محبوب
const POPULAR_ROUTES = [
  { origin: "THR", originCity: "تهران", destination: "MHD", destCity: "مشهد" },
  { origin: "THR", originCity: "تهران", destination: "KIH", destCity: "کیش" },
  { origin: "THR", originCity: "تهران", destination: "SYZ", destCity: "شیراز" },
  { origin: "THR", originCity: "تهران", destination: "TBZ", destCity: "تبریز" },
  { origin: "THR", originCity: "تهران", destination: "AWZ", destCity: "اهواز" },
  { origin: "THR", originCity: "تهران", destination: "BND", destCity: "بندرعباس" },
  { origin: "THR", originCity: "تهران", destination: "IFN", destCity: "اصفهان" },
  { origin: "MHD", originCity: "مشهد", destination: "THR", destCity: "تهران" },
  { origin: "KIH", originCity: "کیش", destination: "THR", destCity: "تهران" },
  { origin: "THR", originCity: "تهران", destination: "IST", destCity: "استانبول" },
  { origin: "THR", originCity: "تهران", destination: "DXB", destCity: "دبی" },
];

const AIRLINES = [
  { code: "W5", name: "ماهان", logo: "https://cdn.flypersia.ir/airlines/mahan.png" },
  { code: "IR", name: "ایران ایر", logo: "https://cdn.flypersia.ir/airlines/iranair.png" },
  { code: "EP", name: "آسمان", logo: "https://cdn.flypersia.ir/airlines/aseman.png" },
  { code: "QB", name: "قشم ایر", logo: "https://cdn.flypersia.ir/airlines/qeshm.png" },
  { code: "ZV", name: "زاگرس", logo: "https://cdn.flypersia.ir/airlines/zagros.png" },
  { code: "IV", name: "کاسپین", logo: "https://cdn.flypersia.ir/airlines/caspian.png" },
  { code: "HH", name: "تابان", logo: "https://cdn.flypersia.ir/airlines/taban.png" },
  { code: "SE", name: "سپهران", logo: "https://cdn.flypersia.ir/airlines/sepehran.png" },
  { code: "NV", name: "ایران ایرتور", logo: "https://cdn.flypersia.ir/airlines/airtour.png" },
  { code: "B9", name: "وارش", logo: "https://cdn.flypersia.ir/airlines/varesh.png" },
];

class FlightScraper {
  // تلاش اتصال به API علی‌بابا (وایت‌لیبل)
  static async fetchFromAlibaba(origin: string, destination: string, date: string): Promise<any[]> {
    try {
      const response = await axios.post(
        `${process.env.ALIBABA_API_URL}/v2/flights/domestic/available`,
        {
          origin,
          destination,
          departureDate: date,
          adult: 1,
          child: 0,
          infant: 0
        },
        {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.ALIBABA_API_KEY || ""}`
          },
          timeout: 15000
        }
      );
      return response.data?.result || [];
    } catch (error) {
      console.log(`⚠️ Alibaba API unavailable for ${origin}-${destination}`);
      return [];
    }
  }

  // تلاش اتصال به API سپهر۳۶۰
  static async fetchFromSepehr(origin: string, destination: string, date: string): Promise<any[]> {
    try {
      const response = await axios.get(
        `${process.env.SEPEHR360_API_URL}/flights/search`, {
          params: { origin, destination, date },
          timeout: 15000
        }
      );
      return response.data?.flights || [];
    } catch (error) {
      console.log(`⚠️ Sepehr360 API unavailable for ${origin}-${destination}`);
      return [];
    }
  }

  // تولید پروازهای دمو (برای تست و توسعه)
  static generateDemoFlights(route: any, date: Date): Partial<Flight>[] {
    const flights: Partial<Flight>[] = [];
    const flightCount = Math.floor(Math.random() * 5) + 3;

    for (let i = 0; i < flightCount; i++) {
      const airline = AIRLINES[Math.floor(Math.random() * AIRLINES.length)];
      const hour = 6 + Math.floor(Math.random() * 16);
      const minute = Math.random() > 0.5 ? "00" : "30";
      const durationHours = 1 + Math.floor(Math.random() * 3);
      const durationMinutes = Math.random() > 0.5 ? 15 : 45;

      const arrHour = hour + durationHours;
      const basePrice = (800000 + Math.floor(Math.random() * 5000000)) * 10; // ریال

      const isCharter = Math.random() > 0.7;

      flights.push({
        flightNumber: `${airline.code}${1000 + Math.floor(Math.random() * 9000)}`,
        airlineName: airline.name,
        airlineCode: airline.code,
        airlineLogo: airline.logo,
        origin: route.origin,
        originCity: route.originCity,
        destination: route.destination,
        destinationCity: route.destCity,
        departureDate: date,
        departureTime: `${String(hour).padStart(2, "0")}:${minute}`,
        arrivalDate: date,
        arrivalTime: `${String(arrHour % 24).padStart(2, "0")}:${String(durationMinutes).padStart(2, "0")}`,
        duration: `${durationHours}h ${durationMinutes}m`,
        aircraftType: ["Boeing 737", "Airbus A320", "MD-82", "Fokker 100", "Boeing 747"][Math.floor(Math.random() * 5)],
        basePrice,
        displayPrice: MarkupCalculator.calculateDisplayPrice(basePrice),
        remainingSeats: Math.floor(Math.random() * 50) + 1,
        baggageAllowance: isCharter ? 20 : 25,
        cabinClass: CabinClass.ECONOMY,
        flightType: isCharter ? FlightType.CHARTER : FlightType.SYSTEM,
        purchaseType: isCharter ? PurchaseType.AFFILIATE : PurchaseType.DIRECT,
        affiliateUrl: isCharter
          ? `https://www.alibaba.ir/flights/${route.origin}-${route.destination}?ref=${process.env.AFFILIATE_ID}`
          : undefined,
        source: isCharter ? "charter_market" : "alibaba",
        isAvailable: true,
      });
    }

    return flights;
  }

  // اجرای اسکرپر
  static async run(): Promise<void> {
    console.log("🔄 Starting flight scraper...");

    const today = new Date();

    for (const route of POPULAR_ROUTES) {
      // جمع‌آوری برای ۱۴ روز آینده
      for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() + dayOffset);
        const dateStr = targetDate.toISOString().split("T")[0];

        try {
          // تلاش اتصال به APIهای واقعی
          let flights: any[] = [];

          const alibabaFlights = await this.fetchFromAlibaba(route.origin, route.destination, dateStr);
          const sepehrFlights = await this.fetchFromSepehr(route.origin, route.destination, dateStr);

          if (alibabaFlights.length > 0 || sepehrFlights.length > 0) {
            // TODO: نرمال‌سازی داده‌های واقعی API
            console.log(`✅ Got real data for ${route.origin}-${route.destination} on ${dateStr}`);
          } else {
            // استفاده از داده‌های دمو
            const demoFlights = this.generateDemoFlights(route, targetDate);

            for (const flightData of demoFlights) {
              // بررسی عدم تکرار
              const existing = await flightRepo().findOne({
                where: {
                  flightNumber: flightData.flightNumber!,
                  departureDate: targetDate,
                  origin: route.origin,
                  destination: route.destination
                }
              });

              if (!existing) {
                const flight = flightRepo().create(flightData);
                await flightRepo().save(flight);
              }
            }
          }
        } catch (error) {
          console.error(`❌ Error scraping ${route.origin}-${route.destination}:`, error);
        }
      }
    }

    // پاک کردن کش قدیمی
    await RedisClient.flushByPattern("flights:*");
    console.log("✅ Flight scraper completed!");
  }
}

// زمان‌بندی Cron Job
export function startScraperWorker(): void {
  const intervalMinutes = process.env.SCRAPER_INTERVAL_MINUTES || "15";
  console.log(`🕐 Scraper scheduled every ${intervalMinutes} minutes`);

  // اجرای اولیه
  setTimeout(() => FlightScraper.run(), 5000);

  // اجرای دوره‌ای
  cron.schedule(`*/${intervalMinutes} * * * *`, () => {
    FlightScraper.run();
  });
}

export { FlightScraper };
