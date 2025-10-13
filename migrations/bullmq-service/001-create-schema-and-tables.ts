import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchemaAndTables1704067200001 implements MigrationInterface {
  name = 'CreateSchemaAndTables1704067200001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create bullmq_service schema
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "bullmq_service"`);

    // Create recording_reservations table
    await queryRunner.query(`
      CREATE TABLE "bullmq_service"."recording_reservations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "partner_id" uuid NOT NULL,
        "channel_key" character varying(255) NOT NULL,
        "start_time" TIMESTAMP WITH TIME ZONE NOT NULL,
        "end_time" TIMESTAMP WITH TIME ZONE NOT NULL,
        "title" text,
        "description" text,
        "status" character varying(20) NOT NULL DEFAULT 'WAITING',
        "overlay_required" boolean NOT NULL DEFAULT false,
        "cancel_reason" text,
        "created_by" uuid,
        "created_by_type" character varying(50),
        "updated_by" uuid,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_recording_reservations_id" PRIMARY KEY ("id")
      )
    `);

    // Create channels table
    await queryRunner.query(`
      CREATE TABLE "bullmq_service"."channels" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "partner_id" uuid NOT NULL,
        "channel_key" character varying(255) NOT NULL,
        "name" character varying(255) NOT NULL,
        "description" text,
        "status" character varying(20) NOT NULL DEFAULT 'ACTIVE',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_channels_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_channels_channel_key" UNIQUE ("channel_key")
      )
    `);

    // Create reservation_logs table
    await queryRunner.query(`
      CREATE TABLE "bullmq_service"."reservation_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "reservation_id" uuid NOT NULL,
        "channel_key" character varying(255) NOT NULL,
        "action" character varying(50) NOT NULL,
        "status" character varying(20) NOT NULL,
        "message" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_reservation_logs_id" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables
    await queryRunner.query(`DROP TABLE "bullmq_service"."reservation_logs"`);
    await queryRunner.query(`DROP TABLE "bullmq_service"."channels"`);
    await queryRunner.query(`DROP TABLE "bullmq_service"."recording_reservations"`);
    
    // Drop schema
    await queryRunner.query(`DROP SCHEMA "bullmq_service"`);
  }
}
