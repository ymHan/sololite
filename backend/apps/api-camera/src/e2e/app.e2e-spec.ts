import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Camera (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/cameras (GET) - should return cameras list', () => {
    return request(app.getHttpServer())
      .get('/cameras')
      .expect(200);
  });

  it('/cameras (POST) - should create a camera', () => {
    return request(app.getHttpServer())
      .post('/cameras')
      .send({ name: 'Test Camera', rtspUrl: 'rtsp://test.url' })
      .expect(201);
  });

  it('/cameras/:id (GET) - should return a camera', () => {
    return request(app.getHttpServer())
      .get('/cameras/1')
      .expect(200);
  });

  it('/cameras/:id (PUT) - should update a camera', () => {
    return request(app.getHttpServer())
      .put('/cameras/1')
      .send({ name: 'Updated Camera' })
      .expect(200);
  });

  it('/cameras/:id (DELETE) - should delete a camera', () => {
    return request(app.getHttpServer())
      .delete('/cameras/1')
      .expect(200);
  });

  afterAll(async () => {
    await app.close();
  });
});
