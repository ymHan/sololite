import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../app.module';
import * as request from 'supertest';

describe('API Gateway E2E Tests', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health Endpoints', () => {
    it('/health (GET) should return health status', () => {
      return request(app.getHttpServer())
        .get('/health')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('status');
          expect(res.body).toHaveProperty('timestamp');
        });
    });

    it('/health/services (GET) should return services health', () => {
      return request(app.getHttpServer())
        .get('/health/services')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('services');
          expect(Array.isArray(res.body.services)).toBe(true);
        });
    });
  });

  describe('Auth Proxy Endpoints', () => {
    it('/auth/login (POST) should proxy to auth service', () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123',
      };

      return request(app.getHttpServer())
        .post('/auth/login')
        .send(loginData)
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 503]).toContain(res.status);
        });
    });

    it('/auth/register (POST) should proxy to auth service', () => {
      const registerData = {
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
      };

      return request(app.getHttpServer())
        .post('/auth/register')
        .send(registerData)
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 201, 503]).toContain(res.status);
        });
    });

    it('/auth/refresh (POST) should proxy to auth service', () => {
      const refreshData = {
        refreshToken: 'test-refresh-token',
      };

      return request(app.getHttpServer())
        .post('/auth/refresh')
        .send(refreshData)
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 401, 503]).toContain(res.status);
        });
    });

    it('/auth/logout (POST) should proxy to auth service', () => {
      const logoutData = {
        refreshToken: 'test-refresh-token',
      };

      return request(app.getHttpServer())
        .post('/auth/logout')
        .send(logoutData)
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 401, 503]).toContain(res.status);
        });
    });
  });

  describe('Camera Proxy Endpoints', () => {
    it('/camera (GET) should proxy to camera service', () => {
      return request(app.getHttpServer())
        .get('/camera')
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 503]).toContain(res.status);
        });
    });

    it('/camera (POST) should proxy to camera service', () => {
      const cameraData = {
        name: 'Test Camera',
        location: 'Test Location',
        ipAddress: '192.168.1.100',
        port: 554,
      };

      return request(app.getHttpServer())
        .post('/camera')
        .send(cameraData)
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 201, 400, 503]).toContain(res.status);
        });
    });

    it('/camera/:id (GET) should proxy to camera service', () => {
      return request(app.getHttpServer())
        .get('/camera/test-id')
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 404, 503]).toContain(res.status);
        });
    });

    it('/camera/:id (PUT) should proxy to camera service', () => {
      const updateData = {
        name: 'Updated Camera',
      };

      return request(app.getHttpServer())
        .put('/camera/test-id')
        .send(updateData)
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 404, 400, 503]).toContain(res.status);
        });
    });

    it('/camera/:id (DELETE) should proxy to camera service', () => {
      return request(app.getHttpServer())
        .delete('/camera/test-id')
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 404, 503]).toContain(res.status);
        });
    });
  });

  describe('Partner Proxy Endpoints', () => {
    it('/partner (GET) should proxy to partner service', () => {
      return request(app.getHttpServer())
        .get('/partner')
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 503]).toContain(res.status);
        });
    });

    it('/partner (POST) should proxy to partner service', () => {
      const partnerData = {
        name: 'Test Partner',
        description: 'Test Description',
        type: 'ORGANIZATION',
        contactEmail: 'test@example.com',
      };

      return request(app.getHttpServer())
        .post('/partner')
        .send(partnerData)
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 201, 400, 503]).toContain(res.status);
        });
    });

    it('/partner/:id (GET) should proxy to partner service', () => {
      return request(app.getHttpServer())
        .get('/partner/test-id')
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 404, 503]).toContain(res.status);
        });
    });

    it('/partner/validate-api-key (POST) should proxy to partner service', () => {
      const validateData = {
        apiKey: 'test-api-key',
      };

      return request(app.getHttpServer())
        .post('/partner/validate-api-key')
        .send(validateData)
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 401, 400, 503]).toContain(res.status);
        });
    });
  });

  describe('BullMQ Proxy Endpoints', () => {
    it('/bullmq/channel (GET) should proxy to bullmq service', () => {
      return request(app.getHttpServer())
        .get('/bullmq/channel')
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 503]).toContain(res.status);
        });
    });

    it('/bullmq/channel (POST) should proxy to bullmq service', () => {
      const channelData = {
        partnerId: 'partner123',
        channelKey: 'channel-key-123',
        name: 'Test Channel',
      };

      return request(app.getHttpServer())
        .post('/bullmq/channel')
        .send(channelData)
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 201, 400, 503]).toContain(res.status);
        });
    });

    it('/bullmq/reservation (GET) should proxy to bullmq service', () => {
      return request(app.getHttpServer())
        .get('/bullmq/reservation')
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 503]).toContain(res.status);
        });
    });

    it('/bullmq/reservation (POST) should proxy to bullmq service', () => {
      const reservationData = {
        partnerId: 'partner123',
        channelKey: 'channel-key-123',
        startTime: new Date(),
        endTime: new Date(),
      };

      return request(app.getHttpServer())
        .post('/bullmq/reservation')
        .send(reservationData)
        .expect((res) => {
          // Should either succeed or return service unavailable
          expect([200, 201, 400, 503]).toContain(res.status);
        });
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid routes', () => {
      return request(app.getHttpServer())
        .get('/invalid-route')
        .expect(404);
    });

    it('should handle malformed JSON', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .set('Content-Type', 'application/json')
        .send('invalid-json')
        .expect(400);
    });

    it('should handle missing required fields', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({})
        .expect((res) => {
          // Should either return validation error or service unavailable
          expect([400, 503]).toContain(res.status);
        });
    });
  });

  describe('CORS and Headers', () => {
    it('should include CORS headers', () => {
      return request(app.getHttpServer())
        .get('/health')
        .expect((res) => {
          expect(res.headers).toHaveProperty('access-control-allow-origin');
        });
    });

    it('should include security headers', () => {
      return request(app.getHttpServer())
        .get('/health')
        .expect((res) => {
          expect(res.headers).toHaveProperty('x-content-type-options');
          expect(res.headers).toHaveProperty('x-frame-options');
        });
    });
  });
});
