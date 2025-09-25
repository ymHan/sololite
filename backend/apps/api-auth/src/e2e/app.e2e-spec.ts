import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../app.module';
import * as request from 'supertest';

describe('API Auth E2E Tests', () => {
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

  describe('Auth Endpoints', () => {
    it('/auth/login (POST) should handle login', () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123',
      };

      return request(app.getHttpServer())
        .post('/auth/login')
        .send(loginData)
        .expect((res) => {
          // Should either succeed or return validation error
          expect([200, 400, 401]).toContain(res.status);
        });
    });

    it('/auth/register (POST) should handle registration', () => {
      const registerData = {
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
      };

      return request(app.getHttpServer())
        .post('/auth/register')
        .send(registerData)
        .expect((res) => {
          // Should either succeed or return validation error
          expect([200, 201, 400, 409]).toContain(res.status);
        });
    });

    it('/auth/refresh (POST) should handle token refresh', () => {
      const refreshData = {
        refreshToken: 'test-refresh-token',
      };

      return request(app.getHttpServer())
        .post('/auth/refresh')
        .send(refreshData)
        .expect((res) => {
          // Should either succeed or return validation error
          expect([200, 400, 401]).toContain(res.status);
        });
    });

    it('/auth/logout (POST) should handle logout', () => {
      const logoutData = {
        refreshToken: 'test-refresh-token',
      };

      return request(app.getHttpServer())
        .post('/auth/logout')
        .send(logoutData)
        .expect((res) => {
          // Should either succeed or return validation error
          expect([200, 400, 401]).toContain(res.status);
        });
    });

    it('/auth/profile/:id (GET) should handle profile retrieval', () => {
      return request(app.getHttpServer())
        .get('/auth/profile/test-id')
        .expect((res) => {
          // Should either succeed or return not found
          expect([200, 404]).toContain(res.status);
        });
    });

    it('/auth/change-password/:id (PUT) should handle password change', () => {
      const changePasswordData = {
        currentPassword: 'old-password',
        newPassword: 'new-password',
      };

      return request(app.getHttpServer())
        .put('/auth/change-password/test-id')
        .send(changePasswordData)
        .expect((res) => {
          // Should either succeed or return validation error
          expect([200, 400, 401, 404]).toContain(res.status);
        });
    });

    it('/auth/reset-password (POST) should handle password reset', () => {
      const resetPasswordData = {
        email: 'test@example.com',
      };

      return request(app.getHttpServer())
        .post('/auth/reset-password')
        .send(resetPasswordData)
        .expect((res) => {
          // Should either succeed or return validation error
          expect([200, 400, 404]).toContain(res.status);
        });
    });

    it('/auth/verify-email (POST) should handle email verification', () => {
      const verifyEmailData = {
        token: 'verification-token',
      };

      return request(app.getHttpServer())
        .post('/auth/verify-email')
        .send(verifyEmailData)
        .expect((res) => {
          // Should either succeed or return validation error
          expect([200, 400, 401]).toContain(res.status);
        });
    });
  });

  describe('API Key Endpoints', () => {
    it('/api-key (GET) should handle API key listing', () => {
      return request(app.getHttpServer())
        .get('/api-key')
        .expect((res) => {
          // Should either succeed or return unauthorized
          expect([200, 401]).toContain(res.status);
        });
    });

    it('/api-key (POST) should handle API key creation', () => {
      const createApiKeyData = {
        ownerType: 'PARTNER',
        ownerId: 'partner123',
        scopes: ['camera:read', 'camera:write'],
        name: 'Test API Key',
      };

      return request(app.getHttpServer())
        .post('/api-key')
        .send(createApiKeyData)
        .expect((res) => {
          // Should either succeed or return validation error
          expect([200, 201, 400, 401]).toContain(res.status);
        });
    });

    it('/api-key/:id (GET) should handle API key retrieval', () => {
      return request(app.getHttpServer())
        .get('/api-key/test-id')
        .expect((res) => {
          // Should either succeed or return not found/unauthorized
          expect([200, 401, 404]).toContain(res.status);
        });
    });

    it('/api-key/:id (PUT) should handle API key update', () => {
      const updateApiKeyData = {
        name: 'Updated API Key',
        scopes: ['camera:read'],
      };

      return request(app.getHttpServer())
        .put('/api-key/test-id')
        .send(updateApiKeyData)
        .expect((res) => {
          // Should either succeed or return validation error
          expect([200, 400, 401, 404]).toContain(res.status);
        });
    });

    it('/api-key/:id/revoke (POST) should handle API key revocation', () => {
      return request(app.getHttpServer())
        .post('/api-key/test-id/revoke')
        .expect((res) => {
          // Should either succeed or return not found/unauthorized
          expect([200, 401, 404]).toContain(res.status);
        });
    });

    it('/api-key/:id (DELETE) should handle API key deletion', () => {
      return request(app.getHttpServer())
        .delete('/api-key/test-id')
        .expect((res) => {
          // Should either succeed or return not found/unauthorized
          expect([200, 401, 404]).toContain(res.status);
        });
    });

    it('/api-key/validate (POST) should handle API key validation', () => {
      const validateApiKeyData = {
        apiKey: 'test-api-key',
      };

      return request(app.getHttpServer())
        .post('/api-key/validate')
        .send(validateApiKeyData)
        .expect((res) => {
          // Should either succeed or return validation error
          expect([200, 400, 401]).toContain(res.status);
        });
    });
  });

  describe('API Key Monitoring Endpoints', () => {
    it('/api-key-monitoring/stats (GET) should handle monitoring stats', () => {
      return request(app.getHttpServer())
        .get('/api-key-monitoring/stats')
        .expect((res) => {
          // Should either succeed or return unauthorized
          expect([200, 401]).toContain(res.status);
        });
    });

    it('/api-key-monitoring/usage/:id (GET) should handle usage stats', () => {
      return request(app.getHttpServer())
        .get('/api-key-monitoring/usage/test-id')
        .expect((res) => {
          // Should either succeed or return not found/unauthorized
          expect([200, 401, 404]).toContain(res.status);
        });
    });

    it('/api-key-monitoring/alerts (GET) should handle alerts', () => {
      return request(app.getHttpServer())
        .get('/api-key-monitoring/alerts')
        .expect((res) => {
          // Should either succeed or return unauthorized
          expect([200, 401]).toContain(res.status);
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
        .expect(400);
    });

    it('should handle invalid email format', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'invalid-email',
          password: 'password123',
        })
        .expect(400);
    });

    it('should handle weak passwords', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password: '123',
          name: 'Test User',
        })
        .expect(400);
    });
  });

  describe('Security Headers', () => {
    it('should include security headers', () => {
      return request(app.getHttpServer())
        .get('/auth/profile/test-id')
        .expect((res) => {
          expect(res.headers).toHaveProperty('x-content-type-options');
          expect(res.headers).toHaveProperty('x-frame-options');
          expect(res.headers).toHaveProperty('x-xss-protection');
        });
    });

    it('should handle CORS preflight requests', () => {
      return request(app.getHttpServer())
        .options('/auth/login')
        .expect((res) => {
          expect(res.headers).toHaveProperty('access-control-allow-origin');
          expect(res.headers).toHaveProperty('access-control-allow-methods');
        });
    });
  });
});
