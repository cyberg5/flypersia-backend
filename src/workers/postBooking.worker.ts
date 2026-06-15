import { AppDataSource } from "../config/database";
import { Booking, BookingStatus } from "../entities/Booking";
import { PdfService } from "../modules/pdf/service/pdf.service";
import { SmsService } from "../modules/sms/service/sms.service";
import { AdsService } from "../modules/ads/service/ads.service";
import { generatePNR } from "../utils/bookingCode";
import { AdTrigger } from "../entities/Ad";

const bookingRepo = () => AppDataSource.getRepository(Booking);

export class PostBookingWorker {
  static async processConfirmedBooking(bookingId: string): Promise<{
    pnr: string;
    ticketUrl: string;
    crossSellOffers: any[];
  }> {
    const booking = await bookingRepo().findOne({
      where: { id: bookingId },
      relations: ["flight", "passengers", "user"]
    });

    if (!booking) throw new Error("رزرو یافت نشد");

    // ۱. تولید PNR
    const pnrCode = generatePNR();
    booking.pnrCode = pnrCode;
    booking.status = BookingStatus.TICKET_ISSUED;

    // ۲. تولید PDF بلیط
    const ticketUrl = await PdfService.generateTicketPdf(booking);
    booking.ticketPdfUrl = ticketUrl;

    await bookingRepo().save(booking);

    // ۳. ارسال پیامک تأیید
    if (booking.contactMobile) {
      await SmsService.sendBookingConfirmation(
        booking.contactMobile,
        booking.bookingCode,
        pnrCode
      );
    }

    // ۴. تریگر تبلیغات Cross-sell
    const destinationCity = booking.flight?.destination || "";
    const crossSellOffers = await AdsService.getPostBookingOffers(destinationCity);

    console.log(`🎫 Ticket issued for booking ${booking.bookingCode} | PNR: ${pnrCode}`);

    return { pnr: pnrCode, ticketUrl, crossSellOffers };
  }
}
