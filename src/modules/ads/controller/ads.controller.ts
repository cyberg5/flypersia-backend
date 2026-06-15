import { Request, Response } from "express";
import { AdsService } from "../service/ads.service";
import { AdTrigger } from "../../../entities/Ad";

export class AdsController {
  static async getAds(req: Request, res: Response): Promise<void> {
    try {
      const { trigger, destinationCity } = req.query;
      const ads = await AdsService.getAdsByTrigger(
        trigger as AdTrigger,
        destinationCity as string
      );
      res.status(200).json({ success: true, data: ads });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async trackClick(req: Request, res: Response): Promise<void> {
    try {
      await AdsService.trackClick(req.params.id);
      res.status(200).json({ success: true });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async postBookingOffers(req: Request, res: Response): Promise<void> {
    try {
      const { destinationCity } = req.params;
      const ads = await AdsService.getPostBookingOffers(destinationCity);
      res.status(200).json({ success: true, data: ads });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }
}
