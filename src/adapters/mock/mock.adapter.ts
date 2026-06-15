import { FlightProvider, FlightResult, FlightSearchParams } from '../../types/flight.types';
import { v4 as uuidv4 } from 'uuid';

const AIRLINES = [
  { code: 'W5', name: 'ماهان', logo: 'https://example.com/logos/mahan.png' },
  { code: 'IR', name: 'ایران ایر', logo: 'https://example.com/logos/iranair.png' },
  { code: 'EP', name: 'آسمان', logo: 'https://example.com/logos/aseman.png' },
  { code: 'ZV', name: 'زاگرس', logo: 'https://example.com/logos/zagros.png' },
  { code: 'QB', name: 'قشم ایر', logo: 'https://example.com/logos/qeshm.png' },
  { code: 'IV', name: 'کاسپین', logo: 'https://example.com/logos/caspian.png' },
  { code: 'HH', name: 'تابان', logo: 'https://example.com/logos/taban.png' },
];

const AIRPORTS: Record<string, { name: string; city: string }> = {
  THR: { name: 'فرودگاه مهرآباد', city: 'تهران' },
  IKA: { name: 'امام خمینی', city: 'تهران' },
  MHD: { name: 'فرودگاه شهید هاشمی نژاد', city: 'مشهد' },
  IFN: { name: 'فرودگاه شهید بهشتی', city: 'اصفهان' },
  SYZ: { name: 'فرودگاه شهید دستغیب', city: 'شیراز' },
  KIH: { name: 'فرودگاه کیش', city: 'کیش' },
  TBZ: { name: 'فرودگاه تبریز', city: 'تبریز' },
  AWZ: { name: 'فرودگاه اهواز', city: 'اهواز' },
  IST: { name: 'فرودگاه استانبول', city: 'استانبول' },
  DXB: { name: 'فرودگاه دبی', city: 'دبی' },
};

export class MockAdapter implements FlightProvider {
  name = 'mock';
  enabled = fales;

  async search(params: FlightSearchParams): Promise<FlightResult[]> {
    // شبیه‌سازی delay شبکه
    await new Promise(r => setTimeout(r, 300));

    const results: FlightResult[] = [];
    const flightCount = 5 + Math.floor(Math.random() * 6);

    for (let i = 0; i < flightCount; i++) {
      const airline = AIRLINES[Math.floor(Math.random() * AIRLINES.length)];
      const origin = AIRPORTS[params.origin] || { name: params.origin, city: params.origin };
      const destination = AIRPORTS[params.destination] || { name: params.destination, city: params.destination };
      
      const departureHour = 6 + Math.floor(Math.random() * 16);
      const duration = 60 + Math.floor(Math.random() * 180);
      
      const departureDate = new Date(params.departureDate);
      departureDate.setHours(departureHour, Math.floor(Math.random() * 60), 0);
      
      const arrivalDate = new Date(departureDate.getTime() + duration * 60000);
      
      const basePrice = (8 + Math.floor(Math.random() * 30)) * 1_000_000; // 8M - 38M ریال
      const isCharter = Math.random() < 0.3;
      
      results.push({
        id: uuidv4(),
        source: 'mock',
        externalId: `MOCK-${airline.code}-${1000 + i}`,
        airline: {
          code: airline.code,
          name: airline.name,
          logo: airline.logo,
        },
        flightNumber: `${airline.code} ${1000 + Math.floor(Math.random() * 8999)}`,
        aircraftType: ['Airbus A320', 'Boeing 737', 'Fokker 100', 'MD-82'][Math.floor(Math.random() * 4)],
        origin: {
          code: params.origin,
          name: origin.name,
          city: origin.city,
        },
        destination: {
          code: params.destination,
          name: destination.name,
          city: destination.city,
        },
        departureTime: departureDate.toISOString(),
        arrivalTime: arrivalDate.toISOString(),
        duration,
        basePrice,
        markup: 0,         // در MarkupService محاسبه می‌شود
        finalPrice: basePrice,
        currency: 'IRR',
        remainingSeats: 1 + Math.floor(Math.random() * 50),
        cabinClass: params.cabinClass || 'economy',
        baggageAllowance: [20, 25, 30][Math.floor(Math.random() * 3)],
        refundable: Math.random() > 0.3,
        flightType: isCharter ? 'charter' : 'system',
        purchaseType: isCharter && Math.random() > 0.5 ? 'affiliate' : 'direct',
        affiliateUrl: isCharter ? `https://alibaba.ir/flights/${airline.code}-${1000 + i}` : undefined,
        scrapedAt: new Date().toISOString(),
        validUntil: new Date(Date.now() + 5 * 60000).toISOString(),
      });
    }

    return results;
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }
}
