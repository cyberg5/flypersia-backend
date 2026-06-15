import axios, { AxiosInstance } from 'axios';
import { FlightProvider, FlightResult, FlightSearchParams } from '../../types/flight.types';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { v4 as uuidv4 } from 'uuid';

export class AmadeusAdapter implements FlightProvider {
  name = 'amadeus';
  enabled = env.providers.amadeus.enabled;
  
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor() {
    this.client = axios.create({
      baseURL: env.providers.amadeus.baseUrl,
      timeout: 15000,
    });
  }

  private async getAccessToken(): Promise<string> {
    // اگر توکن هنوز معتبره، همینو برگردون
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    try {
      const response = await this.client.post(
        '/v1/security/oauth2/token',
        new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: env.providers.amadeus.apiKey,
          client_secret: env.providers.amadeus.apiSecret,
        }),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        }
      );

      this.accessToken = response.data.access_token;
      this.tokenExpiry = Date.now() + (response.data.expires_in - 60) * 1000;
      
      logger.info('✅ Amadeus token دریافت شد');
      return this.accessToken!;
    } catch (e: any) {
      logger.error('❌ خطا در دریافت Amadeus token:', e.message);
      throw e;
    }
  }

  async search(params: FlightSearchParams): Promise<FlightResult[]> {
    try {
      const token = await this.getAccessToken();
      
      const response = await this.client.get('/v2/shopping/flight-offers', {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          originLocationCode: params.origin,
          destinationLocationCode: params.destination,
          departureDate: params.departureDate,
          returnDate: params.returnDate,
          adults: params.adults,
          children: params.children || 0,
          infants: params.infants || 0,
          travelClass: this.mapCabinClass(params.cabinClass),
          currencyCode: 'USD',         // دلار (در سرور تبدیل به ریال)
          max: 50,
        },
      });

      return this.transformResults(response.data.data || [], params);
    } catch (e: any) {
      logger.error(`❌ Amadeus search error: ${e.message}`);
      return [];
    }
  }

  private transformResults(data: any[], params: FlightSearchParams): FlightResult[] {
    const results: FlightResult[] = [];
    const usdToIrr = 80000; // نرخ تقریبی - بعداً از API نرخ ارز می‌گیریم
    
    for (const offer of data) {
      try {
        const itinerary = offer.itineraries[0];
        const segment = itinerary.segments[0];
        const priceUsd = parseFloat(offer.price.total);
        const basePrice = Math.round(priceUsd * usdToIrr);
        
        results.push({
          id: uuidv4(),
          source: 'amadeus',
          externalId: offer.id,
          airline: {
            code: segment.carrierCode,
            name: segment.carrierCode, // بعداً از Dictionary می‌گیریم
          },
          flightNumber: `${segment.carrierCode} ${segment.number}`,
          aircraftType: segment.aircraft?.code,
          origin: {
            code: segment.departure.iataCode,
            name: segment.departure.iataCode,
            city: segment.departure.iataCode,
            terminal: segment.departure.terminal,
          },
          destination: {
            code: segment.arrival.iataCode,
            name: segment.arrival.iataCode,
            city: segment.arrival.iataCode,
            terminal: segment.arrival.terminal,
          },
          departureTime: segment.departure.at,
          arrivalTime: segment.arrival.at,
          duration: this.parseDuration(itinerary.duration),
          basePrice,
          markup: 0,
          finalPrice: basePrice,
          currency: 'IRR',
          remainingSeats: offer.numberOfBookableSeats || 9,
          cabinClass: params.cabinClass || 'economy',
          refundable: false,
          flightType: 'system',
          purchaseType: 'direct',
          scrapedAt: new Date().toISOString(),
          validUntil: new Date(Date.now() + 5 * 60000).toISOString(),
        });
      } catch (e) {
        logger.warn('خطا در پردازش یک نتیجه Amadeus:', e);
      }
    }
    
    return results;
  }

  private parseDuration(duration: string): number {
    // PT2H30M -> 150 minutes
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
    if (!match) return 0;
    const hours = parseInt(match[1] || '0', 10);
    const minutes = parseInt(match[2] || '0', 10);
    return hours * 60 + minutes;
  }

  private mapCabinClass(cabin?: string): string {
    switch (cabin) {
      case 'business': return 'BUSINESS';
      case 'first': return 'FIRST';
      default: return 'ECONOMY';
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      await this.getAccessToken();
      return true;
    } catch {
      return false;
    }
  }
}
