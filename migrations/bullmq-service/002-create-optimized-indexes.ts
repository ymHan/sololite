import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOptimizedIndexes1704067200002 implements MigrationInterface {
  name = 'CreateOptimizedIndexes1704067200002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Recording Reservations table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_reservations_channel_time_range" ON "bullmq_service"."recording_reservations" ("channel_key", "start_time", "end_time", "status")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_reservations_status_created" ON "bullmq_service"."recording_reservations" ("status", "created_at" DESC)`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_reservations_partner_created" ON "bullmq_service"."recording_reservations" ("partner_id", "created_at" DESC)`);

    // Channels table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_channels_partner_id" ON "bullmq_service"."channels" ("partner_id")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_channels_channel_key" ON "bullmq_service"."channels" ("channel_key")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_channels_status" ON "bullmq_service"."channels" ("status")`);

    // Reservation Logs table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_reservation_logs_reservation_id" ON "bullmq_service"."reservation_logs" ("reservation_id", "created_at" DESC)`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_reservation_logs_channel_key" ON "bullmq_service"."reservation_logs" ("channel_key", "created_at" DESC)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "bullmq_service"."idx_reservation_logs_channel_key"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "bullmq_service"."idx_reservation_logs_reservation_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "bullmq_service"."idx_channels_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "bullmq_service"."idx_channels_channel_key"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "bullmq_service"."idx_channels_partner_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "bullmq_service"."idx_reservations_partner_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "bullmq_service"."idx_reservations_status_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "bullmq_service"."idx_reservations_channel_time_range"`);
  }
}
