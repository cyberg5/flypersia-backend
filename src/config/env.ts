import dotenv from 'dotenv';
dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),

  supabase: {
    url: process.env.SUPABASE_URL || '',
    serviceKey: process.env.SUPABASE_SERVICE_KEY || '',
    anonKey: process.env.SUPABASE_ANON_KEY || '',
  },

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },

  providers: {
    amadeus: {
      enabled: process.env.AMADEUS_ENABLED === 'true',
      apiKey: process.env.AMADEUS_API_KEY || '',
      apiSecret: process.env.AMADEUS_API_SECRET || '',
      baseUrl: process.env.AMADEUS_BASE_URL || 'https://test.api.amadeus.com',
    },
    duffel: {
      enabled: process.env.DUFFEL_ENABLED === 'true',
      apiKey: process.env.DUFFEL_API_KEY || '',
      baseUrl: process.env.DUFFEL_BASE_URL || 'https://api.duffel.com',
    },
    travelpayouts: {
      enabled: process.env.TRAVELPAYOUTS_ENABLED === 'true',
      token: process.env.TRAVELPAYOUTS_TOKEN || '',
      marker: process.env.TRAVELPAYOUTS_MARKER || '',
    },
    aviationstack: {
      enabled: process.env.AVIATIONSTACK_ENABLED === 'true',
      key: process.env.AVIATIONSTACK_KEY || '',
    },
    sepehr360: {
      enabled: process.env.SEPEHR360_ENABLED === 'true',
      username: process.env.SEPEHR360_USERNAME || '',
      password: process.env.SEPEHR360_PASSWORD || '',
      baseUrl: process.env.SEPEHR360_BASE_URL || '',
    },
    parto: {
      enabled: process.env.PARTO_ENABLED === 'true',
      username: process.env.PARTO_USERNAME || '',
      password: process.env.PARTO_PASSWORD || '',
      baseUrl: process.env.PARTO_BASE_URL || '',
    },
    alibaba: {
      enabled: process.env.ALIBABA_SCRAPER_ENABLED === 'true',
    },
    mock: {
      enabled: process.env.MOCK_ENABLED !== 'false', // پیش‌فرض true
    },
  },

  markup: {
    percent: parseFloat(process.env.DEFAULT_MARKUP_PERCENT || '5'),
    fixed: parseInt(process.env.DEFAULT_MARKUP_FIXED || '50000', 10),
  },

  cache: {
    ttlSearch: parseInt(process.env.CACHE_TTL_SEARCH || '300', 10),
    ttlFlight: parseInt(process.env.CACHE_TTL_FLIGHT || '60', 10),
  },

  rateLimit: {
    window: parseInt(process.env.RATE_LIMIT_WINDOW || '60000', 10),
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  },
};
