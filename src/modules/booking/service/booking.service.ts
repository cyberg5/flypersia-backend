import { AppDataSource } from "../../../config/database";
import { Booking, BookingStatus } from "../../../entities/Booking";
import { Flight } from "../../../entities/Flight";
import { Passenger } from "../../../entities/Passenger";
import { CreateBookingDTO } from "../dto/booking.dto";
import { generateBookingCode, generatePNR } from "../../../utils/bookingCode";
import { MarkupCalculator } from "../../../utils/markup";

const bookingRepo = () => AppDataSource.getRepository(Booking);
const flightRepo = () => AppDataSource.getRepository(Flight);

export class BookingService {
  static async createBooking(userId: string, dto: CreateBookingDTO): Promise<Booking> {
    const flight = await flightRepo().findOne({ where: { id: dto.flightId } });
    if (!flight) throw new Error("پرواز مورد نظر یافت نشد");
    if (!flight.isAvailable) throw new Error("این پرواز دیگر موجود نیست");

    const totalPassengers = dto.adultCount + (dto.childCount || 0);
    if (flight.remainingSeats < totalPassengers) {
      throw new Error("تعداد صندلی‌های باقی‌مانده کافی نیست");
    }

    // محاسبه قیمت
    const adultPrice = flight.displayPrice * dto.adultCount;
    const childPrice = Math.floor(flight.displayPrice * 0.7) * (dto.childCount || 0);
    const infantPrice = Math.floor(flight.displayPrice * 0.1) * (dto.infantCount || 0);
    const totalPrice = adultPrice + childPrice + infantPrice;

    const totalBaseAdult = flight.basePrice * dto.adultCount;
    const totalBaseChild = Math.floor(flight.basePrice * 0.7) * (dto.childCount || 0);
    const totalBaseInfant = Math.floor(flight.basePrice * 0.1) * (dto.infantCount || 0);
    const totalBasePrice = totalBaseAdult + totalBaseChild + totalBaseInfant;
    const totalMarkup = totalPrice - totalBasePrice;

    // ساخت رزرو
    const booking = bookingRepo().create({
      bookingCode: generateBookingCode(),
      userId,
      flightId: dto.flightId,
      returnFlightId: dto.returnFlightId,
      totalBasePrice,
      totalMarkup,
      totalPrice,
      adultCount: dto.adultCount,
      childCount: dto.childCount || 0,
      infantCount: dto.infantCount || 0,
      status: BookingStatus.PENDING,
      contactMobile: dto.contactMobile,
      contactEmail: dto.contactEmail,
    });

    // ذخیره مسافران
    booking.passengers = dto.passengers.map(p => {
      const passenger = new Passenger();
      passenger.firstNameFa = p.firstNameFa;
      passenger.lastNameFa = p.lastNameFa;
      passenger.firstNameEn = p.firstNameEn;
      passenger.lastNameEn = p.lastNameEn;
      passenger.nationalCode = p.nationalCode;
      passenger.passportNumber = p.passportNumber;
      passenger.passportExpiry = p.passportExpiry ? new Date(p.passportExpiry) : undefined;
      passenger.birthDate = new Date(p.birthDate);
      passenger.gender = p.gender as any;
      passenger.passengerType = p.passengerType as any;
      passenger.mobile = p.mobile;
      return passenger;
    });

    const savedBooking = await bookingRepo().save(booking);
    return savedBooking;
  }

  static async getBookingByCode(bookingCode: string): Promise<Booking | null> {
    return bookingRepo().findOne({
      where: { bookingCode },
      relations: ["flight", "passengers", "payments"]
    });
  }

  static async getUserBookings(userId: string): Promise<Booking[]> {
    return bookingRepo().find({
      where: { userId },
      relations: ["flight", "passengers"],
      order: { createdAt: "DESC" }
    });
  }

  static async updateBookingStatus(bookingId: string, status: BookingStatus, pnrCode?: string): Promise<void> {
    const update: any = { status };
    if (pnrCode) update.pnrCode = pnrCode;
    await bookingRepo().update(bookingId, update);
  }
}
