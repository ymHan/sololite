import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { PublishTarget } from '@libs/entities/camera-service';
import {
  CreatePublishTargetDto,
  UpdatePublishTargetDto,
  ListPublishTargetsDto,
} from '../dto/publish-target.dto';

@Injectable()
export class PublishTargetService {
  private readonly logger = new Logger(PublishTargetService.name);

  constructor(
    @InjectRepository(PublishTarget)
    private readonly publishTargetRepository: Repository<PublishTarget>,
  ) {}

  async create(createPublishTargetDto: CreatePublishTargetDto): Promise<PublishTarget> {
    this.logger.debug(`Creating publish target for device: ${createPublishTargetDto.device_id}`);

    const publishTarget = this.publishTargetRepository.create(createPublishTargetDto);
    const savedPublishTarget = await this.publishTargetRepository.save(publishTarget);

    this.logger.log(`Created publish target: ${savedPublishTarget.id}`);
    return savedPublishTarget;
  }

  async findOne(id: string): Promise<PublishTarget> {
    this.logger.debug(`Finding publish target: ${id}`);

    const publishTarget = await this.publishTargetRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['device'],
    });

    if (!publishTarget) {
      throw new NotFoundException(`Publish target with ID ${id} not found`);
    }

    return publishTarget;
  }

  async findAll(listPublishTargetsDto: ListPublishTargetsDto): Promise<PublishTarget[]> {
    this.logger.debug(`Finding publish targets for device: ${listPublishTargetsDto.device_id}`);

    const options: FindManyOptions<PublishTarget> = {
      where: {
        deviceId: listPublishTargetsDto.device_id,
        deletedAt: null,
      },
      relations: ['device'],
      skip: (listPublishTargetsDto.page - 1) * listPublishTargetsDto.pageSize,
      take: listPublishTargetsDto.pageSize,
      order: { priority: 'ASC', createdAt: 'DESC' },
    };

    // 활성화 필터 추가
    if (listPublishTargetsDto.enabled !== undefined) {
      options.where = { ...options.where, enabled: listPublishTargetsDto.enabled };
    }

    return this.publishTargetRepository.find(options);
  }

  async findByDevice(deviceId: string): Promise<PublishTarget[]> {
    this.logger.debug(`Finding publish targets for device: ${deviceId}`);

    return this.publishTargetRepository.find({
      where: { deviceId: deviceId, deletedAt: null },
      relations: ['device'],
      order: { priority: 'ASC', createdAt: 'DESC' },
    });
  }

  async findActiveByDevice(deviceId: string): Promise<PublishTarget[]> {
    this.logger.debug(`Finding active publish targets for device: ${deviceId}`);

    return this.publishTargetRepository.find({
      where: {
        deviceId: deviceId,
        enabled: true,
        deletedAt: null,
      },
      relations: ['device'],
      order: { priority: 'ASC' },
    });
  }

  async findPrimaryByDevice(deviceId: string): Promise<PublishTarget | null> {
    this.logger.debug(`Finding primary publish target for device: ${deviceId}`);

    return this.publishTargetRepository.findOne({
      where: {
        deviceId: deviceId,
        isPrimary: true,
        enabled: true,
        deletedAt: null,
      },
      relations: ['device'],
    });
  }

  async update(
    id: string,
    updatePublishTargetDto: UpdatePublishTargetDto,
  ): Promise<PublishTarget> {
    this.logger.debug(`Updating publish target: ${id}`);

    const publishTarget = await this.findOne(id);

    Object.assign(publishTarget, updatePublishTargetDto);
    const updatedPublishTarget = await this.publishTargetRepository.save(publishTarget);

    this.logger.log(`Updated publish target: ${id}`);
    return updatedPublishTarget;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting publish target: ${id}`);

    const publishTarget = await this.findOne(id);
    publishTarget.deletedAt = new Date();
    await this.publishTargetRepository.save(publishTarget);

    this.logger.log(`Soft deleted publish target: ${id}`);
  }

  async setPrimary(id: string): Promise<PublishTarget> {
    this.logger.debug(`Setting primary publish target: ${id}`);

    const publishTarget = await this.findOne(id);

    // 같은 장치의 다른 타깃들을 기본에서 해제
    await this.publishTargetRepository.update(
      { deviceId: publishTarget.deviceId, isPrimary: true },
      { isPrimary: false },
    );

    // 선택된 타깃을 기본으로 설정
    publishTarget.isPrimary = true;
    const updatedPublishTarget = await this.publishTargetRepository.save(publishTarget);

    this.logger.log(`Set primary publish target: ${id}`);
    return updatedPublishTarget;
  }

  async toggleEnabled(id: string): Promise<PublishTarget> {
    this.logger.debug(`Toggling publish target enabled status: ${id}`);

    const publishTarget = await this.findOne(id);
    publishTarget.enabled = !publishTarget.enabled;
    const updatedPublishTarget = await this.publishTargetRepository.save(publishTarget);

    this.logger.log(
      `Toggled publish target enabled status: ${id} -> ${updatedPublishTarget.enabled}`,
    );
    return updatedPublishTarget;
  }
}
