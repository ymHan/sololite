import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOptimizedIndexes1704067200002 implements MigrationInterface {
  name = 'CreateOptimizedIndexes1704067200002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Saga states indexes
    await queryRunner.query(`CREATE INDEX "idx_saga_states_status_created" ON "saga"."saga_states" ("status", "created_at" DESC) WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_states_type_status" ON "saga"."saga_states" ("saga_type", "status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_states_retry" ON "saga"."saga_states" ("next_retry_at") WHERE "next_retry_at" IS NOT NULL AND "status" = 'PENDING' AND "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_states_step" ON "saga"."saga_states" ("current_step", "status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_states_created_at" ON "saga"."saga_states" ("created_at" DESC) WHERE "deleted_at" IS NULL`);

    // Saga events indexes
    await queryRunner.query(`CREATE INDEX "idx_saga_events_saga_created" ON "saga"."saga_events" ("saga_id", "event_time" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_saga_events_type_created" ON "saga"."saga_events" ("event_type", "event_time" DESC)`);
    await queryRunner.query(`CREATE INDEX "idx_saga_events_event_time" ON "saga"."saga_events" ("event_time" DESC)`);

    // Saga steps indexes
    await queryRunner.query(`CREATE INDEX "idx_saga_steps_saga_order" ON "saga"."saga_steps" ("saga_id", "step_order") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_steps_status" ON "saga"."saga_steps" ("status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_steps_step_name" ON "saga"."saga_steps" ("step_name", "status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_steps_created_at" ON "saga"."saga_steps" ("created_at" DESC) WHERE "deleted_at" IS NULL`);

    // Saga compensations indexes
    await queryRunner.query(`CREATE INDEX "idx_saga_compensations_saga_status" ON "saga"."saga_compensations" ("saga_id", "status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_compensations_type_status" ON "saga"."saga_compensations" ("compensation_type", "status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_compensations_retry" ON "saga"."saga_compensations" ("next_retry_at") WHERE "next_retry_at" IS NOT NULL AND "status" = 'PENDING' AND "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_compensations_step" ON "saga"."saga_compensations" ("step_name", "status") WHERE "deleted_at" IS NULL`);
    await queryRunner.query(`CREATE INDEX "idx_saga_compensations_created_at" ON "saga"."saga_compensations" ("created_at" DESC) WHERE "deleted_at" IS NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes in reverse order
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_compensations_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_compensations_step"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_compensations_retry"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_compensations_type_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_compensations_saga_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_steps_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_steps_step_name"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_steps_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_steps_saga_order"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_events_event_time"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_events_type_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_events_saga_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_states_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_states_step"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_states_retry"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_states_type_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "saga"."idx_saga_states_status_created"`);
  }
}
