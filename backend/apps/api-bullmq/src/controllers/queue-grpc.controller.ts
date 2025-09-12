import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { ReservationService } from '../services/reservation.service';
import { ChannelService } from '../services/channel.service';
import { CreateReservationDto, UpdateReservationDto, CreateChannelDto } from '../dto/create-reservation.dto';

// gRPC 인터페이스 정의 (실제 proto 파일과 일치해야 함)
interface CreateReservationRequest {
  partnerId: string;
  channelKey: string;
  startTime: string;
  endTime: string;
  overlayRequired?: boolean;
  createdBy?: string;
  createdByType?: string;
}

interface UpdateReservationRequest {
  id: string;
  status?: string;
  cancelReason?: string;
  updatedBy?: string;
}

interface CreateChannelRequest {
  partnerId: string;
  channelKey: string;
  name: string;
  isActive?: boolean;
}

interface GetReservationRequest {
  id: string;
}

interface GetReservationsRequest {
  partnerId?: string;
  status?: string;
  channelKey?: string;
}

interface GetChannelRequest {
  channelKey: string;
}

interface GetChannelsRequest {
  partnerId?: string;
}

@Controller()
export class QueueGrpcController {
  constructor(
    private readonly reservationService: ReservationService,
    private readonly channelService: ChannelService,
  ) {}

  // =====================================================================
  // Channel gRPC Methods
  // =====================================================================

  @GrpcMethod('BullMQService', 'CreateChannel')
  async createChannel(data: CreateChannelRequest) {
    try {
      const channel = await this.channelService.create(data);
      return {
        success: true,
        data: channel,
        message: 'Channel created successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to create channel',
      };
    }
  }

  @GrpcMethod('BullMQService', 'GetChannel')
  async getChannel(data: GetChannelRequest) {
    try {
      const channel = await this.channelService.findByKey(data.channelKey);
      return {
        success: true,
        data: channel,
        message: 'Channel retrieved successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to get channel',
      };
    }
  }

  @GrpcMethod('BullMQService', 'GetChannels')
  async getChannels(data: GetChannelsRequest) {
    try {
      const channels = await this.channelService.findAll(data.partnerId);
      return {
        success: true,
        data: channels,
        message: 'Channels retrieved successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to get channels',
      };
    }
  }

  // =====================================================================
  // Reservation gRPC Methods
  // =====================================================================

  @GrpcMethod('BullMQService', 'CreateReservation')
  async createReservation(data: CreateReservationRequest) {
    try {
      const reservation = await this.reservationService.create(data);
      return {
        success: true,
        data: reservation,
        message: 'Reservation created successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to create reservation',
      };
    }
  }

  @GrpcMethod('BullMQService', 'GetReservation')
  async getReservation(data: GetReservationRequest) {
    try {
      const reservation = await this.reservationService.findById(data.id);
      return {
        success: true,
        data: reservation,
        message: 'Reservation retrieved successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to get reservation',
      };
    }
  }

  @GrpcMethod('BullMQService', 'GetReservations')
  async getReservations(data: GetReservationsRequest) {
    try {
      const reservations = await this.reservationService.findAll({
        partnerId: data.partnerId,
        status: data.status as any,
        channelKey: data.channelKey,
      });
      return {
        success: true,
        data: reservations,
        message: 'Reservations retrieved successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to get reservations',
      };
    }
  }

  @GrpcMethod('BullMQService', 'UpdateReservation')
  async updateReservation(data: UpdateReservationRequest) {
    try {
      const reservation = await this.reservationService.update(data.id, {
        status: data.status as any,
        cancelReason: data.cancelReason,
        updatedBy: data.updatedBy,
      });
      return {
        success: true,
        data: reservation,
        message: 'Reservation updated successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to update reservation',
      };
    }
  }

  @GrpcMethod('BullMQService', 'CancelReservation')
  async cancelReservation(data: { id: string; reason?: string; updatedBy?: string }) {
    try {
      const reservation = await this.reservationService.cancel(data.id, data.reason, data.updatedBy);
      return {
        success: true,
        data: reservation,
        message: 'Reservation cancelled successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to cancel reservation',
      };
    }
  }

  @GrpcMethod('BullMQService', 'GetQueueStatus')
  async getQueueStatus() {
    try {
      const status = await this.reservationService.getQueueStatus();
      return {
        success: true,
        data: status,
        message: 'Queue status retrieved successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to get queue status',
      };
    }
  }

  @GrpcMethod('BullMQService', 'GetReservationLogs')
  async getReservationLogs(data: { id: string }) {
    try {
      const logs = await this.reservationService.getLogs(data.id);
      return {
        success: true,
        data: logs,
        message: 'Reservation logs retrieved successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to get reservation logs',
      };
    }
  }
}
