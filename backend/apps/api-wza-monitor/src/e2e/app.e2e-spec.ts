import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('WZA Monitor (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/monitor/health (GET) - should return system health', () => {
    return request(app.getHttpServer())
      .get('/monitor/health')
      .expect(200);
  });

  it('/monitor/services (GET) - should return services status', () => {
    return request(app.getHttpServer())
      .get('/monitor/services')
      .expect(200);
  });

  it('/monitor/services/:name (GET) - should return specific service status', () => {
    return request(app.getHttpServer())
      .get('/monitor/services/api-gateway')
      .expect(200);
  });

  it('/monitor/audit-logs (GET) - should return audit logs', () => {
    return request(app.getHttpServer())
      .get('/monitor/audit-logs')
      .expect(200);
  });

  afterAll(async () => {
    await app.close();
  });
});
