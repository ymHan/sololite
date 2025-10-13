import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOptimizedIndexes1704067200002 implements MigrationInterface {
  name = 'CreateOptimizedIndexes1704067200002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Wowza Servers table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_wowza_servers_status" ON "wza_monitor_service"."wowza_servers" ("status")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_wowza_servers_last_health_check" ON "wza_monitor_service"."wowza_servers" ("last_health_check")`);

    // Streams table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_streams_server_id" ON "wza_monitor_service"."streams" ("server_id")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_streams_status" ON "wza_monitor_service"."streams" ("status")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_streams_created_at" ON "wza_monitor_service"."streams" ("created_at")`);

    // Metrics table indexes (time-series optimized)
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_metrics_server_timestamp" ON "wza_monitor_service"."metrics" ("server_id", "timestamp" DESC)`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_metrics_stream_timestamp" ON "wza_monitor_service"."metrics" ("stream_id", "timestamp" DESC) WHERE "stream_id" IS NOT NULL`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_metrics_type_timestamp" ON "wza_monitor_service"."metrics" ("type", "timestamp" DESC)`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_metrics_timestamp" ON "wza_monitor_service"."metrics" ("timestamp" DESC)`);

    // Server Health table indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_server_health_server_id" ON "wza_monitor_service"."server_health" ("server_id")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_server_health_status" ON "wza_monitor_service"."server_health" ("status")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_server_health_last_check" ON "wza_monitor_service"."server_health" ("last_check")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_server_health_created_at" ON "wza_monitor_service"."server_health" ("created_at")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_server_health_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_server_health_last_check"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_server_health_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_server_health_server_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_metrics_timestamp"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_metrics_type_timestamp"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_metrics_stream_timestamp"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_metrics_server_timestamp"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_streams_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_streams_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_streams_server_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_wowza_servers_last_health_check"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "wza_monitor_service"."idx_wowza_servers_status"`);
  }
}
