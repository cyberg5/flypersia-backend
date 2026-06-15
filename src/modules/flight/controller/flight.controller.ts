import { Request, Response } from "express";
import { FlightService } from "../service/flight.service";

export class FlightController {
  static async search(req: Request, res: Response): Promise<void> {
    try {
      const flights = await FlightService.searchFlights(req.body);
      res.status(200).json({
        success: true,
        count: flights.length,
        data: flights
      });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const flight = await FlightService.getFlightById(req.params.id);
      if (!flight) {
        res.status(404).json({ success: false, message: "پرواز یافت نشد" });
        return;
      }
      res.status(200).json({ success: true, data: flight });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async popularRoutes(req: Request, res: Response): Promise<void> {
    try {
      const routes = await FlightService.getPopularRoutes();
      res.status(200).json({ success: true, data: routes });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }
}
