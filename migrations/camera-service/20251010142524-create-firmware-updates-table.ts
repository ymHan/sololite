import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateFirmwareUpdatesTable$(date +%Y%m%d%H%M%S) implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // firmware_updates 테이블 생성
    await queryRunner.createTable(
      new Table({
        name: 'firmware_updates',
        schema: 'camera',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          {
            name: 'device_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'firmware_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'from_version',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'to_version',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'status',
            type: 'text',
            isNullable: false,
            default: "'pending'",
          },
          {
            name: 'progress_percent',
            type: 'integer',
            default: 0,
          },
          {
            name: 'started_at',
            type: 'timestamp with time zone',
            isNullable: true,
          },
          {
            name: 'completed_at',
            type: 'timestamp with time zone',
            isNullable: true,
          },
          {
            name: 'error_message',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'error_code',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'retry_count',
            type: 'integer',
            default: 0,
          },
          {
            name: 'max_retries',
            type: 'integer',
            default: 3,
          },
          {
            name: 'download_url',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'checksum_verified',
            type: 'boolean',
            default: false,
          },
          {
            name: 'backup_created',
            type: 'boolean',
            default: false,
          },
          {
            name: 'backup_path',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'initiated_by',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'scheduled_at',
            type: 'timestamp with time zone',
            isNullable: true,
          },
          {
            name: 'metadata',
            type: 'jsonb',
            default: "'{}'",
          },
          {
            name: 'created_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamp with time zone',
            default: 'now()',
          },
          {
            name: 'deleted_at',
            type: 'timestamp with time zone',
            isNullable: true,
          },
        ],
      }),
      true,
    );

    // CHECK constraint 추가
    await queryRunner.query(`
      ALTER TABLE camera.firmware_updates
      ADD CONSTRAINT firmware_updates_status_check
      CHECK (status IN ('pending', 'downloading', 'downloaded', 'installing', 'verifying', 'completed', 'failed', 'rolled_back', 'cancelled'))
    `);

    await queryRunner.query(`
      ALTER TABLE camera.firmware_updates
      ADD CONSTRAINT firmware_updates_progress_check
      CHECK (progress_percent BETWEEN 0 AND 100)
    `);

    // 인덱스 생성
    await queryRunner.createIndex(
      'firmware_updates',
      new TableIndex({
        name: 'idx_firmware_updates_device_id',
        columnNames: ['device_id'],
        schema: 'camera',
      }),
    );

    await queryRunner.createIndex(
      'firmware_updates',
      new TableIndex({
        name: 'idx_firmware_updates_status',
        columnNames: ['status'],
        schema: 'camera',
      }),
    );

    await queryRunner.createIndex(
      'firmware_updates',
      new TableIndex({
        name: 'idx_firmware_updates_scheduled_at',
        columnNames: ['scheduled_at'],
        schema: 'camera',
      }),
    );

    await queryRunner.createIndex(
      'firmware_updates',
      new TableIndex({
        name: 'idx_firmware_updates_deleted_at',
        columnNames: ['deleted_at'],
        schema: 'camera',
      }),
    );

    // 외래키 제약조건 추가
    await queryRunner.createForeignKey(
      'firmware_updates',
      new TableForeignKey({
        columnNames: ['device_id'],
        referencedTableName: 'devices',
        referencedColumnNames: ['id'],
        referencedSchema: 'camera',
        onDelete: 'CASCADE',
        name: 'fk_firmware_updates_device_id',
      }),
    );

    await queryRunner.createForeignKey(
      'firmware_updates',
      new TableForeignKey({
        columnNames: ['firmware_id'],
        referencedTableName: 'firmwares',
        referencedColumnNames: ['id'],
        referencedSchema: 'camera',
        onDelete: 'CASCADE',
        name: 'fk_firmware_updates_firmware_id',
      }),
    );

    // updated_at 트리거 생성
    await queryRunner.query(`
      CREATE TRIGGER update_firmware_updates_updated_at
      BEFORE UPDATE ON camera.firmware_updates
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 트리거 삭제
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS update_firmware_updates_updated_at ON camera.firmware_updates;
    `);

    // 외래키 제약조건 삭제
    await queryRunner.dropForeignKey('firmware_updates', 'fk_firmware_updates_firmware_id');
    await queryRunner.dropForeignKey('firmware_updates', 'fk_firmware_updates_device_id');

    // 인덱스 삭제
    await queryRunner.dropIndex('firmware_updates', 'idx_firmware_updates_deleted_at');
    await queryRunner.dropIndex('firmware_updates', 'idx_firmware_updates_scheduled_at');
    await queryRunner.dropIndex('firmware_updates', 'idx_firmware_updates_status');
    await queryRunner.dropIndex('firmware_updates', 'idx_firmware_updates_device_id');

    // 테이블 삭제
    await queryRunner.dropTable('camera.firmware_updates');
  }
}
