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
import { ServiceRegistryService } from '../services/service-registry.service';

@Controller('api/v1/bullmq')
export class BullMQProxyController {
  private readonly logger = new Logger(BullMQProxyController.name);

  constructor(private readonly serviceRegistry: ServiceRegistryService) {}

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

      const requestInit: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
      };

      if (body) {
        requestInit.body = JSON.stringify(body);
      }

      const response = await fetch(url, requestInit);

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`BullMQ Service error: ${response.status} - ${errorText}`);
        throw new HttpException(
          `BullMQ Service error: ${response.status}`,
          response.status as HttpStatus,
        );
      }

      const data = await response.json();
      return data;
    } catch (error) {
      this.logger.error(`Failed to proxy request to BullMQ Service:`, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException('Internal server error', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // Health Check
  @Get('health')
  async healthCheck() {
    return this.proxyRequest('GET', '/bullmq/health');
  }

  // Channel Management
  @Post('channels')
  async createChannel(@Body() channelData: any) {
    return this.proxyRequest('POST', '/bullmq/channels', channelData);
  }

  @Get('channels')
  async getChannels(@Query('partnerId') partnerId?: string) {
    const endpoint = partnerId ? `/bullmq/channels?partnerId=${partnerId}` : '/bullmq/channels';
    return this.proxyRequest('GET', endpoint);
  }

  @Get('channels/:id')
  async getChannel(@Param('id') id: string) {
    return this.proxyRequest('GET', `/bullmq/channels/${id}`);
  }

  @Put('channels/:id')
  async updateChannel(@Param('id') id: string, @Body() channelData: any) {
    return this.proxyRequest('PUT', `/bullmq/channels/${id}`, channelData);
  }

  @Delete('channels/:id')
  async deleteChannel(@Param('id') id: string) {
    return this.proxyRequest('DELETE', `/bullmq/channels/${id}`);
  }

  // Recording Reservation Management
  @Post('reservations')
  async createReservation(@Body() reservationData: any) {
    return this.proxyRequest('POST', '/bullmq/reservations', reservationData);
  }

  @Get('reservations')
  async getReservations(@Query('channelId') channelId?: string, @Query('status') status?: string) {
    let endpoint = '/bullmq/reservations';
    const params = new URLSearchParams();
    if (channelId) params.append('channelId', channelId);
    if (status) params.append('status', status);
    if (params.toString()) endpoint += `?${params.toString()}`;

    return this.proxyRequest('GET', endpoint);
  }

  @Get('reservations/:id')
  async getReservation(@Param('id') id: string) {
    return this.proxyRequest('GET', `/bullmq/reservations/${id}`);
  }

  @Put('reservations/:id')
  async updateReservation(@Param('id') id: string, @Body() reservationData: any) {
    return this.proxyRequest('PUT', `/bullmq/reservations/${id}`, reservationData);
  }

  @Delete('reservations/:id')
  async deleteReservation(@Param('id') id: string) {
    return this.proxyRequest('DELETE', `/bullmq/reservations/${id}`);
  }

  // Queue Management
  @Get('queues')
  async getQueues() {
    return this.proxyRequest('GET', '/bullmq/queues');
  }

  @Get('queues/:name/stats')
  async getQueueStats(@Param('name') name: string) {
    return this.proxyRequest('GET', `/bullmq/queues/${name}/stats`);
  }

  @Post('queues/:name/jobs')
  async addJob(@Param('name') name: string, @Body() jobData: any) {
    return this.proxyRequest('POST', `/bullmq/queues/${name}/jobs`, jobData);
  }

  @Get('queues/:name/jobs')
  async getJobs(@Param('name') name: string, @Query('status') status?: string) {
    const endpoint = status
      ? `/bullmq/queues/${name}/jobs?status=${status}`
      : `/bullmq/queues/${name}/jobs`;
    return this.proxyRequest('GET', endpoint);
  }

  @Delete('queues/:name/jobs/:jobId')
  async removeJob(@Param('name') name: string, @Param('jobId') jobId: string) {
    return this.proxyRequest('DELETE', `/bullmq/queues/${name}/jobs/${jobId}`);
  }

  // Queue Settings
  @Get('settings')
  async getQueueSettings() {
    return this.proxyRequest('GET', '/bullmq/settings');
  }

  @Put('settings')
  async updateQueueSettings(@Body() settings: any) {
    return this.proxyRequest('PUT', '/bullmq/settings', settings);
  }

  // Job Metadata
  @Get('jobs/:id/metadata')
  async getJobMetadata(@Param('id') id: string) {
    return this.proxyRequest('GET', `/bullmq/jobs/${id}/metadata`);
  }

  @Put('jobs/:id/metadata')
  async updateJobMetadata(@Param('id') id: string, @Body() metadata: any) {
    return this.proxyRequest('PUT', `/bullmq/jobs/${id}/metadata`, metadata);
  }
}
