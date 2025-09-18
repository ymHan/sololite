import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CameraModule } from './modules/camera.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env['DB_WRITE_HOST'] || 'localhost',
        port: parseInt(process.env['DB_WRITE_PORT'], 10) || 5432,
        username: process.env['DB_WRITE_USERNAME'] || 'postgres',
        password: process.env['DB_WRITE_PASSWORD'] || 'password',
        database: process.env['CAMERA_DB_NAME'] || 'camera_service',
        entities: [__dirname + '/../../libs/entities/camera-service/*.entity.js'],
        synchronize: process.env['NODE_ENV'] !== 'production',
        logging: process.env['NODE_ENV'] === 'development',
      }),
    }),
    CameraModule,
  ],
})
export class AppModule {}
