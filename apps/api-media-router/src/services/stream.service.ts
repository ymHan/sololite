import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateStreamDto, UpdateStreamDto, StreamQueryDto, StreamStatus } from '../dto/stream.dto';

export interface Stream {
  id: string;
  name: string;
  description?: string;
  cameraId: string;
  routeId?: string;
  type: string;
  streamUrl: string;
  streamKey: string;
  bitrate: number;
  resolution: string;
  framerate: number;
  codec: string;
  quality: string;
  status: StreamStatus;
  autoStart: boolean;
  recording: boolean;
  settings?: Record<string, unknown>;
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface StreamMetrics {
  id: string;
  bitrate: number;
  framerate: number;
  resolution: string;
  quality: string;
  viewers: number;
  uptime: number;
  lastActivity: Date;
}

@Injectable()
export class StreamService {
  private readonly logger = new Logger(StreamService.name);
  private streams: Map<string, Stream> = new Map();

  constructor() {
    this.initializeDefaultStreams();
  }

  private initializeDefaultStreams() {
    // 기본 스트림들 초기화
    const defaultStreams: Omit<Stream, 'id' | 'createdAt' | 'updatedAt'>[] = [
      {
        name: 'Default Live Stream',
        description: '기본 라이브 스트림',
        cameraId: 'default-camera',
        type: 'live',
        streamUrl: 'rtsp://192.168.1.100:554/stream',
        streamKey: 'default-live-stream',
        bitrate: 2000,
        resolution: '1920x1080',
        framerate: 30,
        codec: 'H.264',
        quality: 'high',
        status: StreamStatus.CREATED,
        autoStart: false,
        recording: false,
        settings: {},
        tags: ['default', 'live'],
      },
    ];

    defaultStreams.forEach((stream, index) => {
      const id = `stream-${index + 1}`;
      const now = new Date();
      this.streams.set(id, {
        ...stream,
        id,
        createdAt: now,
        updatedAt: now,
      });
    });

    this.logger.log(`Initialized ${defaultStreams.length} default streams`);
  }

  async createStream(createStreamDto: CreateStreamDto): Promise<Stream> {
    try {
      const id = `stream-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();

      const stream: Stream = {
        id,
        ...createStreamDto,
        status: StreamStatus.CREATED,
        autoStart: createStreamDto.autoStart ?? false,
        recording: createStreamDto.recording ?? false,
        createdAt: now,
        updatedAt: now,
      };

      this.streams.set(id, stream);
      this.logger.log(`Created stream: ${id}`);

      return stream;
    } catch (error) {
      this.logger.error('Failed to create stream:', error);
      throw error;
    }
  }

  async listStreams(query: StreamQueryDto): Promise<{ streams: Stream[]; pagination: Record<string, unknown> }> {
    try {
      const {
        page = 1,
        limit = 10,
        status,
        type,
        cameraId,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = query;

      let filteredStreams = Array.from(this.streams.values());

      // 필터링
      if (status) {
        filteredStreams = filteredStreams.filter((stream) => stream.status === status);
      }
      if (type) {
        filteredStreams = filteredStreams.filter((stream) => stream.type === type);
      }
      if (cameraId) {
        filteredStreams = filteredStreams.filter((stream) => stream.cameraId === cameraId);
      }
      if (search) {
        const searchLower = search.toLowerCase();
        filteredStreams = filteredStreams.filter(
          (stream) =>
            stream.name.toLowerCase().includes(searchLower) ||
            stream.description?.toLowerCase().includes(searchLower),
        );
      }

      // 정렬
      filteredStreams.sort((a, b) => {
        const aValue = a[sortBy as keyof Stream];
        const bValue = b[sortBy as keyof Stream];

        // undefined 체크
        if (aValue === undefined || bValue === undefined) {
          return 0;
        }

        if (sortOrder === 'asc') {
          return aValue > bValue ? 1 : -1;
        } else {
          return aValue < bValue ? 1 : -1;
        }
      });

      // 페이지네이션
      const total = filteredStreams.length;
      const totalPages = Math.ceil(total / limit);
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const streams = filteredStreams.slice(startIndex, endIndex);

      return {
        streams,
        pagination: {
          total,
          page,
          limit,
          totalPages,
        },
      };
    } catch (error) {
      this.logger.error('Failed to list streams:', error);
      throw error;
    }
  }

  async getStream(id: string): Promise<Stream> {
    try {
      const stream = this.streams.get(id);
      if (!stream) {
        throw new NotFoundException(`Stream with ID ${id} not found`);
      }
      return stream;
    } catch (error) {
      this.logger.error(`Failed to get stream ${id}:`, error);
      throw error;
    }
  }

  async updateStream(id: string, updateStreamDto: UpdateStreamDto): Promise<Stream> {
    try {
      const existingStream = this.streams.get(id);
      if (!existingStream) {
        throw new NotFoundException(`Stream with ID ${id} not found`);
      }

      const updatedStream: Stream = {
        ...existingStream,
        ...updateStreamDto,
        updatedAt: new Date(),
      };

      this.streams.set(id, updatedStream);
      this.logger.log(`Updated stream: ${id}`);

      return updatedStream;
    } catch (error) {
      this.logger.error(`Failed to update stream ${id}:`, error);
      throw error;
    }
  }

  async deleteStream(id: string): Promise<void> {
    try {
      const stream = this.streams.get(id);
      if (!stream) {
        throw new NotFoundException(`Stream with ID ${id} not found`);
      }

      this.streams.delete(id);
      this.logger.log(`Deleted stream: ${id}`);
    } catch (error) {
      this.logger.error(`Failed to delete stream ${id}:`, error);
      throw error;
    }
  }

  async startStream(id: string): Promise<Stream> {
    try {
      const updatedStream = await this.updateStream(id, { status: StreamStatus.ACTIVE });
      this.logger.log(`Started stream: ${id}`);
      return updatedStream;
    } catch (error) {
      this.logger.error(`Failed to start stream ${id}:`, error);
      throw error;
    }
  }

  async stopStream(id: string): Promise<Stream> {
    try {
      const updatedStream = await this.updateStream(id, { status: StreamStatus.STOPPED });
      this.logger.log(`Stopped stream: ${id}`);
      return updatedStream;
    } catch (error) {
      this.logger.error(`Failed to stop stream ${id}:`, error);
      throw error;
    }
  }

  async getStreamStatus(
    id: string,
  ): Promise<{ id: string; status: StreamStatus; lastChecked: Date; metrics?: Record<string, unknown> }> {
    try {
      const stream = await this.getStream(id);

      // 실제 스트림 상태 확인 로직 구현
      const status = await this.checkStreamHealth(stream);

      return {
        id: stream.id,
        status: status.status,
        lastChecked: new Date(),
        metrics: {
          bitrate: status.bitrate,
          resolution: status.resolution,
          framerate: status.framerate,
          quality: status.quality,
          connections: status.connections,
          bandwidth: status.bandwidth,
          uptime: status.uptime,
          lastActivity: status.lastActivity,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to get stream status ${id}:`, error);
      throw error;
    }
  }

