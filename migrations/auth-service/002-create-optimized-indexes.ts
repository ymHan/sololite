import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOptimizedIndexes1704067200002 implements MigrationInterface {
  name = 'CreateOptimizedIndexes1704067200002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Users table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_users_partner_id" ON "auth"."users" ("partner_id") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_users_status" ON "auth"."users" ("status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_users_email" ON "auth"."users" ("email") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_users_last_login_at" ON "auth"."users" ("last_login_at") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_users_locked_until" ON "auth"."users" ("locked_until") WHERE "locked_until" IS NOT NULL AND "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_users_password_expires_at" ON "auth"."users" ("password_expires_at") WHERE "password_expires_at" IS NOT NULL AND "deleted_at" IS NULL`);

    // User Sessions table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_user_sessions_user_expires" ON "auth"."user_sessions" ("user_id", "expires_at") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_user_sessions_token_hash" ON "auth"."user_sessions" ("token_hash") WHERE "deleted_at" IS NULL`);

    // Login Attempts table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_login_attempts_user_created" ON "auth"."login_attempts" ("user_id", "created_at" DESC)`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_login_attempts_ip_created" ON "auth"."login_attempts" ("ip_address", "created_at" DESC)`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_login_attempts_failed" ON "auth"."login_attempts" ("user_id", "ip_address", "created_at" DESC) WHERE "success" = false`);

    // API Keys table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_api_keys_user_active" ON "auth"."api_keys" ("user_id", "is_active", "created_at" DESC) WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_api_keys_expires" ON "auth"."api_keys" ("expires_at") WHERE "expires_at" IS NOT NULL AND "deleted_at" IS NULL`);

    // Full-text search indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_users_email_fts" ON "auth"."users" USING GIN (to_tsvector('english', "email")) WHERE "deleted_at" IS NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_users_email_fts"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_api_keys_expires"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_api_keys_user_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_login_attempts_failed"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_login_attempts_ip_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_login_attempts_user_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_user_sessions_token_hash"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_user_sessions_user_expires"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_users_password_expires_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_users_locked_until"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_users_last_login_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_users_email"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_users_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "auth"."idx_users_partner_id"`);
  }
}
