import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { AppConfigModule } from './config/config.module';
import { PartnerModule } from './partner/partner.module';

@Module({
  imports: [
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cs: ConfigService) => {
        const host = cs.get<string>('DB_WRITE_HOST') || 'localhost';
        const port = cs.get<number>('DB_WRITE_PORT') || 5432;
        const username = cs.get<string>('DB_USER') || 'postgres';
        const password = cs.get<string>('DB_PASS') || 'password';
        const database = cs.get<string>('DB_NAME') || 'sololite';

        return {
          type: 'postgres',
          host,
          port,
          username,
          password,
          database,
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          synchronize: false,
          autoLoadEntities: true,
          logging: cs.get('NODE_ENV') === 'development',
        };
      },
    }),
    PartnerModule,
  ],
})
export class AppModule {}

