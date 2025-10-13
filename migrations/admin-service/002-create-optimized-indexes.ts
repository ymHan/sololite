import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOptimizedIndexes1704067200002 implements MigrationInterface {
  name = 'CreateOptimizedIndexes1704067200002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Admin users indexes
    await queryRunner.query(`CREATE INDEX "idx_admin_users_email" ON "admin"."admin_users" ("email") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_admin_users_status" ON "admin"."admin_users" ("status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_admin_users_created_at" ON "admin"."admin_users" ("created_at" DESC) WHERE "deleted_at" IS NULL`);

    // Admins table indexes
    await queryRunner.query(`CREATE INDEX "idx_admins_email" ON "admin"."admins" ("email") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_admins_status" ON "admin"."admins" ("status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_admins_last_login" ON "admin"."admins" ("last_login_at" DESC) WHERE "deleted_at" IS NULL`);

    // Roles indexes
    await queryRunner.query(`CREATE INDEX "idx_roles_code" ON "admin"."roles" ("code") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_roles_priority" ON "admin"."roles" ("priority") WHERE "deleted_at" IS NULL`);

    // Permissions indexes
    await queryRunner.query(`CREATE INDEX "idx_permissions_code" ON "admin"."permissions" ("code") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_permissions_category" ON "admin"."permissions" ("category") WHERE "deleted_at" IS NULL`);

    // Admin sessions indexes
    await queryRunner.query(`CREATE INDEX "idx_admin_sessions_admin" ON "admin"."admin_sessions" ("admin_id", "expires_at" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_admin_sessions_expiry" ON "admin"."admin_sessions" ("expires_at")`);
    await queryRunner.query(`CREATE INDEX "idx_admin_sessions_ip" ON "admin"."admin_sessions" ("ip_address")`);

    // Audit logs indexes
    await queryRunner.query(`CREATE INDEX "idx_admin_audit_logs_user" ON "audit"."admin_audit_logs" ("admin_id", "created_at" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_admin_audit_logs_action" ON "audit"."admin_audit_logs" ("action", "created_at" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_admin_audit_logs_resource" ON "audit"."admin_audit_logs" ("resource", "resource_id")`);
    await queryRunner.query(`CREATE INDEX "idx_admin_audit_logs_ip" ON "audit"."admin_audit_logs" ("ip_address", "created_at" DESC)`);

    // Security policies indexes
    await queryRunner.query(`CREATE INDEX "idx_security_policies_type" ON "security"."security_policies" ("type", "is_active") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_security_policies_active" ON "security"."security_policies" ("is_active") WHERE "deleted_at" IS NULL`);

    // Admin API keys indexes
    await queryRunner.query(`CREATE INDEX "idx_admin_api_keys_admin" ON "security"."admin_api_keys" ("admin_id", "is_active") WHERE "is_active" = TRUE`);
    await queryRunner.query(`CREATE INDEX "idx_admin_api_keys_active" ON "security"."admin_api_keys" ("is_active") WHERE "is_active" = TRUE`);
    await queryRunner.query(`CREATE INDEX "idx_admin_api_keys_expires" ON "security"."admin_api_keys" ("expires_at") WHERE "expires_at" IS NOT NULL`);

    // Admin login attempts indexes
    await queryRunner.query(`CREATE INDEX "idx_admin_login_attempts_admin" ON "security"."admin_login_attempts" ("admin_id", "attempted_at" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_admin_login_attempts_email" ON "security"."admin_login_attempts" ("email", "attempted_at" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_admin_login_attempts_ip" ON "security"."admin_login_attempts" ("ip_address", "attempted_at" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_admin_login_attempts_result" ON "security"."admin_login_attempts" ("result", "attempted_at" DESC)`);

    // IP access control indexes
    await queryRunner.query(`CREATE INDEX "idx_ip_access_control_ip" ON "security"."ip_access_control" ("ip_address", "type") WHERE "is_active" = TRUE`);
    await queryRunner.query(`CREATE INDEX "idx_ip_access_control_type" ON "security"."ip_access_control" ("type", "is_active") WHERE "is_active" = TRUE`);

    // System configs indexes
    await queryRunner.query(`CREATE INDEX "idx_system_configs_key" ON "system"."system_configs" ("config_key") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_system_configs_category" ON "system"."system_configs" ("category") WHERE "deleted_at" IS NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes in reverse order
    await queryRunner.query(`DROP INDEX IF EXISTS "system"."idx_system_configs_category"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "system"."idx_system_configs_key"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_ip_access_control_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_ip_access_control_ip"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_admin_login_attempts_result"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_admin_login_attempts_ip"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_admin_login_attempts_email"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_admin_login_attempts_admin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_admin_api_keys_expires"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_admin_api_keys_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_admin_api_keys_admin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_security_policies_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "security"."idx_security_policies_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "audit"."idx_admin_audit_logs_ip"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "audit"."idx_admin_audit_logs_resource"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "audit"."idx_admin_audit_logs_action"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "audit"."idx_admin_audit_logs_user"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_admin_sessions_ip"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_admin_sessions_expiry"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_admin_sessions_admin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_permissions_category"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_permissions_code"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_roles_priority"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_roles_code"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_admins_last_login"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_admins_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_admins_email"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_admin_users_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_admin_users_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "admin"."idx_admin_users_email"`);
  }
}
