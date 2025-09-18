import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminModule } from './modules';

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
        database: process.env['ADMIN_DB_NAME'] || 'admin_service',
        entities: [__dirname + '/../../libs/entities/admin-service/*.entity.js'],
        synchronize: process.env['NODE_ENV'] !== 'production',
        logging: process.env['NODE_ENV'] === 'development',
      }),
    }),
    AdminModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
