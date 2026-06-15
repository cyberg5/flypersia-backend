import { env } from '../config/env';
import { FlightResult } from '../types/flight.types';

export class MarkupService {
  /**
   * اضافه کردن Markup به قیمت پرواز
   * می‌توان قوانین پیچیده‌تر اضافه کرد (مثل markup متفاوت برای خارجی/داخلی)
   */
  static applyMarkup(flight: FlightResult): FlightResult {
    const basePrice = flight.basePrice;
    
    // محاسبه markup
    let markup = 0;
    
    // اگر پرواز داخلی است (هردو شهر در ایران)
    const isDomestic = this.isDomesticFlight(flight.origin.code, flight.destination.code);
    
    if (isDomestic) {
      // داخلی: 5% + 50,000 تومان ثابت
      markup = Math.round(basePrice * 0.05) + 50000;
    } else {
      // خارجی: 3% + 100,000 تومان ثابت
      markup = Math.round(basePrice * 0.03) + 100000;
    }
    
    // اگر چارتری است، سود کمی بیشتر
    if (flight.flightType === 'charter') {
      markup += 30000;
    }
    
    return {
      ...flight,
      markup,
      finalPrice: basePrice + markup,
    };
  }

  private static isDomesticFlight(origin: string, destination: string): boolean {
    const iranAirports = [
      'IKA', 'THR', 'MHD', 'IFN', 'SYZ', 'TBZ', 'KIH', 'AWZ',
      'BND', 'KER', 'RAS', 'OMH', 'AZD', 'BUZ', 'ABD', 'ZBR',
      'KSH', 'ADU', 'GBT', 'BJB', 'XBJ', 'IHR', 'NSH', 'CKT',
    ];
    return iranAirports.includes(origin) && iranAirports.includes(destination);
  }
}
