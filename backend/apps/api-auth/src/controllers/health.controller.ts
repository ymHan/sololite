import { Controller, Get, HttpStatus, HttpCode } from '@nestjs/common';
import { HealthCheckService, TypeOrmHealthIndicator, HealthCheck } from '@nestjs/terminus';
import { RedisHealthIndicator } from '@liaoliaots/nestjs-redis';
import { InjectRedis } from '@liaoliaots/nestjs-redis';
import Redis from 'ioredis';

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: TypeOrmHealthIndicator,
    @InjectRedis() private readonly redis: Redis,
    private redisHealthIndicator: RedisHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  @HttpCode(HttpStatus.OK)
  async check() {
    return this.health.check([
      () => this.db.pingCheck('database'),
      () => this.redisHealthIndicator.pingCheck('redis', { client: this.redis }),
    ]);
  }
}
