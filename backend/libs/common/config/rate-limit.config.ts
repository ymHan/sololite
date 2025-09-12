import { ConfigService } from '@nestjs/config';
import { RateLimitOptions } from '../guards/rate-limit.guard';

export interface RateLimitConfig {
  enabled: boolean;
  defaultOptions: RateLimitOptions;
  cleanupInterval: number; // seconds
  maxMemoryEntries: number;
}

export const getRateLimitConfig = (configService: ConfigService): RateLimitConfig => {
  return {
    enabled: configService.get('RATE_LIMIT_ENABLED', 'true') === 'true',
    defaultOptions: {
      ttl: configService.get('RATE_LIMIT_TTL', 60),
      limit: configService.get('RATE_LIMIT_LIMIT', 100),
    },
    cleanupInterval: configService.get('RATE_LIMIT_CLEANUP_INTERVAL', 300), // 5 minutes
    maxMemoryEntries: configService.get('RATE_LIMIT_MAX_MEMORY_ENTRIES', 10000),
  };
};

export const RATE_LIMIT_CONFIG_KEY = 'RATE_LIMIT_CONFIG';
