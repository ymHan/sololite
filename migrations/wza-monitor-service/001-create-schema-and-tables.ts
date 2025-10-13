import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchemaAndTables1704067200001 implements MigrationInterface {
  name = 'CreateSchemaAndTables1704067200001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create wza_monitor_service schema
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "wza_monitor_service"`);

    // Create wowza_servers table
    await queryRunner.query(`
      CREATE TABLE "wza_monitor_service"."wowza_servers" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(255) NOT NULL,
        "host" character varying(255) NOT NULL,
        "port" integer NOT NULL DEFAULT 8086,
        "username" character varying(255),
        "password_hash" text,
        "status" character varying(20) NOT NULL DEFAULT 'INACTIVE',
        "last_health_check" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_wowza_servers_id" PRIMARY KEY ("id")
      )
    `);

    // Create streams table
    await queryRunner.query(`
      CREATE TABLE "wza_monitor_service"."streams" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "server_id" uuid NOT NULL,
        "name" character varying(255) NOT NULL,
        "application_name" character varying(255) NOT NULL,
        "stream_name" character varying(255) NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'INACTIVE',
        "source_url" character varying(500),
        "destination_url" character varying(500),
        "bitrate" integer,
        "framerate" integer,
        "resolution" character varying(50),
        "codec" character varying(50),
        "connections" integer NOT NULL DEFAULT '0',
        "bandwidth" decimal(10,2) NOT NULL DEFAULT '0',
        "is_recording" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_streams_id" PRIMARY KEY ("id")
      )
    `);

    // Create metrics table
    await queryRunner.query(`
      CREATE TABLE "wza_monitor_service"."metrics" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "server_id" uuid NOT NULL,
        "stream_id" uuid,
        "type" character varying(50) NOT NULL,
        "value" numeric NOT NULL,
        "timestamp" TIMESTAMP WITH TIME ZONE NOT NULL,
        "metadata" jsonb,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_metrics_id" PRIMARY KEY ("id")
      )
    `);

    // Create server_health table
    await queryRunner.query(`
      CREATE TABLE "wza_monitor_service"."server_health" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "server_id" uuid NOT NULL,
        "status" character varying(20) NOT NULL,
        "cpu_usage" decimal(5,2) NOT NULL DEFAULT '0',
        "memory_usage" decimal(5,2) NOT NULL DEFAULT '0',
        "disk_usage" decimal(5,2) NOT NULL DEFAULT '0',
        "network_in" integer NOT NULL DEFAULT '0',
        "network_out" integer NOT NULL DEFAULT '0',
        "active_connections" integer NOT NULL DEFAULT '0',
        "response_time" decimal(8,3) NOT NULL DEFAULT '0',
        "last_check" TIMESTAMP NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_server_health_id" PRIMARY KEY ("id")
      )
    `);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "wza_monitor_service"."streams" 
      ADD CONSTRAINT "FK_streams_server_id" 
      FOREIGN KEY ("server_id") REFERENCES "wza_monitor_service"."wowza_servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "wza_monitor_service"."metrics" 
      ADD CONSTRAINT "FK_metrics_server_id" 
      FOREIGN KEY ("server_id") REFERENCES "wza_monitor_service"."wowza_servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "wza_monitor_service"."metrics" 
      ADD CONSTRAINT "FK_metrics_stream_id" 
      FOREIGN KEY ("stream_id") REFERENCES "wza_monitor_service"."streams"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "wza_monitor_service"."server_health" 
      ADD CONSTRAINT "FK_server_health_server_id" 
      FOREIGN KEY ("server_id") REFERENCES "wza_monitor_service"."wowza_servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(`ALTER TABLE "wza_monitor_service"."server_health" DROP CONSTRAINT "FK_server_health_server_id"`);
    await queryRunner.query(`ALTER TABLE "wza_monitor_service"."metrics" DROP CONSTRAINT "FK_metrics_stream_id"`);
    await queryRunner.query(`ALTER TABLE "wza_monitor_service"."metrics" DROP CONSTRAINT "FK_metrics_server_id"`);
    await queryRunner.query(`ALTER TABLE "wza_monitor_service"."streams" DROP CONSTRAINT "FK_streams_server_id"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "wza_monitor_service"."server_health"`);
    await queryRunner.query(`DROP TABLE "wza_monitor_service"."metrics"`);
    await queryRunner.query(`DROP TABLE "wza_monitor_service"."streams"`);
    await queryRunner.query(`DROP TABLE "wza_monitor_service"."wowza_servers"`);
    
    // Drop schema
    await queryRunner.query(`DROP SCHEMA "wza_monitor_service"`);
  }
}
