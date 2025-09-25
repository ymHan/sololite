import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('BullMQ (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/jobs (GET) - should return jobs list', () => {
    return request(app.getHttpServer())
      .get('/jobs')
      .expect(200);
  });

  it('/jobs (POST) - should create a job', () => {
    return request(app.getHttpServer())
      .post('/jobs')
      .send({ queueName: 'test-queue', jobName: 'test-job', jobData: { key: 'value' } })
      .expect(201);
  });

  it('/jobs/:id (GET) - should return a job', () => {
    return request(app.getHttpServer())
      .get('/jobs/1')
      .expect(200);
  });

  it('/channels (GET) - should return channels list', () => {
    return request(app.getHttpServer())
      .get('/channels')
      .expect(200);
  });

  it('/channels (POST) - should create a channel', () => {
    return request(app.getHttpServer())
      .post('/channels')
      .send({ name: 'Test Channel', channelKey: 'test-key' })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });
});
