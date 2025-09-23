import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKeyService } from '../services/api-key.service';
import { ApiKeyGuard } from '../guards/api-key.guard';
import { ApiKey } from '../../entities/auth-service/api-key.entity';
import { Partner } from '../../entities/partner-service/partner.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApiKey, Partner]),
  ],
  providers: [ApiKeyService, ApiKeyGuard],
  exports: [ApiKeyService, ApiKeyGuard],
})
export class ApiKeyModule {}
