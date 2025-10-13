import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchemaAndTables1704067200001 implements MigrationInterface {
  name = 'CreateSchemaAndTables1704067200001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create files schema
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "files"`);

    // Create file_metadata table
    await queryRunner.query(`
      CREATE TABLE "files"."file_metadata" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "original_name" character varying(255) NOT NULL,
        "stored_name" character varying(255) NOT NULL,
        "extension" character varying(10) NOT NULL,
        "mime_type" character varying(100) NOT NULL,
        "size" bigint NOT NULL,
        "file_type" character varying(50) NOT NULL,
        "file_path" character varying(500) NOT NULL,
        "file_url" character varying(500) NOT NULL,
        "hash" character varying(32),
        "uploaded_by" uuid,
        "partner_id" uuid,
        "status" character varying(20) NOT NULL DEFAULT 'uploading',
        "description" text,
        "tags" text[] NOT NULL DEFAULT '{}',
        "expires_at" TIMESTAMP WITH TIME ZONE,
        "metadata" jsonb,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_file_metadata_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_file_metadata_stored_name" UNIQUE ("stored_name")
      )
    `);

    // Create file_access_logs table
    await queryRunner.query(`
      CREATE TABLE "files"."file_access_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "file_id" uuid NOT NULL,
        "user_id" uuid,
        "action" character varying(50) NOT NULL,
        "ip_address" inet,
        "user_agent" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_file_access_logs_id" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables
    await queryRunner.query(`DROP TABLE "files"."file_access_logs"`);
    await queryRunner.query(`DROP TABLE "files"."file_metadata"`);
    
    // Drop schema
    await queryRunner.query(`DROP SCHEMA "files"`);
  }
}
