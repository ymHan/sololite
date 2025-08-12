// apps/api-queue-service/src/queue/queue.controller.ts
import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { QueueService } from './queue.service';
import { CreateReservationDto } from '../dto/create-reservation.dto';
import { UpdateStatusDto } from '../dto/update-status.dto';
import { ListReservationsDto } from '../dto/list-reservations.dto';
import { GetByIdParams } from '../dto/get-by-id.params';

@Controller('reservations')
export class QueueController {
  constructor(private readonly svc: QueueService) {}

  @Post()
  async create(@Body() dto: CreateReservationDto) {
    // 문자열 ISO8601 → Date 변환
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    return this.svc.createReservation({
      partnerId: dto.partnerId,
      channelKey: dto.channelKey,
      startTime: start,
      endTime: end,
      overlayRequired: dto.overlayRequired ?? false,
      createdBy: dto.createdBy,
      createdByType: dto.createdByType ?? 'api',
    });
  }

  @Post(':id/status')
  async updateStatus(@Param() p: GetByIdParams, @Body() dto: Omit<UpdateStatusDto, 'id'>) {
    return this.svc.updateReservationStatus(p.id, dto.status, dto.updatedBy);
  }

  @Get()
  async list(@Query() q: ListReservationsDto) {
    // 간단 페이징/필터—추후 필요 시 서비스로 옮겨도 됨
    return this.svc.getReservationsFiltered(q);
  }

  @Get(':id')
  async detail(@Param() p: GetByIdParams) {
    return this.svc.getReservationById(p.id);
  }
}
