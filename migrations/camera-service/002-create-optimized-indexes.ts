import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOptimizedIndexes1704067200002 implements MigrationInterface {
  name = 'CreateOptimizedIndexes1704067200002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Camera Devices table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_devices_partner_id" ON "camera"."devices" ("partner_id")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_devices_status" ON "camera"."devices" ("status")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_devices_camera_key" ON "camera"."devices" ("camera_key")`);

    // Tags GIN index for array search
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_devices_tags_gin" ON "camera"."devices" USING GIN ("tags") WHERE "tags" IS NOT NULL`);

    // Location indexes (for future PostGIS integration)
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_devices_latitude" ON "camera"."devices" ("latitude") WHERE "latitude" IS NOT NULL`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_devices_longitude" ON "camera"."devices" ("longitude") WHERE "longitude" IS NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "camera"."idx_devices_longitude"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "camera"."idx_devices_latitude"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "camera"."idx_devices_tags_gin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "camera"."idx_devices_camera_key"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "camera"."idx_devices_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "camera"."idx_devices_partner_id"`);
  }
}
