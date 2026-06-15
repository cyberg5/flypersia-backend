import axios from 'axios';
import { FlightProvider, FlightResult, FlightSearchParams } from '../../types/flight.types';
import { logger } from '../../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * Alibaba Adapter - HTTP API
 * جستجوی مستقیم از API داخلی علی‌بابا (بدون Puppeteer)
 */
export class AlibabaAdapter implements FlightProvider {
  name = 'alibaba';
  enabled = true;

  private readonly searchUrl = 'https://ws.alibaba.ir/api/v2/flights/domestic/available';
  private readonly intlUrl = 'https://ws.alibaba.ir/api/v1/flights/international/available';

  private readonly AIRLINES: Record<string, string> = {
    'W5': 'ماهان', 'IR': 'ایران ایر', 'EP': 'آسمان', 'ZV': 'زاگرس',
    'QB': 'قشم ایر', 'IV': 'کاسپین', 'HH': 'تابان', 'JI': 'معراج',
    'SE': 'ساها', 'NV': 'نفت', 'I3': 'آتا', 'B9': 'ایران ایرتور',
    'Y9': 'کیش ایر', 'XT': 'آریا',
  };

  private readonly CITIES: Record<string, string> = {
    'THR': 'تهران', 'MHD': 'مشهد', 'IFN': 'اصفهان', 'SYZ': 'شیراز',
    'TBZ': 'تبریز', 'KIH': 'کیش', 'AWZ': 'اهواز', 'BND': 'بندرعباس',
    'KER': 'کرمان', 'RAS': 'رشت', 'OMH': 'ارومیه', 'AZD': 'یزد',
    'BUZ': 'بوشهر', 'ABD': 'آبادان', 'ZBR': 'چابهار',
    'IST': 'استانبول', 'DXB': 'دبی', 'DOH': 'دوحه',
  };

  async search(params: FlightSearchParams): Promise<FlightResult[]> {
    try {
      logger.info(`🌐 Alibaba: جستجوی ${params.origin} → ${params.destination}`);

      const response = await axios.post(
        this.searchUrl,
        {
          origin: params.origin,
          destination: params.destination,
          departureDate: params.departureDate,
          adult: params.adults,
          child: params.children || 0,
          infant: params.infants || 0,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'User-Agent': 'Mozilla/5.0 (Linux; Android 12; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
            'Accept-Language': 'fa-IR,fa;q=0.9,en;q=0.8',
            'Origin': 'https://www.alibaba.ir',
            'Referer': 'https://www.alibaba.ir/',
          },
          timeout: 20000,
        }
      );

      const departing = response.data?.result?.departing || 
                        response.data?.data?.departing ||
                        response.data?.departing ||
                        response.data?.result ||
                        [];

      const flights = Array.isArray(departing) ? departing : [];
      logger.info(`✅ Alibaba: ${flights.length} پرواز یافت شد`);
      return this.transformResults(flights, params);
    } catch (e: any) {
      logger.warn(`⚠️  Alibaba API error: ${e.response?.status || e.message}`);
      
      // اگه API اصلی نشد، fallback
      return this.searchFallback(params);
    }
  }

  private async searchFallback(params: FlightSearchParams): Promise<FlightResult[]> {
    try {
      // Fallback: API دوم علی‌بابا
      const url = `https://api.alibaba.ir/api/v1/flights/available?from=${params.origin}&to=${params.destination}&date=${params.departureDate}&adult=${params.adults}&child=${params.children || 0}&infant=${params.infants || 0}`;
      
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36',
          'Accept': 'application/json',
        },
        timeout: 15000,
      });

      const flights = response.data?.flights || response.data?.data || [];
      return this.transformResults(Array.isArray(flights) ? flights : [], params);
    } catch (e: any) {
      logger.warn(`⚠️  Alibaba fallback also failed: ${e.message}`);
      return [];
    }
  }

  private transformResults(flights: any[], params: FlightSearchParams): FlightResult[] {
    const results: FlightResult[] = [];

    for (const f of flights) {
      try {
        const priceFields = [
          f.adultPrice, f.price, f.airlineFare?.adult, 
          f.priceDetail?.adult, f.totalPrice, f.amount,
        ];
        const basePrice = this.findPrice(priceFields);
        if (basePrice <= 0) continue;

        const airlineCode = f.airlineCode || f.airline?.code || f.marketingCarrier || '';
        const flightNum = f.flightNumber || f.flightNo || f.flight_number || '';
        
        const depTime = f.departureTime || f.departure?.time || f.leaveDateTime || '';
        const arrTime = f.arrivalTime || f.arrival?.time || f.arriveDateTime || '';
        const dur = parseInt(f.duration || f.flightDuration || '90');

        const affiliateUrl = `https://www.alibaba.ir/flights/${params.origin}-${params.destination}?departing=${params.departureDate}&adult=${params.adults}&child=${params.children || 0}&infant=${params.infants || 0}`;

        results.push({
          id: uuidv4(),
          source: 'alibaba',
          externalId: f.id || `ali-${airlineCode}-${flightNum}`,
          airline: {
            code: airlineCode,
            name: this.AIRLINES[airlineCode] || f.airlineName || f.airline?.name || airlineCode,
            logo: f.airlineLogo || `https://cdn.alibaba.ir/ostovar/air-lines-logo/${airlineCode}.png`,
          },
          flightNumber: flightNum,
          aircraftType: f.aircraftType || f.aircraft,
          origin: {
            code: params.origin,
            name: params.origin,
            city: this.CITIES[params.origin] || params.origin,
          },
          destination: {
            code: params.destination,
            name: params.destination,
            city: this.CITIES[params.destination] || params.destination,
          },
          departureTime: depTime || params.departureDate,
          arrivalTime: arrTime || params.departureDate,
          duration: dur,
          basePrice,
          markup: 0,
          finalPrice: basePrice,
          currency: 'IRR',
          remainingSeats: parseInt(f.capacity || f.seat || f.availableSeat || '9'),
          cabinClass: params.cabinClass || 'economy',
          baggageAllowance: parseInt(f.baggage || f.baggageAllowance || '20'),
          refundable: f.refundable !== false,
          flightType: f.isCharter || f.charter ? 'charter' : 'system',
          purchaseType: 'affiliate',
          affiliateUrl,
          scrapedAt: new Date().toISOString(),
          validUntil: new Date(Date.now() + 10 * 60000).toISOString(),
        });
      } catch (e) {
        // skip bad records
      }
    }

    return results;
  }

  private findPrice(candidates: any[]): number {
    for (const p of candidates) {
      if (p == null) continue;
      const val = typeof p === 'number' ? p : parseInt(String(p).replace(/[^0-9]/g, ''));
      if (val > 100000) return val; // حداقل ۱۰۰ هزار ریال
    }
    return 0;
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }
}
