import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchemaAndTables1704067200001 implements MigrationInterface {
  name = 'CreateSchemaAndTables1704067200001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create camera schema
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "camera"`);

    // Create devices table
    await queryRunner.query(`
      CREATE TABLE "camera"."devices" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "partner_id" uuid NOT NULL,
        "camera_key" character varying(255) NOT NULL,
        "name" character varying(255) NOT NULL,
        "description" text,
        "status" character varying(20) NOT NULL DEFAULT 'ACTIVE',
        "ip_address" inet,
        "port" integer,
        "username" character varying(255),
        "credential_password" text,
        "latitude" numeric(9,6),
        "longitude" numeric(9,6),
        "location_label" text,
        "install_height_m" numeric(5,2),
        "orientation_deg" numeric(6,2),
        "tags" text[],
        "meta" jsonb,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_camera_devices_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_camera_devices_camera_key" UNIQUE ("camera_key")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables
    await queryRunner.query(`DROP TABLE "camera"."devices"`);
    
    // Drop schema
    await queryRunner.query(`DROP SCHEMA "camera"`);
  }
}
