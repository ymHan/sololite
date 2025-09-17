/// <reference types="jest" />
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { AppModule } from './app.module';
import { ReservationService } from './services/reservation.service';
import { ChannelService } from './services/channel.service';
import { QueueService } from './services/queue.service';
// Mock enum for testing
enum ReservationStatus {
  WAITING = 'waiting',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}


describe('BullMQ Service (e2e)', () => {
  let app: INestApplication;
  let reservationService: ReservationService;
  let channelService: ChannelService;
  let queueService: QueueService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        AppModule,
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          synchronize: true,
        }),
        BullModule.forRoot({
          connection: {
            host: 'localhost',
            port: 6379,
          },
        }),
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    reservationService = moduleFixture.get<ReservationService>(ReservationService);
    channelService = moduleFixture.get<ChannelService>(ChannelService);
    queueService = moduleFixture.get<QueueService>(QueueService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Channel Management Flow', () => {
    it('should create, retrieve, and manage channels', async () => {
      // Create a channel
      const channelData = {
        partnerId: 'partner-1',
        channelKey: 'channel-1',
        name: 'Test Channel',
        isActive: true,
      };

      const createdChannel = await channelService.create(channelData);
      expect(createdChannel).toBeDefined();
      expect(createdChannel.channelKey).toBe('channel-1');
      expect(createdChannel.name).toBe('Test Channel');

      // Retrieve channel by key
      const retrievedChannel = await channelService.findByKey('channel-1');
      expect(retrievedChannel).toBeDefined();
      expect(retrievedChannel.id).toBe(createdChannel.id);

      // Update channel
      const updateData = {
        name: 'Updated Channel Name',
        isActive: false,
      };

      const updatedChannel = await channelService.update('channel-1', updateData);
      expect(updatedChannel.name).toBe('Updated Channel Name');
      expect(updatedChannel.isActive).toBe(false);

      // Get channel statistics
      const stats = await channelService.getChannelStats('channel-1');
      expect(stats).toBeDefined();
      expect(stats.channel.channelKey).toBe('channel-1');
    });
  });

  describe('Reservation Management Flow', () => {
    let channelId: string;

    beforeAll(async () => {
      // Create a channel for reservations
      const channelData = {
        partnerId: 'partner-1',
        channelKey: 'channel-2',
        name: 'Reservation Test Channel',
        isActive: true,
      };

      const channel = await channelService.create(channelData);
      channelId = channel.id;
    });

    it('should create, process, and complete reservations', async () => {
      // Create a reservation
      const reservationData = {
        partnerId: 'partner-1',
        channelKey: 'channel-2',
        startTime: new Date(Date.now() + 60000).toISOString(), // 1 minute from now
        endTime: new Date(Date.now() + 120000).toISOString(), // 2 minutes from now
        overlayRequired: true,
        createdBy: 'user-1',
        createdByType: 'user',
      };

      const createdReservation = await reservationService.create(reservationData);
      expect(createdReservation).toBeDefined();
      expect(createdReservation.status).toBe(ReservationStatus.WAITING);
      expect(createdReservation.channelKey).toBe('channel-2');

      // Retrieve reservation
      const retrievedReservation = await reservationService.findById(createdReservation.id);
      expect(retrievedReservation).toBeDefined();
      expect(retrievedReservation.id).toBe(createdReservation.id);

      // Update reservation status
      const updateData = {
        status: ReservationStatus.PROCESSING,
        jobId: 'job-123',
        updatedBy: 'system',
      };

      const updatedReservation = await reservationService.update(createdReservation.id, updateData);
      expect(updatedReservation.status).toBe(ReservationStatus.PROCESSING);
      expect(updatedReservation.jobId).toBe('job-123');

      // Complete reservation
      const completeData = {
        status: ReservationStatus.COMPLETED,
        updatedBy: 'system',
      };

      const completedReservation = await reservationService.update(
        createdReservation.id,
        completeData,
      );
      expect(completedReservation.status).toBe(ReservationStatus.COMPLETED);

      // Get reservation logs
      const logs = await reservationService.getLogs(createdReservation.id);
      expect(logs).toBeDefined();
      expect(Array.isArray(logs)).toBe(true);
    });

    it('should handle reservation cancellation', async () => {
      // Create a reservation for cancellation test
      const reservationData = {
        partnerId: 'partner-1',
        channelKey: 'channel-2',
        startTime: new Date(Date.now() + 60000).toISOString(),
        endTime: new Date(Date.now() + 120000).toISOString(),
        overlayRequired: false,
      };

      const createdReservation = await reservationService.create(reservationData);
      expect(createdReservation.status).toBe(ReservationStatus.WAITING);

      // Cancel reservation
      const cancelledReservation = await reservationService.cancel(
        createdReservation.id,
        'User requested cancellation',
        'user-1',
      );

      expect(cancelledReservation.status).toBe(ReservationStatus.CANCELLED);
      expect(cancelledReservation.cancelReason).toBe('User requested cancellation');
    });

    it('should retrieve reservations with filters', async () => {
      // Get reservations by partner
      const partnerReservations = await reservationService.findAll({
        partnerId: 'partner-1',
      });
      expect(Array.isArray(partnerReservations)).toBe(true);

      // Get reservations by status
      const waitingReservations = await reservationService.findAll({
        status: ReservationStatus.WAITING,
      });
      expect(Array.isArray(waitingReservations)).toBe(true);

      // Get reservations by channel
      const channelReservations = await reservationService.findAll({
        channelKey: 'channel-2',
      });
      expect(Array.isArray(channelReservations)).toBe(true);
    });
  });

  describe('Queue Management Flow', () => {
    it('should manage queue operations', async () => {
      // Get queue statistics
      const queueStats = await queueService.getQueueStats();
      expect(queueStats).toBeDefined();
      expect(typeof queueStats).toBe('object');

      // Pause and resume queue
      await queueService.pauseQueue();
      await queueService.resumeQueue();

      // Clean completed jobs
      await queueService.cleanQueue('completed', 100);

      // Get jobs by status
      const waitingJobs = await queueService.getJobsByStatus('waiting', 0, 10);
      expect(Array.isArray(waitingJobs)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid reservation creation', async () => {
      const invalidReservationData = {
        partnerId: 'partner-1',
        channelKey: 'channel-2',
        startTime: new Date(Date.now() + 120000).toISOString(), // End time
        endTime: new Date(Date.now() + 60000).toISOString(), // Start time (invalid)
        overlayRequired: true,
      };

      await expect(reservationService.create(invalidReservationData)).rejects.toThrow();
    });

    it('should handle non-existent channel retrieval', async () => {
      await expect(channelService.findByKey('non-existent-channel')).rejects.toThrow();
    });

    it('should handle non-existent reservation retrieval', async () => {
      await expect(reservationService.findById('non-existent-reservation')).rejects.toThrow();
    });
  });

  describe('Performance Tests', () => {
    it('should handle multiple concurrent reservations', async () => {
      const promises: Promise<any>[] = [];
      const channelKey = 'channel-3';

      // Create a channel for concurrent tests
      await channelService.create({
        partnerId: 'partner-1',
        channelKey,
        name: 'Concurrent Test Channel',
        isActive: true,
      });

      // Create multiple reservations concurrently
      for (let i = 0; i < 5; i++) {
        const reservationData = {
          partnerId: 'partner-1',
          channelKey,
          startTime: new Date(Date.now() + (i + 1) * 60000).toISOString(),
          endTime: new Date(Date.now() + (i + 1) * 120000).toISOString(),
          overlayRequired: false,
        };

        promises.push(reservationService.create(reservationData));
      }

      const results = await Promise.all(promises);
      expect(results).toHaveLength(5);
      results.forEach((reservation: any) => {
        expect(reservation).toBeDefined();
        expect(reservation.status).toBe(ReservationStatus.WAITING);
      });
    });
  });
});
