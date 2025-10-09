import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOptimizedIndexes1704067200002 implements MigrationInterface {
  name = 'CreateOptimizedIndexes1704067200002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Partners table indexes
    await queryRunner.query(`CREATE INDEX "idx_partners_code" ON "partner"."partners" ("code") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partners_status" ON "partner"."partners" ("status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partners_api_key" ON "partner"."partners" ("api_key") WHERE "api_key" IS NOT NULL AND "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partners_email" ON "partner"."partners" ("email") WHERE "email" IS NOT NULL AND "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partners_created_at" ON "partner"."partners" ("created_at" DESC) WHERE "deleted_at" IS NULL`);

    // Partner settings indexes
    await queryRunner.query(`CREATE INDEX "idx_partner_settings_partner_id" ON "partner"."partner_settings" ("partner_id", "setting_key") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partner_settings_key" ON "partner"."partner_settings" ("setting_key") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partner_settings_type" ON "partner"."partner_settings" ("setting_type") WHERE "deleted_at" IS NULL`);

    // Partner permissions indexes
    await queryRunner.query(`CREATE INDEX "idx_partner_permissions_partner_id" ON "partner"."partner_permissions" ("partner_id", "permission_key") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partner_permissions_resource_type" ON "partner"."partner_permissions" ("resource_type", "resource_id") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partner_permissions_expires" ON "partner"."partner_permissions" ("expires_at") WHERE "expires_at" IS NOT NULL AND "deleted_at" IS NULL`);

    // Partner usage indexes
    await queryRunner.query(`CREATE INDEX "idx_partner_usage_partner_month" ON "partner"."partner_usage" ("partner_id", "usage_month" DESC) WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partner_usage_type_month" ON "partner"."partner_usage" ("usage_type", "usage_month" DESC) WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partner_usage_status" ON "partner"."partner_usage" ("status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_partner_usage_billing" ON "partner"."partner_usage" ("billing_amount", "currency") WHERE "deleted_at" IS NULL`);

    // Partner audit logs indexes
    await queryRunner.query(`CREATE INDEX "idx_partner_audit_logs_partner_created" ON "audit"."partner_audit_logs" ("partner_id", "created_at" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_partner_audit_logs_action" ON "audit"."partner_audit_logs" ("action", "created_at" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_partner_audit_logs_resource" ON "audit"."partner_audit_logs" ("resource_type", "resource_id")`);
    await queryRunner.query(`CREATE INDEX "idx_partner_audit_logs_ip" ON "audit"."partner_audit_logs" ("ip_address", "created_at" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_partner_audit_logs_api_key" ON "audit"."partner_audit_logs" ("api_key_used", "created_at" DESC)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes in reverse order
    await queryRunner.query(`DROP INDEX IF EXISTS "audit"."idx_partner_audit_logs_api_key"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "audit"."idx_partner_audit_logs_ip"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "audit"."idx_partner_audit_logs_resource"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "audit"."idx_partner_audit_logs_action"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "audit"."idx_partner_audit_logs_partner_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partner_usage_billing"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partner_usage_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partner_usage_type_month"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partner_usage_partner_month"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partner_permissions_expires"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partner_permissions_resource_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partner_permissions_partner_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partner_settings_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partner_settings_key"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partner_settings_partner_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partners_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partners_email"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partners_api_key"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partners_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "partner"."idx_partners_code"`);
  }
}
