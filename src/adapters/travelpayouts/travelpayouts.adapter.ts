import axios from 'axios';
import { FlightProvider, FlightResult, FlightSearchParams } from '../../types/flight.types';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { v4 as uuidv4 } from 'uuid';

export class TravelPayoutsAdapter implements FlightProvider {
  name = 'travelpayouts';
  enabled = env.providers.travelpayouts.enabled;

  async search(params: FlightSearchParams): Promise<FlightResult[]> {
    try {
      // TravelPayouts API: aviasales prices
      const response = await axios.get(
        'https://api.travelpayouts.com/aviasales/v3/prices_for_dates',
        {
          params: {
            origin: params.origin,
            destination: params.destination,
            departure_at: params.departureDate,
            return_at: params.returnDate,
            unique: false,
            sorting: 'price',
            direct: false,
            limit: 30,
            currency: 'rub',
            token: env.providers.travelpayouts.token,
          },
          timeout: 15000,
        }
      );

      return this.transformResults(response.data.data || []);
    } catch (e: any) {
      logger.error(`❌ TravelPayouts search error: ${e.message}`);
      return [];
    }
  }

  private transformResults(data: any[]): FlightResult[] {
    const rubToIrr = 1000; // نرخ تقریبی روبل به ریال
    
    return data.map(item => {
      const basePrice = Math.round(item.price * rubToIrr);
      const affiliateUrl = `https://aviasales.com${item.link}?marker=${env.providers.travelpayouts.marker}`;
      
      return {
        id: uuidv4(),
        source: 'travelpayouts',
        externalId: `TP-${item.flight_number}-${item.departure_at}`,
        airline: {
          code: item.airline,
          name: item.airline,
        },
        flightNumber: `${item.airline} ${item.flight_number}`,
        origin: {
          code: item.origin,
          name: item.origin,
          city: item.origin,
        },
        destination: {
          code: item.destination,
          name: item.destination,
          city: item.destination,
        },
        departureTime: item.departure_at,
        arrivalTime: item.return_at || item.departure_at,
        duration: item.duration || 120,
        basePrice,
        markup: 0,
        finalPrice: basePrice,
        currency: 'IRR',
        remainingSeats: 9,
        cabinClass: 'economy',
        refundable: false,
        flightType: 'system',
        purchaseType: 'affiliate',
        affiliateUrl,
        scrapedAt: new Date().toISOString(),
        validUntil: new Date(Date.now() + 30 * 60000).toISOString(),
      } as FlightResult;
    });
  }

  async isAvailable(): Promise<boolean> {
    return !!env.providers.travelpayouts.token;
  }
}
