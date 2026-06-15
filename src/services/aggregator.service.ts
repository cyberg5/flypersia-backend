import { FlightProvider, FlightResult, FlightSearchParams, AggregatedResult } from '../types/flight.types';
import { MockAdapter } from '../adapters/mock/mock.adapter';
import { DuffelAdapter } from '../adapters/duffel/duffel.adapter';
import { TravelPayoutsAdapter } from '../adapters/travelpayouts/travelpayouts.adapter';
import { AlibabaAdapter } from '../adapters/iranian/alibaba.adapter';
import { MarkupService } from './markup.service';
import { cacheService } from './cache.service';
import { env } from '../config/env';
import { logger } from '../utils/logger';

class AggregatorService {
  private providers: FlightProvider[] = [];

  constructor() {
    const allProviders: FlightProvider[] = [
      new AlibabaAdapter(),
      new DuffelAdapter(),
      new TravelPayoutsAdapter(),
      new MockAdapter(),
    ];

    this.providers = allProviders.filter(p => p.enabled);
    logger.info(`🎯 Providers فعال: ${this.providers.map(p => p.name).join(', ')}`);
  }

  async search(params: FlightSearchParams): Promise<AggregatedResult> {
    const startTime = Date.now();
    const cacheKey = this.buildCacheKey(params);

    const cached = await cacheService.get<AggregatedResult>(cacheKey);
    if (cached) {
      logger.debug(`💾 Cache hit: ${cacheKey}`);
      return { ...cached, cached: true };
    }

    const promises = this.providers.map(async (provider) => {
      const providerStart = Date.now();
      try {
        const results = await Promise.race([
          provider.search(params),
          new Promise<FlightResult[]>((_, reject) =>
            setTimeout(() => reject(new Error('Timeout')), 25000)
          ),
        ]);
        return {
          name: provider.name,
          results,
          duration: Date.now() - providerStart,
          error: undefined as string | undefined,
        };
      } catch (e: any) {
        return {
          name: provider.name,
          results: [],
          duration: Date.now() - providerStart,
          error: e.message,
        };
      }
    });

    const responses = await Promise.all(promises);

    let allFlights: FlightResult[] = [];
    const sources = responses.map(r => {
      allFlights.push(...r.results);
      return {
        name: r.name,
        count: r.results.length,
        duration: r.duration,
        error: r.error,
      };
    });

    // فقط به پروازهای واقعی (غیرMock) Markup اضافه کن
    allFlights = allFlights.map(f => {
      if (f.source === 'mock') return MarkupService.applyMarkup(f);
      return f; // قیمت واقعی رو دست نمی‌زنیم، فقط ارجاع می‌دیم
    });

    allFlights = this.deduplicateFlights(allFlights);
    allFlights.sort((a, b) => a.finalPrice - b.finalPrice);

    const result: AggregatedResult = {
      flights: allFlights,
      sources,
      totalDuration: Date.now() - startTime,
      cached: false,
    };

    await cacheService.set(cacheKey, result, env.cache.ttlSearch);

    logger.info(
      `🔍 Search: ${result.totalDuration}ms | ${allFlights.length} flights | ` +
      sources.map(s => `${s.name}:${s.count}${s.error ? '❌' : '✅'}`).join(' ')
    );

    return result;
  }

  private deduplicateFlights(flights: FlightResult[]): FlightResult[] {
    const seen = new Map<string, FlightResult>();
    for (const flight of flights) {
      const key = `${flight.flightNumber}-${flight.departureTime}-${flight.source}`;
      const existing = seen.get(key);
      if (!existing || flight.finalPrice < existing.finalPrice) {
        seen.set(key, flight);
      }
    }
    return Array.from(seen.values());
  }

  private buildCacheKey(params: FlightSearchParams): string {
    return `search:${params.origin}:${params.destination}:${params.departureDate}:${params.adults}:${params.cabinClass || 'eco'}`;
  }
}

export const aggregatorService = new AggregatorService();
