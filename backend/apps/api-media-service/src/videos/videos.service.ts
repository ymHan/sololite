import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Video } from '../entities';
import { VideoStatus } from '../enums/media.enum';

@Injectable()
export class VideosService {
  constructor(
    @InjectRepository(Video)
    private readonly videoRepository: Repository<Video>,
  ) {}

  async createVideo(createVideoDto: {
    partnerId: string;
    channelKey?: string;
    cameraId?: string;
    filePath: string;
    fileName?: string;
    format?: string;
    durationSeconds?: number;
    resolution?: string;
    createdBy?: string;
  }): Promise<Video> {
    const video = this.videoRepository.create({
      ...createVideoDto,
      status: VideoStatus.INGEST,
    });

    return this.videoRepository.save(video);
  }

  async findAllVideos(
    page: number = 1,
    limit: number = 10,
    status?: VideoStatus,
    partnerId?: string,
    channelKey?: string,
    cameraId?: string,
  ): Promise<{ videos: Video[]; total: number }> {
    const queryBuilder = this.videoRepository
      .createQueryBuilder('video')
      .where('video.deletedAt IS NULL');

    if (status) {
      queryBuilder.andWhere('video.status = :status', { status });
    }

    if (partnerId) {
      queryBuilder.andWhere('video.partnerId = :partnerId', { partnerId });
    }

    if (channelKey) {
      queryBuilder.andWhere('video.channelKey = :channelKey', { channelKey });
    }

    if (cameraId) {
      queryBuilder.andWhere('video.cameraId = :cameraId', { cameraId });
    }

    const total = await queryBuilder.getCount();
    const videos = await queryBuilder
      .orderBy('video.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { videos, total };
  }

  async findVideoById(id: string): Promise<Video> {
    const video = await this.videoRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!video) {
      throw new NotFoundException(`Video with ID ${id} not found`);
    }

    return video;
  }

  async updateVideoStatus(
    id: string,
    status: VideoStatus,
    updatedBy?: string,
  ): Promise<Video> {
    const video = await this.findVideoById(id);
    
    video.status = status;
    if (updatedBy) video.updatedBy = updatedBy;

    return this.videoRepository.save(video);
  }

  async updateVideo(
    id: string,
    updateVideoDto: {
      fileName?: string;
      format?: string;
      durationSeconds?: number;
      resolution?: string;
      updatedBy?: string;
    },
  ): Promise<Video> {
    const video = await this.findVideoById(id);
    
    Object.assign(video, updateVideoDto);

    return this.videoRepository.save(video);
  }

  async deleteVideo(id: string, deletedBy?: string): Promise<void> {
    const video = await this.findVideoById(id);
    video.deletedAt = new Date();
    if (deletedBy) video.updatedBy = deletedBy;
    await this.videoRepository.save(video);
  }

  async getVideosByStatus(status: VideoStatus): Promise<Video[]> {
    return this.videoRepository.find({
      where: { status, deletedAt: null },
      order: { createdAt: 'DESC' },
    });
  }

  async getVideosByPartner(partnerId: string): Promise<Video[]> {
    return this.videoRepository.find({
      where: { partnerId, deletedAt: null },
      order: { createdAt: 'DESC' },
    });
  }

  async getVideosByChannel(channelKey: string): Promise<Video[]> {
    return this.videoRepository.find({
      where: { channelKey, deletedAt: null },
      order: { createdAt: 'DESC' },
    });
  }

  async getVideosByCamera(cameraId: string): Promise<Video[]> {
    return this.videoRepository.find({
      where: { cameraId, deletedAt: null },
      order: { createdAt: 'DESC' },
    });
  }
}
