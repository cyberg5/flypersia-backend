import { AppDataSource } from "../../../config/database";
import { Flight, CabinClass, FlightType } from "../../../entities/Flight";
import { SearchFlightDTO } from "../dto/flight.dto";
import { JalaliConverter } from "../../../utils/jalali";
import RedisClient from "../../../config/redis";
import { Between, MoreThanOrEqual, LessThanOrEqual } from "typeorm";

const flightRepo = () => AppDataSource.getRepository(Flight);

export class FlightService {
  static async searchFlights(dto: SearchFlightDTO): Promise<Flight[]> {
    // ساخت کلید کش
    const cacheKey = `flights:${dto.origin}:${dto.destination}:${dto.departureDate}:${dto.cabinClass || "all"}:${dto.flightType || "all"}`;
    const cached = await RedisClient.get(cacheKey);
    if (cached) {
      console.log("📦 Returning cached flight results");
      return JSON.parse(cached);
    }

    // تبدیل تاریخ شمسی به میلادی
    let depDate: Date;
    if (dto.isJalali !== false && dto.departureDate.includes("/")) {
      depDate = JalaliConverter.parseJalaliString(dto.departureDate);
    } else {
      depDate = new Date(dto.departureDate);
    }

    const startOfDay = new Date(depDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(depDate);
    endOfDay.setHours(23, 59, 59, 999);

    // ساخت کوئری
    const queryBuilder = flightRepo()
      .createQueryBuilder("flight")
      .where("flight.origin = :origin", { origin: dto.origin })
      .andWhere("flight.destination = :destination", { destination: dto.destination })
      .andWhere("flight.departureDate BETWEEN :start AND :end", { start: startOfDay, end: endOfDay })
      .andWhere("flight.isAvailable = :available", { available: true })
      .andWhere("flight.remainingSeats >= :minSeats", {
        minSeats: (dto.adultCount || 1) + (dto.childCount || 0)
      });

    // فیلتر کلاس پرواز
    if (dto.cabinClass && dto.cabinClass !== "economy") {
      queryBuilder.andWhere("flight.cabinClass = :cabin", { cabin: dto.cabinClass });
    }

    // فیلتر نوع پرواز
    if (dto.flightType && dto.flightType !== "all") {
      queryBuilder.andWhere("flight.flightType = :ftype", { ftype: dto.flightType });
    }

    // مرتب‌سازی
    switch (dto.sortBy) {
      case "cheapest":
        queryBuilder.orderBy("flight.displayPrice", "ASC");
        break;
      case "fastest":
        queryBuilder.orderBy("flight.duration", "ASC");
        break;
      case "earliest":
        queryBuilder.orderBy("flight.departureTime", "ASC");
        break;
      default:
        queryBuilder.orderBy("flight.displayPrice", "ASC");
    }

    const flights = await queryBuilder.getMany();

    // ذخیره در کش (5 دقیقه)
    await RedisClient.set(cacheKey, JSON.stringify(flights), 300);

    return flights;
  }

  static async getFlightById(id: string): Promise<Flight | null> {
    return flightRepo().findOne({ where: { id } });
  }

  static async getPopularRoutes(): Promise<any[]> {
    const routes = await flightRepo()
      .createQueryBuilder("flight")
      .select("flight.origin", "origin")
      .addSelect("flight.originCity", "originCity")
      .addSelect("flight.destination", "destination")
      .addSelect("flight.destinationCity", "destinationCity")
      .addSelect("MIN(flight.displayPrice)", "minPrice")
      .where("flight.isAvailable = true")
      .andWhere("flight.departureDate > NOW()")
      .groupBy("flight.origin, flight.originCity, flight.destination, flight.destinationCity")
      .orderBy("COUNT(*)", "DESC")
      .limit(10)
      .getRawMany();

    return routes;
  }
}
