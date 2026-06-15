// ─── تایپ‌های مشترک سیستم ─────────────────────────

export interface FlightSearchParams {
  origin: string;          // IATA code: THR
  destination: string;     // IATA code: MHD
  departureDate: string;   // YYYY-MM-DD
  returnDate?: string;     // برای رفت‌وبرگشت
  adults: number;
  children?: number;
  infants?: number;
  cabinClass?: 'economy' | 'business' | 'first';
  currency?: string;       // IRR by default
}

export interface FlightResult {
  // شناسایی
  id: string;
  source: string;          // amadeus, duffel, alibaba, mock, ...
  externalId: string;      // ID در سیستم منبع

  // ایرلاین
  airline: {
    code: string;
    name: string;
    logo?: string;
  };

  // پرواز
  flightNumber: string;
  aircraftType?: string;

  // مبدا/مقصد
  origin: {
    code: string;
    name: string;
    city: string;
    terminal?: string;
  };
  destination: {
    code: string;
    name: string;
    city: string;
    terminal?: string;
  };

  // زمان
  departureTime: string;   // ISO 8601
  arrivalTime: string;     // ISO 8601
  duration: number;        // دقیقه

  // قیمت
  basePrice: number;       // ریال - قیمت اصلی از منبع
  markup: number;          // ریال - سود ما
  finalPrice: number;      // ریال - قیمت نهایی به کاربر
  currency: string;        // IRR

  // ظرفیت
  remainingSeats: number;
  cabinClass: 'economy' | 'business' | 'first';

  // امکانات
  baggageAllowance?: number;  // کیلوگرم
  refundable: boolean;
  
  // نوع پرواز
  flightType: 'system' | 'charter';
  purchaseType: 'direct' | 'affiliate';
  affiliateUrl?: string;   // برای purchaseType=affiliate

  // متادیتا
  scrapedAt: string;       // ISO 8601
  validUntil: string;      // ISO 8601 - تا کی این قیمت معتبره
}

export interface FlightProvider {
  name: string;
  enabled: boolean;
  search(params: FlightSearchParams): Promise<FlightResult[]>;
  isAvailable(): Promise<boolean>;
}

export interface AggregatedResult {
  flights: FlightResult[];
  sources: {
    name: string;
    count: number;
    duration: number;     // میلی‌ثانیه
    error?: string;
  }[];
  totalDuration: number;
  cached: boolean;
}
