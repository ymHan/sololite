import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKeyService } from '../services/api-key.service';
import { ApiKeyGuard } from '../guards/api-key.guard';
import { ApiKey } from '@libs/entities/auth-service/api-key.entity';
import { Partner } from '@libs/entities/partner-service/partner.entity';
import { SagaModule } from '@libs/saga';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApiKey], 'write'),
    TypeOrmModule.forFeature([ApiKey], 'read'),
    TypeOrmModule.forFeature([Partner], 'write'),
    TypeOrmModule.forFeature([Partner], 'read'),
    SagaModule, // ReadWriteSplitService 제공
  ],
  providers: [ApiKeyService, ApiKeyGuard],
  exports: [ApiKeyService, ApiKeyGuard],
})
export class ApiKeyModule {}

// 데이터베이스 연결 없이 사용할 수 있는 모듈
@Module({
  providers: [ApiKeyGuard],
  exports: [ApiKeyGuard],
})
export class ApiKeyGuardModule {}
