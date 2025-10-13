import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOptimizedIndexes1704067200002 implements MigrationInterface {
  name = 'CreateOptimizedIndexes1704067200002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // File Metadata table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_metadata_original_name_uploaded_by" ON "files"."file_metadata" ("original_name", "uploaded_by")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_metadata_file_type_created_at" ON "files"."file_metadata" ("file_type", "created_at")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_metadata_status_created_at" ON "files"."file_metadata" ("status", "created_at")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_metadata_uploaded_by" ON "files"."file_metadata" ("uploaded_by")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_metadata_created_at" ON "files"."file_metadata" ("created_at")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_metadata_partner_id" ON "files"."file_metadata" ("partner_id")`);

    // Full-text search index for file metadata
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_metadata_fts" ON "files"."file_metadata" USING GIN (to_tsvector('english', COALESCE("original_name", '') || ' ' || COALESCE("description", '') || ' ' || COALESCE("stored_name", '')))`);

    // Tags GIN index for array search
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_metadata_tags_gin" ON "files"."file_metadata" USING GIN ("tags") WHERE "tags" IS NOT NULL AND array_length("tags", 1) > 0`);

    // File Access Logs table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_access_logs_user_created" ON "files"."file_access_logs" ("user_id", "created_at" DESC) WHERE "user_id" IS NOT NULL`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_access_logs_file_created" ON "files"."file_access_logs" ("file_id", "created_at" DESC)`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_file_access_logs_ip_created" ON "files"."file_access_logs" ("ip_address", "created_at" DESC)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_access_logs_ip_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_access_logs_file_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_access_logs_user_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_metadata_tags_gin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_metadata_fts"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_metadata_partner_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_metadata_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_metadata_uploaded_by"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_metadata_status_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_metadata_file_type_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "files"."idx_file_metadata_original_name_uploaded_by"`);
  }
}
