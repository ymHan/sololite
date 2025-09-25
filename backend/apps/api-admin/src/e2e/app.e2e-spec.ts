import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Admin (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/admin/users (GET) - should return users list', () => {
    return request(app.getHttpServer())
      .get('/admin/users')
      .expect(200);
  });

  it('/admin/users (POST) - should create a user', () => {
    return request(app.getHttpServer())
      .post('/admin/users')
      .send({ username: 'testuser', email: 'test@example.com', password: 'password' })
      .expect(201);
  });

  it('/admin/roles (GET) - should return roles list', () => {
    return request(app.getHttpServer())
      .get('/admin/roles')
      .expect(200);
  });

  it('/admin/roles (POST) - should create a role', () => {
    return request(app.getHttpServer())
      .post('/admin/roles')
      .send({ name: 'admin', permissions: ['read', 'write'] })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });
});
