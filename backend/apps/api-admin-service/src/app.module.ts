import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { AppConfigModule } from './config/config.module';
import { Admin } from '@entities-admin/admin.entity';
import { AuditLog } from '@entities-admin/audit-log.entity';

@Module({
  imports: [
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cs: ConfigService) => {
        const host = cs.get<string>('db.host')!;
        const port = cs.get<number>('db.port')!; // write
        const readHost = cs.get<string>('db.readHost')!; // read
        const readPort = cs.get<number>('db.readPort')!; // read
        const username = cs.get<string>('db.user')!;
        const password = cs.get<string>('db.pass')!;
        const database = cs.get<string>('db.name')!;
        const schema = cs.get<string>('db.schema');
        const ssl = cs.get<boolean>('db.ssl');

        return {
          type: 'postgres',
          replication: {
            master: { host, port, username, password, database },
            slaves: [{ host: readHost, port: readPort, username, password, database }],
          },
          schema,
          ssl,
          entities: [Admin, AuditLog],
          synchronize: false,
          autoLoadEntities: false,
          logging: false,
        };
      },
    }),
    TypeOrmModule.forFeature([Admin, AuditLog]),
  ],
})
export class AppModule {}
