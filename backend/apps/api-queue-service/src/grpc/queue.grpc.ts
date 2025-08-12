// apps/api-queue-service/src/grpc/queue.grpc.ts
import { Controller, NotFoundException } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PartnerEntity } from '@entities/queue-service';
import * as crypto from 'crypto';

type Timestamp = { seconds: number; nanos: number };
const toTimestamp = (d?: Date): Timestamp | undefined => {
  if (!d) return undefined;
  const ms = d.getTime();
  return { seconds: Math.floor(ms / 1000), nanos: (ms % 1000) * 1e6 };
};

@Controller()
export class QueueGrpcController {
  constructor(
    @InjectRepository(PartnerEntity)
    private readonly partnerRepo: Repository<PartnerEntity>,
  ) {}

  // rpc CreatePartner(CreatePartnerRequest) returns (PartnerResponse);
  @GrpcMethod('QueueService', 'CreatePartner')
  async createPartner(req: { name: string; api_key?: string }) {
    const apiKey = req.api_key ?? crypto.randomBytes(32).toString('hex'); // 64-char
    const saved = await this.partnerRepo.save(this.partnerRepo.create({ name: req.name, apiKey }));

    return {
      partner: {
        id: saved.id,
        name: saved.name,
        api_key: saved.apiKey,
        created_at: toTimestamp(saved.createdAt),
        updated_at: toTimestamp(saved.updatedAt),
      },
    };
  }

  // rpc GetPartner(PartnerIdRequest) returns (PartnerResponse);
  @GrpcMethod('QueueService', 'GetPartner')
  async getPartner(req: { id: string }) {
    const p = await this.partnerRepo.findOne({ where: { id: req.id } });
    if (!p) throw new NotFoundException('Partner not found');

    return {
      partner: {
        id: p.id,
        name: p.name,
        api_key: p.apiKey,
        created_at: toTimestamp(p.createdAt),
        updated_at: toTimestamp(p.updatedAt),
      },
    };
  }
}
