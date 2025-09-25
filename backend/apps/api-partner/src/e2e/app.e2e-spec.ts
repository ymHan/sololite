import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Partner (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/partners (GET) - should return partners list', () => {
    return request(app.getHttpServer())
      .get('/partners')
      .expect(200);
  });

  it('/partners (POST) - should create a partner', () => {
    return request(app.getHttpServer())
      .post('/partners')
      .send({ name: 'Test Partner', apiKey: 'test-api-key' })
      .expect(201);
  });

  it('/partners/:id (GET) - should return a partner', () => {
    return request(app.getHttpServer())
      .get('/partners/1')
      .expect(200);
  });

  it('/partners/:id (PUT) - should update a partner', () => {
    return request(app.getHttpServer())
      .put('/partners/1')
      .send({ name: 'Updated Partner' })
      .expect(200);
  });

  it('/partners/:id (DELETE) - should delete a partner', () => {
    return request(app.getHttpServer())
      .delete('/partners/1')
      .expect(200);
  });

  afterAll(async () => {
    await app.close();
  });
});
