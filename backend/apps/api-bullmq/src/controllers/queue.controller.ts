import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { ReservationService } from '../services/reservation.service';
import { ChannelService } from '../services/channel.service';
import { CreateReservationDto, UpdateReservationDto, CreateChannelDto } from '../dto/create-reservation.dto';
import { ReservationStatus } from '@libs/entities/bullmq-service';

@ApiTags('Queue Management')
@Controller('api/v1/queue')
export class QueueController {
  constructor(
    private readonly reservationService: ReservationService,
    private readonly channelService: ChannelService,
  ) {}

  // =====================================================================
  // Channel Management
  // =====================================================================

  @Post('channels')
  @ApiOperation({ summary: '채널 생성' })
  @ApiResponse({ status: 201, description: '채널이 성공적으로 생성됨' })
  @HttpCode(HttpStatus.CREATED)
  async createChannel(@Body() createChannelDto: CreateChannelDto) {
    return this.channelService.create(createChannelDto);
  }

  @Get('channels')
  @ApiOperation({ summary: '채널 목록 조회' })
  @ApiQuery({ name: 'partnerId', required: false, description: '파트너 ID로 필터링' })
  @ApiResponse({ status: 200, description: '채널 목록 조회 성공' })
  async getChannels(@Query('partnerId') partnerId?: string) {
    return this.channelService.findAll(partnerId);
  }

  @Get('channels/:channelKey')
  @ApiOperation({ summary: '채널 상세 조회' })
  @ApiParam({ name: 'channelKey', description: '채널 키' })
  @ApiResponse({ status: 200, description: '채널 상세 조회 성공' })
  async getChannel(@Param('channelKey') channelKey: string) {
    return this.channelService.findByKey(channelKey);
  }

  // =====================================================================
  // Reservation Management
  // =====================================================================

  @Post('reservations')
  @ApiOperation({ summary: '녹화 예약 생성' })
  @ApiResponse({ status: 201, description: '예약이 성공적으로 생성됨' })
  @HttpCode(HttpStatus.CREATED)
  async createReservation(@Body() createReservationDto: CreateReservationDto) {
    return this.reservationService.create(createReservationDto);
  }

  @Get('reservations')
  @ApiOperation({ summary: '예약 목록 조회' })
  @ApiQuery({ name: 'partnerId', required: false, description: '파트너 ID로 필터링' })
  @ApiQuery({ name: 'status', required: false, description: '상태로 필터링' })
  @ApiQuery({ name: 'channelKey', required: false, description: '채널 키로 필터링' })
  @ApiResponse({ status: 200, description: '예약 목록 조회 성공' })
  async getReservations(
    @Query('partnerId') partnerId?: string,
    @Query('status') status?: ReservationStatus,
    @Query('channelKey') channelKey?: string,
  ) {
    return this.reservationService.findAll({ partnerId, status, channelKey });
  }

  @Get('reservations/:id')
  @ApiOperation({ summary: '예약 상세 조회' })
  @ApiParam({ name: 'id', description: '예약 ID' })
  @ApiResponse({ status: 200, description: '예약 상세 조회 성공' })
  async getReservation(@Param('id') id: string) {
    return this.reservationService.findById(id);
  }

  @Put('reservations/:id')
  @ApiOperation({ summary: '예약 수정' })
  @ApiParam({ name: 'id', description: '예약 ID' })
  @ApiResponse({ status: 200, description: '예약 수정 성공' })
  async updateReservation(
    @Param('id') id: string,
    @Body() updateReservationDto: UpdateReservationDto,
  ) {
    return this.reservationService.update(id, updateReservationDto);
  }

  @Delete('reservations/:id')
  @ApiOperation({ summary: '예약 취소' })
  @ApiParam({ name: 'id', description: '예약 ID' })
  @ApiResponse({ status: 200, description: '예약 취소 성공' })
  async cancelReservation(
    @Param('id') id: string,
    @Body('reason') reason?: string,
    @Body('updatedBy') updatedBy?: string,
  ) {
    return this.reservationService.cancel(id, reason, updatedBy);
  }

  // =====================================================================
  // Queue Status & Management
  // =====================================================================

  @Get('status')
  @ApiOperation({ summary: '큐 상태 조회' })
  @ApiResponse({ status: 200, description: '큐 상태 조회 성공' })
  async getQueueStatus() {
    return this.reservationService.getQueueStatus();
  }

  @Get('reservations/:id/logs')
  @ApiOperation({ summary: '예약 로그 조회' })
  @ApiParam({ name: 'id', description: '예약 ID' })
  @ApiResponse({ status: 200, description: '예약 로그 조회 성공' })
  async getReservationLogs(@Param('id') id: string) {
    return this.reservationService.getLogs(id);
  }
}
