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
        url: process.env.DATABASE_URL, // postgres://user:pass@host:port/camera_db
        autoLoadEntities: true,
        synchronize: false, // 프로덕션에서는 false
        ssl: false,
        logging: process.env.NODE_ENV === 'development',
      }),
    }),
    CameraModule,
  ],
})
export class AppModule {}
