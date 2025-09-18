import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartnerModule } from './modules/partner.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env['DB_WRITE_HOST'] || 'localhost',
        port: parseInt(process.env['DB_WRITE_PORT'], 10) || 5432,
        username: process.env['DB_WRITE_USERNAME'] || 'postgres',
        password: process.env['DB_WRITE_PASSWORD'] || 'password',
        database: process.env['PARTNER_DB_NAME'] || 'partner_service',
        entities: [__dirname + '/../../libs/entities/partner-service/*.entity{.ts,.js}'],
        synchronize: process.env['NODE_ENV'] === 'development',
        logging: process.env['NODE_ENV'] === 'development',
      }),
    }),
    PartnerModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
