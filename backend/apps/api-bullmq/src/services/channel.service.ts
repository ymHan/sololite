import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Channel } from '@libs/entities/bullmq-service';

@Injectable()
export class ChannelService {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepository: Repository<Channel>,
  ) {}

  async create(createChannelDto: any): Promise<Channel> {
    // 채널 키 중복 확인
    const existingChannel = await this.channelRepository.findOne({
      where: { channelKey: createChannelDto.channelKey, deletedAt: null },
    });

    if (existingChannel) {
      throw new ConflictException('이미 존재하는 채널 키입니다.');
    }

    const channel = this.channelRepository.create(createChannelDto);
    const savedChannel = await this.channelRepository.save(channel);
    return Array.isArray(savedChannel) ? savedChannel[0] : savedChannel;
  }

  async findAll(partnerId?: string) {
    const query = this.channelRepository
      .createQueryBuilder('channel')
      .leftJoinAndSelect('channel.reservations', 'reservations')
      .where('channel.deletedAt IS NULL');

    if (partnerId) {
      query.andWhere('channel.partnerId = :partnerId', { partnerId });
    }

    return query.orderBy('channel.name', 'ASC').getMany();
  }

  async findByKey(channelKey: string) {
    const channel = await this.channelRepository.findOne({
      where: { channelKey, deletedAt: null },
      relations: ['reservations'],
    });

    if (!channel) {
      throw new NotFoundException('채널을 찾을 수 없습니다.');
    }

    return channel;
  }

  async update(channelKey: string, updateData: any) {
    const channel = await this.findByKey(channelKey);
    Object.assign(channel, updateData);
    return this.channelRepository.save(channel);
  }

  async delete(channelKey: string) {
    const channel = await this.findByKey(channelKey);

    // 활성 예약이 있는지 확인
    const activeReservations = await this.channelRepository
      .createQueryBuilder('channel')
      .leftJoin('channel.reservations', 'reservation')
      .where('channel.channelKey = :channelKey', { channelKey })
      .andWhere('reservation.deletedAt IS NULL')
      .andWhere('reservation.status IN (:...statuses)', {
        statuses: ['waiting', 'queued', 'processing'],
      })
      .getCount();

    if (activeReservations > 0) {
      throw new ConflictException('활성 예약이 있는 채널은 삭제할 수 없습니다.');
    }

    // Soft delete
    channel.deletedAt = new Date();
    return this.channelRepository.save(channel);
  }

  async getChannelStats(channelKey: string) {
    const channel = await this.findByKey(channelKey);

    const stats = await this.channelRepository
      .createQueryBuilder('channel')
      .leftJoin('channel.reservations', 'reservation')
      .select('COUNT(reservation.id)', 'totalReservations')
      .addSelect(
        "COUNT(CASE WHEN reservation.status = 'completed' THEN 1 END)",
        'completedReservations',
      )
      .addSelect("COUNT(CASE WHEN reservation.status = 'failed' THEN 1 END)", 'failedReservations')
      .addSelect(
        "COUNT(CASE WHEN reservation.status = 'processing' THEN 1 END)",
        'activeReservations',
      )
      .where('channel.channelKey = :channelKey', { channelKey })
      .andWhere('reservation.deletedAt IS NULL')
      .getRawOne();

    return {
      channel,
      stats: {
        total: parseInt(stats.totalReservations) || 0,
        completed: parseInt(stats.completedReservations) || 0,
        failed: parseInt(stats.failedReservations) || 0,
        active: parseInt(stats.activeReservations) || 0,
      },
    };
  }
}
