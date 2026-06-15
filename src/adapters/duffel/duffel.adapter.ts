import axios, { AxiosInstance } from 'axios';
import { FlightProvider, FlightResult, FlightSearchParams } from '../../types/flight.types';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * Duffel Adapter
 * https://duffel.com/docs
 */
export class DuffelAdapter implements FlightProvider {
  name = 'duffel';
  enabled = env.providers.duffel.enabled;

  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.providers.duffel.baseUrl,
      timeout: 20000,
      headers: {
        'Authorization': `Bearer ${env.providers.duffel.apiKey}`,
        'Duffel-Version': 'v2',
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });
  }

  async search(params: FlightSearchParams): Promise<FlightResult[]> {
    try {
      const passengers: any[] = [];
      for (let i = 0; i < params.adults; i++) passengers.push({ type: 'adult' });
      for (let i = 0; i < (params.children || 0); i++) passengers.push({ type: 'child' });
      for (let i = 0; i < (params.infants || 0); i++) passengers.push({ type: 'infant_without_seat' });

      const slices: any[] = [
        {
          origin: params.origin,
          destination: params.destination,
          departure_date: params.departureDate,
        },
      ];

      if (params.returnDate) {
        slices.push({
          origin: params.destination,
          destination: params.origin,
          departure_date: params.returnDate,
        });
      }

      const offerRequestResponse = await this.client.post('/air/offer_requests', {
        data: {
          slices,
          passengers,
          cabin_class: params.cabinClass || 'economy',
        },
      });

      const offerRequestId = offerRequestResponse.data?.data?.id;
      if (!offerRequestId) return [];

      const offersResponse = await this.client.get('/air/offers', {
        params: {
          offer_request_id: offerRequestId,
          limit: 50,
          sort: 'total_amount',
        },
      });

      const offers = offersResponse.data?.data || [];
      return this.transformResults(offers, params);
    } catch (e: any) {
      logger.error(`❌ Duffel error: ${e.response?.data?.errors?.[0]?.message || e.message}`);
      return [];
    }
  }

  private transformResults(offers: any[], params: FlightSearchParams): FlightResult[] {
    const results: FlightResult[] = [];
    const currencyRate: Record<string, number> = {
      USD: 80000,
      EUR: 87000,
      GBP: 100000,
      AED: 21800,
    };

    for (const offer of offers) {
      try {
        const slice = offer.slices?.[0];
        const segment = slice?.segments?.[0];
        if (!segment) continue;

        const amount = parseFloat(offer.total_amount || 0);
        const currency = offer.total_currency || 'USD';
        const rate = currencyRate[currency] || 80000;
        const basePrice = Math.round(amount * rate);

        results.push({
          id: uuidv4(),
          source: 'duffel',
          externalId: offer.id,
          airline: {
            code: segment.marketing_carrier?.iata_code || '',
            name: segment.marketing_carrier?.name || 'نامشخص',
            logo: segment.marketing_carrier?.logo_symbol_url,
          },
          flightNumber: `${segment.marketing_carrier?.iata_code} ${segment.marketing_carrier_flight_number}`,
          aircraftType: segment.aircraft?.name,
          origin: {
            code: segment.origin?.iata_code,
            name: segment.origin?.name,
            city: segment.origin?.city_name,
            terminal: segment.origin_terminal,
          },
          destination: {
            code: segment.destination?.iata_code,
            name: segment.destination?.name,
            city: segment.destination?.city_name,
            terminal: segment.destination_terminal,
          },
          departureTime: segment.departing_at,
          arrivalTime: segment.arriving_at,
          duration: this.parseDuration(slice.duration),
          basePrice,
          markup: 0,
          finalPrice: basePrice,
          currency: 'IRR',
          remainingSeats: 9,
          cabinClass: (params.cabinClass as any) || 'economy',
          baggageAllowance: 20,
          refundable: offer.conditions?.refund_before_departure?.allowed || false,
          flightType: 'system',
          purchaseType: 'direct',
          scrapedAt: new Date().toISOString(),
          validUntil: offer.expires_at || new Date(Date.now() + 5 * 60000).toISOString(),
        });
      } catch (e) {
        logger.warn('خطا در پردازش Duffel offer:', e);
      }
    }

    return results;
  }

  private parseDuration(duration: string): number {
    if (!duration) return 0;
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
    if (!match) return 0;
    const hours = parseInt(match[1] || '0', 10);
    const minutes = parseInt(match[2] || '0', 10);
    return hours * 60 + minutes;
  }

  async isAvailable(): Promise<boolean> {
    try {
      await this.client.get('/air/airlines', { params: { limit: 1 } });
      return true;
    } catch {
      return false;
    }
  }
}
