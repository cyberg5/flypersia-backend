import { AppDataSource } from "../../../config/database";
import { Payment, PaymentStatus, PaymentGateway } from "../../../entities/Payment";
import { Booking, BookingStatus } from "../../../entities/Booking";
import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const paymentRepo = () => AppDataSource.getRepository(Payment);
const bookingRepo = () => AppDataSource.getRepository(Booking);

export class PaymentService {
  static async initiatePayment(bookingId: string): Promise<{ paymentUrl: string; authority: string }> {
    const booking = await bookingRepo().findOne({ where: { id: bookingId } });
    if (!booking) throw new Error("رزرو یافت نشد");
    if (booking.status !== BookingStatus.PENDING) throw new Error("وضعیت رزرو برای پرداخت مناسب نیست");

    // ساخت پرداخت زرین‌پال
    const amount = booking.totalPrice; // ریال
    const response = await axios.post("https://api.zarinpal.com/pg/v4/payment/request.json", {
      merchant_id: process.env.ZARINPAL_MERCHANT_ID,
      amount: Math.floor(amount / 10), // تومان
      callback_url: `${process.env.BACKEND_URL || "http://localhost:3000"}/api/payment/verify`,
      description: `خرید بلیط پرواز - کد رزرو: ${booking.bookingCode}`,
      metadata: { mobile: booking.contactMobile, email: booking.contactEmail }
    });

    if (response.data.data.code !== 100) {
      throw new Error("خطا در اتصال به درگاه پرداخت");
    }

    const authority = response.data.data.authority;

    // ذخیره رکورد پرداخت
    const payment = paymentRepo().create({
      bookingId: booking.id,
      amount: booking.totalPrice,
      gateway: PaymentGateway.ZARINPAL,
      status: PaymentStatus.INITIATED,
      authority,
    });
    await paymentRepo().save(payment);

    // بروزرسانی وضعیت رزرو
    await bookingRepo().update(booking.id, { status: BookingStatus.PAYMENT_PENDING });

    return {
      paymentUrl: `https://www.zarinpal.com/pg/StartPay/${authority}`,
      authority,
    };
  }

  static async verifyPayment(authority: string, status: string): Promise<{
    success: boolean; booking?: Booking; refId?: string
  }> {
    const payment = await paymentRepo().findOne({
      where: { authority },
      relations: ["booking"]
    });

    if (!payment) throw new Error("تراکنش یافت نشد");

    if (status !== "OK") {
      payment.status = PaymentStatus.FAILED;
      await paymentRepo().save(payment);
      await bookingRepo().update(payment.bookingId, { status: BookingStatus.CANCELLED });
      return { success: false };
    }

    // تأیید با زرین‌پال
    const response = await axios.post("https://api.zarinpal.com/pg/v4/payment/verify.json", {
      merchant_id: process.env.ZARINPAL_MERCHANT_ID,
      amount: Math.floor(payment.amount / 10),
      authority,
    });

    if (response.data.data.code === 100 || response.data.data.code === 101) {
      payment.status = PaymentStatus.SUCCESS;
      payment.refId = response.data.data.ref_id?.toString();
      payment.cardNumber = response.data.data.card_pan;
      payment.gatewayResponse = response.data.data;
      await paymentRepo().save(payment);

      // بروزرسانی رزرو به تأیید شده
      await bookingRepo().update(payment.bookingId, {
        status: BookingStatus.CONFIRMED
      });

      const booking = await bookingRepo().findOne({
        where: { id: payment.bookingId },
        relations: ["flight", "passengers"]
      });

      return { success: true, booking: booking!, refId: payment.refId };
    } else {
      payment.status = PaymentStatus.FAILED;
      payment.gatewayResponse = response.data;
      await paymentRepo().save(payment);
      return { success: false };
    }
  }
}
