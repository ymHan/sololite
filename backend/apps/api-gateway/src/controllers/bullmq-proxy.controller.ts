import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { URLSearchParams } from 'url';
import { ApiTags } from '@nestjs/swagger';
import { ServiceRegistryService } from '../services/service-registry.service';
import axios, { AxiosError } from 'axios';
import {
  CreateChannelDto,
  UpdateChannelDto,
  GetChannelsQueryDto,
  CreateReservationDto,
  UpdateReservationDto,
  GetReservationsQueryDto,
  AddJobDto,
  GetJobsQueryDto,
  UpdateQueueSettingsDto,
  UpdateJobMetadataDto,
} from '../dto/bullmq.dto';

@Controller('api/v1/bullmq')
export class BullMQProxyController {
  private readonly logger = new Logger(BullMQProxyController.name);

  constructor(private readonly serviceRegistry: ServiceRegistryService) {}

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async proxyRequest(method: string, endpoint: string, body?: any): Promise<any> {
    const bullmqService = this.serviceRegistry.getService('bullmq');

    if (!bullmqService) {
      throw new HttpException('BullMQ Service not available', HttpStatus.SERVICE_UNAVAILABLE);
    }

    if (bullmqService.status !== 'healthy') {
      const isHealthy = await this.serviceRegistry.checkServiceHealth('bullmq');
      if (!isHealthy) {
        throw new HttpException('BullMQ Service is unhealthy', HttpStatus.SERVICE_UNAVAILABLE);
      }
    }

    try {
      const url = `${bullmqService.url}${endpoint}`;
      this.logger.debug(`Proxying ${method} request to: ${url}`);

      const response = await axios({
        method: method.toLowerCase() as 'get' | 'post' | 'put' | 'delete',
        url,
        data: body,
        headers: {
          'Content-Type': 'application/json',
        },
      });

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to proxy request to BullMQ Service:`, error);

      if (error instanceof HttpException) {
        throw error;
      }

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;
        const status = axiosError.response?.status || HttpStatus.INTERNAL_SERVER_ERROR;
        const errorMessage = axiosError.response?.data || axiosError.message;
        this.logger.error(`BullMQ Service error: ${status} - ${errorMessage}`);
        throw new HttpException(`BullMQ Service error: ${status}`, status);
      }

      throw new HttpException('Internal server error', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // Health Check
  @Get('health')
  @ApiTags('BullMQ - Monitoring')
  async healthCheck() {
    return this.proxyRequest('GET', '/bullmq/health');
  }

  // Channel Management
  @Post('channels')
  @ApiTags('BullMQ - Queues')
  async createChannel(@Body() channelData: CreateChannelDto) {
    return this.proxyRequest('POST', '/bullmq/channels', channelData);
  }

  @Get('channels')
  @ApiTags('BullMQ - Queues')
  async getChannels(@Query() query: GetChannelsQueryDto) {
    const endpoint = query.partnerId
      ? `/bullmq/channels?partnerId=${query.partnerId}`
      : '/bullmq/channels';
    return this.proxyRequest('GET', endpoint);
  }

  @Get('channels/:id')
  @ApiTags('BullMQ - Queues')
  async getChannel(@Param('id') id: string) {
    return this.proxyRequest('GET', `/bullmq/channels/${id}`);
  }

  @Put('channels/:id')
  @ApiTags('BullMQ - Queues')
  async updateChannel(@Param('id') id: string, @Body() channelData: UpdateChannelDto) {
    return this.proxyRequest('PUT', `/bullmq/channels/${id}`, channelData);
  }

  @Delete('channels/:id')
  @ApiTags('BullMQ - Queues')
  async deleteChannel(@Param('id') id: string) {
    return this.proxyRequest('DELETE', `/bullmq/channels/${id}`);
  }

  // Recording Reservation Management
  @Post('reservations')
  @ApiTags('BullMQ - Scheduling')
  async createReservation(@Body() reservationData: CreateReservationDto) {
    return this.proxyRequest('POST', '/bullmq/reservations', reservationData);
  }

  @Get('reservations')
  @ApiTags('BullMQ - Scheduling')
  async getReservations(@Query() query: GetReservationsQueryDto) {
    let endpoint = '/bullmq/reservations';
    const params = new URLSearchParams();
    if (query.channelId) params.append('channelId', query.channelId);
    if (query.status) params.append('status', query.status);
    if (params.toString()) endpoint += `?${params.toString()}`;

    return this.proxyRequest('GET', endpoint);
  }

  @Get('reservations/:id')
  @ApiTags('BullMQ - Scheduling')
  async getReservation(@Param('id') id: string) {
    return this.proxyRequest('GET', `/bullmq/reservations/${id}`);
  }

  @Put('reservations/:id')
  @ApiTags('BullMQ - Scheduling')
  async updateReservation(@Param('id') id: string, @Body() reservationData: UpdateReservationDto) {
    return this.proxyRequest('PUT', `/bullmq/reservations/${id}`, reservationData);
  }

  @Delete('reservations/:id')
  @ApiTags('BullMQ - Scheduling')
  async deleteReservation(@Param('id') id: string) {
    return this.proxyRequest('DELETE', `/bullmq/reservations/${id}`);
  }

  // Queue Management
  @Get('queues')
  @ApiTags('BullMQ - Queues')
  async getQueues() {
    return this.proxyRequest('GET', '/bullmq/queues');
  }

  @Get('queues/:name/stats')
  @ApiTags('BullMQ - Monitoring')
  async getQueueStats(@Param('name') name: string) {
    return this.proxyRequest('GET', `/bullmq/queues/${name}/stats`);
  }

  @Post('queues/:name/jobs')
  @ApiTags('BullMQ - Jobs')
  async addJob(@Param('name') name: string, @Body() jobData: AddJobDto) {
    return this.proxyRequest('POST', `/bullmq/queues/${name}/jobs`, jobData);
  }

  @Get('queues/:name/jobs')
  @ApiTags('BullMQ - Jobs')
  async getJobs(@Param('name') name: string, @Query() query: GetJobsQueryDto) {
    const endpoint = query.status
      ? `/bullmq/queues/${name}/jobs?status=${query.status}`
      : `/bullmq/queues/${name}/jobs`;
    return this.proxyRequest('GET', endpoint);
  }

  @Delete('queues/:name/jobs/:jobId')
  @ApiTags('BullMQ - Jobs')
  async removeJob(@Param('name') name: string, @Param('jobId') jobId: string) {
    return this.proxyRequest('DELETE', `/bullmq/queues/${name}/jobs/${jobId}`);
  }

  // Queue Settings
  @Get('settings')
  @ApiTags('BullMQ - Monitoring')
  async getQueueSettings() {
    return this.proxyRequest('GET', '/bullmq/settings');
  }

  @Put('settings')
  @ApiTags('BullMQ - Monitoring')
  async updateQueueSettings(@Body() settings: UpdateQueueSettingsDto) {
    return this.proxyRequest('PUT', '/bullmq/settings', settings);
  }

  // Job Metadata
  @Get('jobs/:id/metadata')
  @ApiTags('BullMQ - Jobs')
  async getJobMetadata(@Param('id') id: string) {
    return this.proxyRequest('GET', `/bullmq/jobs/${id}/metadata`);
  }

  @Put('jobs/:id/metadata')
  @ApiTags('BullMQ - Jobs')
  async updateJobMetadata(@Param('id') id: string, @Body() metadata: UpdateJobMetadataDto) {
    return this.proxyRequest('PUT', `/bullmq/jobs/${id}/metadata`, metadata);
  }
}
