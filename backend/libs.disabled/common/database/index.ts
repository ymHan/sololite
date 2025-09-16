import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService, ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const writeHost = config.get<string>('DB_WRITE_HOST');
        const readHost = config.get<string>('DB_READ_HOST');

        const writePort = config.get<number>('DB_WRITE_PORT');
        const readPort = config.get<number>('DB_READ_PORT');

        const poolMax = config.get<number>('DB_POOL_MAX');
        const poolMin = config.get<number>('DB_POOL_MIN');
        const stmtTO = config.get<number>('DB_STATEMENT_TIMEOUT_MS');

        return {
          type: 'postgres',
          username: config.get<string>('DB_USER'),
          password: config.get<string>('DB_PASS'),
          database: config.get<string>('DB_NAME'),
          replication: {
            master: { host: writeHost, port: writePort },
            slaves: [{ host: readHost, port: readPort }],
          },
          extra: {
            max: poolMax,
            min: poolMin,
            statement_timeout: stmtTO,
            application_name: 'api-queue-service',
            keepAlive: true,
          },
          autoLoadEntities: true,
          synchronize: false,
          logging: true,
        };
      },
    }),
  ],
  exports: [TypeOrmModule],
})
export class CommonDatabaseModule {}
