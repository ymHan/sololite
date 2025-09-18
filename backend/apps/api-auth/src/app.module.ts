import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './modules/auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    // TypeOrmModule.forRootAsync({
    //   useFactory: () => ({
    //     type: 'postgres',
    //     host: process.env['DB_HOST'] || 'localhost',
    //     port: parseInt(process.env['DB_PORT'], 10) || 5432,
    //     username: process.env['DB_USERNAME'] || 'postgres',
    //     password: process.env['DB_PASSWORD'] || 'password',
    //     database: process.env['DB_DATABASE'] || 'sololite_auth',
    //     entities: [__dirname + '/../../libs/entities/auth-service/**/*.entity{.ts,.js}'],
    //     synchronize: process.env['NODE_ENV'] !== 'production',
    //     logging: process.env['NODE_ENV'] === 'development',
    //   }),
    // }),
    AuthModule,
  ],
})
export class AppModule {}
