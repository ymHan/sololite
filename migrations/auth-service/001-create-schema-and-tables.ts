import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchemaAndTables1704067200001 implements MigrationInterface {
  name = 'CreateSchemaAndTables1704067200001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create auth schema
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "auth"`);

    // Create required extensions
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "citext"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "auth"."users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "partner_id" uuid,
        "email" citext NOT NULL,
        "phone" text,
        "password_hash" text,
        "password_algo" text NOT NULL DEFAULT 'bcrypt',
        "mfa_secret" text,
        "mfa_enabled" boolean NOT NULL DEFAULT false,
        "status" character varying(20) NOT NULL DEFAULT 'ACTIVE',
        "failed_login_attempts" integer NOT NULL DEFAULT '0',
        "locked_until" TIMESTAMP WITH TIME ZONE,
        "last_login_at" TIMESTAMP WITH TIME ZONE,
        "last_login_ip" inet,
        "password_changed_at" TIMESTAMP WITH TIME ZONE,
        "password_expires_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email")
      )
    `);

    // Create user_sessions table
    await queryRunner.query(`
      CREATE TABLE "auth"."user_sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "token_hash" text NOT NULL,
        "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_389465a7b9f1b6b9c6c6c6c6c6c" PRIMARY KEY ("id")
      )
    `);

    // Create login_attempts table
    await queryRunner.query(`
      CREATE TABLE "auth"."login_attempts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid,
        "email" text NOT NULL,
        "ip_address" inet NOT NULL,
        "user_agent" text,
        "success" boolean NOT NULL,
        "failure_reason" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_4b8e8e8e8e8e8e8e8e8e8e8e8e8e8" PRIMARY KEY ("id")
      )
    `);

    // Create api_keys table
    await queryRunner.query(`
      CREATE TABLE "auth"."api_keys" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "key_name" text NOT NULL,
        "key_hash" text NOT NULL,
        "key_prefix" text NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "expires_at" TIMESTAMP WITH TIME ZONE,
        "last_used_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_5c5c5c5c5c5c5c5c5c5c5c5c5c5c5" PRIMARY KEY ("id")
      )
    `);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "auth"."user_sessions" 
      ADD CONSTRAINT "FK_user_sessions_user_id" 
      FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "auth"."login_attempts" 
      ADD CONSTRAINT "FK_login_attempts_user_id" 
      FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "auth"."api_keys" 
      ADD CONSTRAINT "FK_api_keys_user_id" 
      FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(`ALTER TABLE "auth"."api_keys" DROP CONSTRAINT "FK_api_keys_user_id"`);
    await queryRunner.query(`ALTER TABLE "auth"."login_attempts" DROP CONSTRAINT "FK_login_attempts_user_id"`);
    await queryRunner.query(`ALTER TABLE "auth"."user_sessions" DROP CONSTRAINT "FK_user_sessions_user_id"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "auth"."api_keys"`);
    await queryRunner.query(`DROP TABLE "auth"."login_attempts"`);
    await queryRunner.query(`DROP TABLE "auth"."user_sessions"`);
    await queryRunner.query(`DROP TABLE "auth"."users"`);

    // Drop schema
    await queryRunner.query(`DROP SCHEMA "auth"`);
  }
}
