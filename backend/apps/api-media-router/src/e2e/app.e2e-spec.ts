import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Media Router (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/routes (GET) - should return routes list', () => {
    return request(app.getHttpServer())
      .get('/routes')
      .expect(200);
  });

  it('/routes (POST) - should create a route', () => {
    return request(app.getHttpServer())
      .post('/routes')
      .send({ name: 'Test Route', sourceCameraId: 'cam1', type: 'LIVE', status: 'ACTIVE' })
      .expect(201);
  });

  it('/routes/:id (GET) - should return a route', () => {
    return request(app.getHttpServer())
      .get('/routes/1')
      .expect(200);
  });

  it('/streams (GET) - should return streams list', () => {
    return request(app.getHttpServer())
      .get('/streams')
      .expect(200);
  });

  it('/streams (POST) - should create a stream', () => {
    return request(app.getHttpServer())
      .post('/streams')
      .send({ name: 'Test Stream', routeId: 'route1', type: 'RTMP', status: 'CREATED' })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });
});
