import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { aggregatorService } from '../services/aggregator.service';
import { logger } from '../utils/logger';

const router = Router();

const searchSchema = z.object({
  origin: z.string().length(3),
  destination: z.string().length(3),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  adults: z.number().int().min(1).max(9),
  children: z.number().int().min(0).max(9).optional(),
  infants: z.number().int().min(0).max(4).optional(),
  cabinClass: z.enum(['economy', 'business', 'first']).optional(),
});

// POST /api/flights/search
router.post('/search', async (req: Request, res: Response) => {
  try {
    const params = searchSchema.parse(req.body);
    const result = await aggregatorService.search(params);
    res.json({ success: true, data: result });
  } catch (e: any) {
    logger.error('Search error:', e);
    if (e.name === 'ZodError') {
      return res.status(400).json({ success: false, error: 'پارامترهای نامعتبر', details: e.errors });
    }
    res.status(500).json({ success: false, error: e.message });
  }
});

// GET /api/flights/providers - وضعیت providers
router.get('/providers', async (_req: Request, res: Response) => {
  const { MockAdapter } = await import('../adapters/mock/mock.adapter');
  const { AmadeusAdapter } = await import('../adapters/amadeus/amadeus.adapter');
  const { TravelPayoutsAdapter } = await import('../adapters/travelpayouts/travelpayouts.adapter');

  const providers = [
    new MockAdapter(),
    new AmadeusAdapter(),
    new TravelPayoutsAdapter(),
  ];

  const status = await Promise.all(providers.map(async p => ({
    name: p.name,
    enabled: p.enabled,
    available: p.enabled ? await p.isAvailable() : false,
  })));

  res.json({ success: true, data: status });
});

export default router;
