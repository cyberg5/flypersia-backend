import { FlightProvider, FlightResult, FlightSearchParams } from '../../types/flight.types';

/**
 * MrBilit Adapter - غیرفعال
 * این Adapter موقتاً غیرفعاله چون API عمومی نداره.
 * در آینده با اسکرپر سفارشی جایگزین می‌شه.
 */
export class MrBilitAdapter implements FlightProvider {
  name = 'mrbilit';
  enabled = false; // 🚫 غیرفعال

  async search(_params: FlightSearchParams): Promise<FlightResult[]> {
    return [];
  }

  async isAvailable(): Promise<boolean> {
    return false;
  }
}
