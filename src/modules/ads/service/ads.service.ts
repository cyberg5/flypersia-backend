import { AppDataSource } from "../../../config/database";
import { Ad, AdTrigger, AdType } from "../../../entities/Ad";

const adRepo = () => AppDataSource.getRepository(Ad);

export class AdsService {
  static async getAdsByTrigger(trigger: AdTrigger, destinationCity?: string): Promise<Ad[]> {
    const queryBuilder = adRepo()
      .createQueryBuilder("ad")
      .where("ad.isActive = :active", { active: true })
      .andWhere("ad.trigger = :trigger", { trigger });

    // اگر تریگر post_booking باشد، تبلیغات مرتبط با شهر مقصد
    if (trigger === AdTrigger.POST_BOOKING && destinationCity) {
      queryBuilder.andWhere(
        "(ad.destinationCity = :city OR ad.destinationCity IS NULL)",
        { city: destinationCity }
      );
    }

    // بررسی تاریخ
    queryBuilder.andWhere(
      "(ad.startDate IS NULL OR ad.startDate <= NOW())"
    ).andWhere(
      "(ad.endDate IS NULL OR ad.endDate >= NOW())"
    );

    const ads = await queryBuilder.orderBy("RANDOM()").limit(5).getMany();

    // افزایش شمارنده نمایش
    for (const ad of ads) {
      await adRepo().increment({ id: ad.id }, "impressions", 1);
    }

    return ads;
  }

  static async trackClick(adId: string): Promise<void> {
    await adRepo().increment({ id: adId }, "clicks", 1);
  }

  static async getPostBookingOffers(destinationCity: string): Promise<Ad[]> {
    return this.getAdsByTrigger(AdTrigger.POST_BOOKING, destinationCity);
  }
}
