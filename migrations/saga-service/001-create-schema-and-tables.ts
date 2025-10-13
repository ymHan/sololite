import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchemaAndTables1704067200001 implements MigrationInterface {
  name = 'CreateSchemaAndTables1704067200001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create saga schema
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "saga"`);

    // Create required extensions
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // Create saga_states table
    await queryRunner.query(`
      CREATE TABLE "saga"."saga_states" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "saga_id" uuid NOT NULL,
        "saga_type" text NOT NULL,
        "current_step" text NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'PENDING',
        "context" jsonb DEFAULT '{}',
        "compensation_data" jsonb DEFAULT '{}',
        "retry_count" integer NOT NULL DEFAULT 0,
        "max_retries" integer NOT NULL DEFAULT 3,
        "next_retry_at" TIMESTAMP WITH TIME ZONE,
        "started_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "completed_at" TIMESTAMP WITH TIME ZONE,
        "failed_at" TIMESTAMP WITH TIME ZONE,
        "last_error" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_saga_states_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_saga_states_saga_id" UNIQUE ("saga_id")
      )
    `);

    // Create saga_events table
    await queryRunner.query(`
      CREATE TABLE "saga"."saga_events" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "saga_id" uuid NOT NULL,
        "event_type" text NOT NULL,
        "event_data" jsonb DEFAULT '{}',
        "event_time" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_saga_events_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_saga_events_saga_id" FOREIGN KEY ("saga_id") REFERENCES "saga"."saga_states"("saga_id") ON DELETE CASCADE
      )
    `);

    // Create saga_steps table
    await queryRunner.query(`
      CREATE TABLE "saga"."saga_steps" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "saga_id" uuid NOT NULL,
        "step_name" text NOT NULL,
        "step_order" integer NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'PENDING',
        "input_data" jsonb DEFAULT '{}',
        "output_data" jsonb DEFAULT '{}',
        "error_data" jsonb DEFAULT '{}',
        "started_at" TIMESTAMP WITH TIME ZONE,
        "completed_at" TIMESTAMP WITH TIME ZONE,
        "failed_at" TIMESTAMP WITH TIME ZONE,
        "retry_count" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_saga_steps_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_saga_steps_saga_id" FOREIGN KEY ("saga_id") REFERENCES "saga"."saga_states"("saga_id") ON DELETE CASCADE,
        CONSTRAINT "UQ_saga_steps_saga_step" UNIQUE ("saga_id", "step_name")
      )
    `);

    // Create saga_compensations table
    await queryRunner.query(`
      CREATE TABLE "saga"."saga_compensations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "saga_id" uuid NOT NULL,
        "step_name" text NOT NULL,
        "compensation_type" text NOT NULL,
        "compensation_data" jsonb DEFAULT '{}',
        "status" character varying(20) NOT NULL DEFAULT 'PENDING',
        "retry_count" integer NOT NULL DEFAULT 0,
        "max_retries" integer NOT NULL DEFAULT 3,
        "next_retry_at" TIMESTAMP WITH TIME ZONE,
        "started_at" TIMESTAMP WITH TIME ZONE,
        "completed_at" TIMESTAMP WITH TIME ZONE,
        "failed_at" TIMESTAMP WITH TIME ZONE,
        "last_error" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_saga_compensations_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_saga_compensations_saga_id" FOREIGN KEY ("saga_id") REFERENCES "saga"."saga_states"("saga_id") ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables in reverse order
    await queryRunner.query(`DROP TABLE IF EXISTS "saga"."saga_compensations"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "saga"."saga_steps"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "saga"."saga_events"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "saga"."saga_states"`);

    // Drop schema
    await queryRunner.query(`DROP SCHEMA IF EXISTS "saga"`);
  }
}
