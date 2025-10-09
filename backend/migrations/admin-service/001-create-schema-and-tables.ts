import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchemaAndTables1704067200001 implements MigrationInterface {
  name = 'CreateSchemaAndTables1704067200001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create admin schema
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "admin"`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "audit"`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "security"`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "system"`);

    // Create required extensions
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "citext"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // Create admin_users table
    await queryRunner.query(`
      CREATE TABLE "admin"."admin_users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "username" text NOT NULL,
        "email" citext NOT NULL,
        "password_hash" text NOT NULL,
        "first_name" text,
        "last_name" text,
        "status" character varying(20) NOT NULL DEFAULT 'ACTIVE',
        "last_login_at" TIMESTAMP WITH TIME ZONE,
        "last_login_ip" inet,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_admin_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_admin_users_username" UNIQUE ("username"),
        CONSTRAINT "UQ_admin_users_email" UNIQUE ("email")
      )
    `);

    // Create admins table (alternative structure)
    await queryRunner.query(`
      CREATE TABLE "admin"."admins" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" citext NOT NULL,
        "password_hash" text NOT NULL,
        "first_name" text,
        "last_name" text,
        "status" character varying(20) NOT NULL DEFAULT 'ACTIVE',
        "last_login_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_admins_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_admins_email" UNIQUE ("email")
      )
    `);

    // Create roles table
    await queryRunner.query(`
      CREATE TABLE "admin"."roles" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" text NOT NULL,
        "name" text NOT NULL,
        "description" text,
        "priority" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_roles_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_roles_code" UNIQUE ("code")
      )
    `);

    // Create permissions table
    await queryRunner.query(`
      CREATE TABLE "admin"."permissions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" text NOT NULL,
        "name" text NOT NULL,
        "description" text,
        "category" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_permissions_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_permissions_code" UNIQUE ("code")
      )
    `);

    // Create admin_roles table
    await queryRunner.query(`
      CREATE TABLE "admin"."admin_roles" (
        "admin_id" uuid NOT NULL,
        "role_id" uuid NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_admin_roles" PRIMARY KEY ("admin_id", "role_id"),
        CONSTRAINT "FK_admin_roles_admin_id" FOREIGN KEY ("admin_id") REFERENCES "admin"."admin_users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_admin_roles_role_id" FOREIGN KEY ("role_id") REFERENCES "admin"."roles"("id") ON DELETE CASCADE
      )
    `);

    // Create role_permissions table
    await queryRunner.query(`
      CREATE TABLE "admin"."role_permissions" (
        "role_id" uuid NOT NULL,
        "permission_id" uuid NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_role_permissions" PRIMARY KEY ("role_id", "permission_id"),
        CONSTRAINT "FK_role_permissions_role_id" FOREIGN KEY ("role_id") REFERENCES "admin"."roles"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_role_permissions_permission_id" FOREIGN KEY ("permission_id") REFERENCES "admin"."permissions"("id") ON DELETE CASCADE
      )
    `);

    // Create admin_sessions table
    await queryRunner.query(`
      CREATE TABLE "admin"."admin_sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "admin_id" uuid NOT NULL,
        "token_hash" text NOT NULL,
        "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "ip_address" inet,
        "user_agent" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_admin_sessions_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_admin_sessions_admin_id" FOREIGN KEY ("admin_id") REFERENCES "admin"."admin_users"("id") ON DELETE CASCADE
      )
    `);

    // Create audit_logs table
    await queryRunner.query(`
      CREATE TABLE "audit"."admin_audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "admin_id" uuid,
        "action" text NOT NULL,
        "resource" text,
        "resource_id" text,
        "ip_address" inet,
        "user_agent" text,
        "details" jsonb,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_admin_audit_logs_id" PRIMARY KEY ("id")
      )
    `);

    // Create security_policies table
    await queryRunner.query(`
      CREATE TABLE "security"."security_policies" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" text NOT NULL,
        "type" text NOT NULL,
        "config" jsonb NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_security_policies_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_security_policies_name" UNIQUE ("name")
      )
    `);

    // Create admin_api_keys table
    await queryRunner.query(`
      CREATE TABLE "security"."admin_api_keys" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "admin_id" uuid NOT NULL,
        "key_name" text NOT NULL,
        "key_hash" text NOT NULL,
        "permissions" text[] DEFAULT ARRAY[]::text[],
        "is_active" boolean NOT NULL DEFAULT true,
        "expires_at" TIMESTAMP WITH TIME ZONE,
        "last_used_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_admin_api_keys_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_admin_api_keys_admin_id" FOREIGN KEY ("admin_id") REFERENCES "admin"."admin_users"("id") ON DELETE CASCADE
      )
    `);

    // Create admin_login_attempts table
    await queryRunner.query(`
      CREATE TABLE "security"."admin_login_attempts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "admin_id" uuid,
        "email" text NOT NULL,
        "ip_address" inet NOT NULL,
        "result" character varying(20) NOT NULL,
        "attempted_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_admin_login_attempts_id" PRIMARY KEY ("id")
      )
    `);

    // Create ip_access_control table
    await queryRunner.query(`
      CREATE TABLE "security"."ip_access_control" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "ip_address" inet NOT NULL,
        "type" character varying(20) NOT NULL,
        "reason" text,
        "expires_at" TIMESTAMP WITH TIME ZONE,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_ip_access_control_id" PRIMARY KEY ("id")
      )
    `);

    // Create system_configs table
    await queryRunner.query(`
      CREATE TABLE "system"."system_configs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "config_key" text NOT NULL,
        "config_value" text,
        "category" text,
        "description" text,
        "is_sensitive" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_system_configs_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_system_configs_config_key" UNIQUE ("config_key")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables in reverse order
    await queryRunner.query(`DROP TABLE IF EXISTS "system"."system_configs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "security"."ip_access_control"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "security"."admin_login_attempts"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "security"."admin_api_keys"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "security"."security_policies"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "audit"."admin_audit_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admin"."admin_sessions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admin"."role_permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admin"."admin_roles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admin"."permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admin"."roles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admin"."admins"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admin"."admin_users"`);

    // Drop schemas
    await queryRunner.query(`DROP SCHEMA IF EXISTS "system"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "security"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "audit"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "admin"`);
  }
}
