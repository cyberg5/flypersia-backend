import { Request, Response } from "express";
import { BookingService } from "../service/booking.service";
import { AuthRequest } from "../../../middlewares/auth.middleware";

export class BookingController {
  static async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const booking = await BookingService.createBooking(req.userId!, req.body);
      res.status(201).json({ success: true, data: booking });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async getByCode(req: Request, res: Response): Promise<void> {
    try {
      const booking = await BookingService.getBookingByCode(req.params.code);
      if (!booking) {
        res.status(404).json({ success: false, message: "رزرو یافت نشد" });
        return;
      }
      res.status(200).json({ success: true, data: booking });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async myBookings(req: AuthRequest, res: Response): Promise<void> {
    try {
      const bookings = await BookingService.getUserBookings(req.userId!);
      res.status(200).json({ success: true, data: bookings });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }
}
