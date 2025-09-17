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
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import {
  JwtAuthGuard,
  ApiKeyGuard,
  ResponseUtil,
  RateLimit,
  RateLimitOptions,
  CurrentUser,
  UserPayload,
  normOffset,
  normLimit,
} from '../libs/mock-common';
import { ReservationService } from '../services/reservation.service';
import { ChannelService } from '../services/channel.service';
import {
  CreateReservationDto,
  UpdateReservationDto,
  CreateChannelDto,
} from '../dto/create-reservation.dto';
import { ReservationStatus } from '@libs/entities/bullmq-service';

@ApiTags('Queue Management')
@Controller('api/v1/queue')
@UseGuards(ApiKeyGuard)
@ApiBearerAuth('JWT-auth')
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
  @RateLimit(RateLimitOptions.STRICT)
  @UseGuards(JwtAuthGuard)
  async createChannel(
    @Body() createChannelDto: CreateChannelDto,
    @CurrentUser() _user?: UserPayload,
  ) {
    const channel = await this.channelService.create(createChannelDto);
    return ResponseUtil.created(channel, '채널이 성공적으로 생성되었습니다.');
  }

  @Get('channels')
  @ApiOperation({ summary: '채널 목록 조회' })
  @ApiQuery({ name: 'partnerId', required: false, description: '파트너 ID로 필터링' })
  @ApiQuery({ name: 'offset', required: false, description: '페이지 오프셋' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiResponse({ status: 200, description: '채널 목록 조회 성공' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async getChannels(
    @Query('partnerId') partnerId?: string,
    @Query('offset') offset?: string,
    @Query('limit') limit?: string,
  ) {
    const normalizedOffset = normOffset(offset);
    const normalizedLimit = normLimit(limit);
    const channels = await this.channelService.findAll(partnerId);
    return ResponseUtil.list(channels, normalizedOffset, normalizedLimit, channels.length);
  }

  @Get('channels/:channelKey')
  @ApiOperation({ summary: '채널 상세 조회' })
  @ApiParam({ name: 'channelKey', description: '채널 키' })
  @ApiResponse({ status: 200, description: '채널 상세 조회 성공' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getChannel(@Param('channelKey') channelKey: string) {
    const channel = await this.channelService.findByKey(channelKey);
    return { success: true, data: channel, message: '채널 정보를 성공적으로 조회했습니다.' };
  }

  // =====================================================================
  // Reservation Management
  // =====================================================================

  @Post('reservations')
  @ApiOperation({ summary: '녹화 예약 생성' })
  @ApiResponse({ status: 201, description: '예약이 성공적으로 생성됨' })
  @HttpCode(HttpStatus.CREATED)
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async createReservation(@Body() createReservationDto: CreateReservationDto) {
    const reservation = await this.reservationService.create(createReservationDto);
    return { success: true, data: reservation, message: '녹화 예약이 성공적으로 생성되었습니다.' };
  }

  @Get('reservations')
  @ApiOperation({ summary: '예약 목록 조회' })
  @ApiQuery({ name: 'partnerId', required: false, description: '파트너 ID로 필터링' })
  @ApiQuery({ name: 'status', required: false, description: '상태로 필터링' })
  @ApiQuery({ name: 'channelKey', required: false, description: '채널 키로 필터링' })
  @ApiQuery({ name: 'offset', required: false, description: '페이지 오프셋' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기' })
  @ApiResponse({ status: 200, description: '예약 목록 조회 성공' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async getReservations(
    @Query('partnerId') partnerId?: string,
    @Query('status') status?: ReservationStatus,
    @Query('channelKey') channelKey?: string,
    @Query('offset') offset?: string,
    @Query('limit') limit?: string,
  ) {
    const normalizedOffset = normOffset(offset);
    const normalizedLimit = normLimit(limit);
    const reservations = await this.reservationService.findAll({ partnerId, status, channelKey });
    return ResponseUtil.list(reservations, normalizedOffset, normalizedLimit, reservations.length);
  }

  @Get('reservations/:id')
  @ApiOperation({ summary: '예약 상세 조회' })
  @ApiParam({ name: 'id', description: '예약 ID' })
  @ApiResponse({ status: 200, description: '예약 상세 조회 성공' })
  @RateLimit(RateLimitOptions.DEFAULT)
  async getReservation(@Param('id') id: string) {
    const reservation = await this.reservationService.findById(id);
    return ResponseUtil.success(reservation, '예약 정보를 성공적으로 조회했습니다.');
  }

  @Put('reservations/:id')
  @ApiOperation({ summary: '예약 수정' })
  @ApiParam({ name: 'id', description: '예약 ID' })
  @ApiResponse({ status: 200, description: '예약 수정 성공' })
  // @RateLimit({ ttl: 60, limit: 20 })  // 경로 문제로 임시 비활성화
  async updateReservation(
    @Param('id') id: string,
    @Body() updateReservationDto: UpdateReservationDto,
  ) {
    const reservation = await this.reservationService.update(id, updateReservationDto);
    return { success: true, data: reservation, message: '예약이 성공적으로 수정되었습니다.' };
  }

  @Delete('reservations/:id')
  @ApiOperation({ summary: '예약 취소' })
  @ApiParam({ name: 'id', description: '예약 ID' })
  @ApiResponse({ status: 200, description: '예약 취소 성공' })
  // @RateLimit({ ttl: 60, limit: 10 })  // 경로 문제로 임시 비활성화
  async cancelReservation(
    @Param('id') id: string,
    @Body('reason') reason?: string,
    @Body('updatedBy') updatedBy?: string,
  ) {
    const reservation = await this.reservationService.cancel(id, reason, updatedBy);
    return { success: true, data: reservation, message: '예약이 성공적으로 취소되었습니다.' };
  }

  // =====================================================================
  // Queue Status & Management
  // =====================================================================

  @Get('status')
  @ApiOperation({ summary: '큐 상태 조회' })
  @ApiResponse({ status: 200, description: '큐 상태 조회 성공' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getQueueStatus() {
    const status = await this.reservationService.getQueueStatus();
    return { success: true, data: status, message: '큐 상태를 성공적으로 조회했습니다.' };
  }

  @Get('reservations/:id/logs')
  @ApiOperation({ summary: '예약 로그 조회' })
  @ApiParam({ name: 'id', description: '예약 ID' })
  @ApiResponse({ status: 200, description: '예약 로그 조회 성공' })
  // @RateLimit({ ttl: 60, limit: 100 })  // 경로 문제로 임시 비활성화
  async getReservationLogs(@Param('id') id: string) {
    const logs = await this.reservationService.getLogs(id);
    return { success: true, data: logs, message: '예약 로그를 성공적으로 조회했습니다.' };
  }
}
