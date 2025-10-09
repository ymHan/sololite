import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchemaAndTables1704067200001 implements MigrationInterface {
  name = 'CreateSchemaAndTables1704067200001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create partner schema
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "partner"`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "audit"`);

    // Create required extensions
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "citext"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // Create partners table
    await queryRunner.query(`
      CREATE TABLE "partner"."partners" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" text NOT NULL,
        "code" text NOT NULL,
        "email" citext,
        "phone" text,
        "website" text,
        "description" text,
        "status" character varying(20) NOT NULL DEFAULT 'ACTIVE',
        "api_key" text UNIQUE,
        "api_secret_hash" text,
        "webhook_url" text,
        "rate_limit_per_hour" integer DEFAULT 1000,
        "max_cameras" integer DEFAULT 10,
        "max_users" integer DEFAULT 100,
        "settings" jsonb DEFAULT '{}',
        "contact_person" text,
        "contact_email" citext,
        "contact_phone" text,
        "billing_address" jsonb,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_partners_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_partners_code" UNIQUE ("code"),
        CONSTRAINT "UQ_partners_api_key" UNIQUE ("api_key")
      )
    `);

    // Create partner_settings table
    await queryRunner.query(`
      CREATE TABLE "partner"."partner_settings" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "partner_id" uuid NOT NULL,
        "setting_key" text NOT NULL,
        "setting_value" text,
        "setting_type" character varying(20) NOT NULL DEFAULT 'string',
        "description" text,
        "is_encrypted" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_partner_settings_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_partner_settings_partner_id" FOREIGN KEY ("partner_id") REFERENCES "partner"."partners"("id") ON DELETE CASCADE,
        CONSTRAINT "UQ_partner_settings_partner_key" UNIQUE ("partner_id", "setting_key")
      )
    `);

    // Create partner_permissions table
    await queryRunner.query(`
      CREATE TABLE "partner"."partner_permissions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "partner_id" uuid NOT NULL,
        "permission_key" text NOT NULL,
        "permission_value" text,
        "resource_type" text NOT NULL,
        "resource_id" text,
        "allowed_actions" text[] DEFAULT ARRAY[]::text[],
        "conditions" jsonb DEFAULT '{}',
        "expires_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_partner_permissions_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_partner_permissions_partner_id" FOREIGN KEY ("partner_id") REFERENCES "partner"."partners"("id") ON DELETE CASCADE
      )
    `);

    // Create partner_usage table
    await queryRunner.query(`
      CREATE TABLE "partner"."partner_usage" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "partner_id" uuid NOT NULL,
        "usage_type" character varying(50) NOT NULL,
        "usage_month" date NOT NULL,
        "usage_count" integer NOT NULL DEFAULT 0,
        "usage_limit" integer,
        "extra_usage_count" integer NOT NULL DEFAULT 0,
        "billing_amount" decimal(10,2) DEFAULT 0,
        "currency" character varying(3) DEFAULT 'USD',
        "status" character varying(20) NOT NULL DEFAULT 'PENDING',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_partner_usage_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_partner_usage_partner_id" FOREIGN KEY ("partner_id") REFERENCES "partner"."partners"("id") ON DELETE CASCADE,
        CONSTRAINT "UQ_partner_usage_month" UNIQUE ("partner_id", "usage_type", "usage_month")
      )
    `);

    // Create partner_audit_logs table
    await queryRunner.query(`
      CREATE TABLE "audit"."partner_audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "partner_id" uuid NOT NULL,
        "action" text NOT NULL,
        "resource_type" text,
        "resource_id" text,
        "details" jsonb,
        "ip_address" inet,
        "user_agent" text,
        "api_key_used" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_partner_audit_logs_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_partner_audit_logs_partner_id" FOREIGN KEY ("partner_id") REFERENCES "partner"."partners"("id") ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables in reverse order
    await queryRunner.query(`DROP TABLE IF EXISTS "audit"."partner_audit_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "partner"."partner_usage"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "partner"."partner_permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "partner"."partner_settings"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "partner"."partners"`);

    // Drop schemas
    await queryRunner.query(`DROP SCHEMA IF EXISTS "audit"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "partner"`);
  }
}