  async getStreamMetrics(id: string, period?: string): Promise<StreamMetrics> {
    try {
      const stream = await this.getStream(id);

      // 실제 메트릭 데이터 조회 로직 구현
      const metrics = await this.collectStreamMetrics(stream, period);

      return {
        id: stream.id,
        bitrate: metrics.bitrate,
        framerate: metrics.framerate,
        resolution: metrics.resolution,
        quality: metrics.quality,
        viewers: metrics.viewers,
        uptime: metrics.uptime,
        lastActivity: metrics.lastActivity,
      };
    } catch (error) {
      this.logger.error(`Failed to get stream metrics ${id}:`, error);
      throw error;
    }
  }

  /**
   * 스트림 상태 확인 헬퍼 메서드
   */
  private async checkStreamHealth(stream: Stream): Promise<{
    status: StreamStatus;
    bitrate: number;
    resolution: string;
    framerate: number;
    quality: string;
    connections: number;
    bandwidth: number;
    uptime: number;
    lastActivity: Date;
  }> {
    try {
      // 실제 스트림 상태 확인 로직
      // 여기서는 임시 구현으로 스트림의 기본 상태를 반환
      const now = new Date();
      const uptime = now.getTime() - stream.createdAt.getTime();

      return {
        status: stream.status,
        bitrate: stream.bitrate,
        resolution: stream.resolution,
        framerate: stream.framerate,
        quality: stream.quality,
        connections: Math.floor(Math.random() * 50), // 임시 데이터
        bandwidth: stream.bitrate * Math.floor(Math.random() * 10), // 임시 데이터
        uptime,
        lastActivity: now,
      };
    } catch (error) {
      this.logger.error(`Failed to check stream health: ${error.message}`);
      throw error;
    }
  }

  /**
   * 스트림 메트릭 수집 헬퍼 메서드
   */
  private async collectStreamMetrics(
    stream: Stream,
    _period?: string,
  ): Promise<{
    bitrate: number;
    framerate: number;
    resolution: string;
    quality: string;
    viewers: number;
    uptime: number;
    lastActivity: Date;
  }> {
    try {
      // 실제 메트릭 수집 로직
      // 여기서는 임시 구현으로 기본 메트릭을 반환
      const now = new Date();
      const uptime = now.getTime() - stream.createdAt.getTime();

      return {
        bitrate: stream.bitrate,
        framerate: stream.framerate,
        resolution: stream.resolution,
        quality: stream.quality,
        viewers: Math.floor(Math.random() * 100), // 임시 데이터
        uptime,
        lastActivity: now,
      };
    } catch (error) {
      this.logger.error(`Failed to collect stream metrics: ${error.message}`);
      throw error;
    }
  }
}
