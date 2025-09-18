import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartnerController } from '../controllers/partner.controller';
import { PartnerService } from '../services/partner.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([]), // entities will be added here
  ],
  controllers: [PartnerController],
  providers: [PartnerService],
  exports: [PartnerService],
})
export class PartnerModule {}
