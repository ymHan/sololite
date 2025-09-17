import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { StreamProfile } from '@libs/entities/camera-service';
import {
  CreateStreamProfileDto,
  UpdateStreamProfileDto,
  ListStreamProfilesDto,
} from '../dto/stream-profile.dto';

@Injectable()
export class StreamProfileService {
  private readonly logger = new Logger(StreamProfileService.name);

  constructor(
    @InjectRepository(StreamProfile)
    private readonly streamProfileRepository: Repository<StreamProfile>,
  ) {}

  async create(createStreamProfileDto: CreateStreamProfileDto): Promise<StreamProfile> {
    this.logger.debug(`Creating stream profile for device: ${createStreamProfileDto.device_id}`);

    // 장치당 역할별로 하나씩만 허용하는지 확인
    const existingProfile = await this.streamProfileRepository.findOne({
      where: {
        deviceId: createStreamProfileDto.device_id,
        role: createStreamProfileDto.role,
        deletedAt: null,
      },
    });

    if (existingProfile) {
      throw new Error(
        `Stream profile with role ${createStreamProfileDto.role} already exists for device ${createStreamProfileDto.device_id}`,
      );
    }

    const streamProfile = this.streamProfileRepository.create(createStreamProfileDto);
    const savedStreamProfile = await this.streamProfileRepository.save(streamProfile);

    this.logger.log(`Created stream profile: ${savedStreamProfile.id}`);
    return savedStreamProfile;
  }

  async findOne(id: string): Promise<StreamProfile> {
    this.logger.debug(`Finding stream profile: ${id}`);

    const streamProfile = await this.streamProfileRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['device'],
    });

    if (!streamProfile) {
      throw new NotFoundException(`Stream profile with ID ${id} not found`);
    }

    return streamProfile;
  }

  async findAll(listStreamProfilesDto: ListStreamProfilesDto): Promise<StreamProfile[]> {
    this.logger.debug(`Finding stream profiles for device: ${listStreamProfilesDto.device_id}`);

    const options: FindManyOptions<StreamProfile> = {
      where: {
        deviceId: listStreamProfilesDto.device_id,
        deletedAt: null,
      },
      relations: ['device'],
      skip: (listStreamProfilesDto.page - 1) * listStreamProfilesDto.pageSize,
      take: listStreamProfilesDto.pageSize,
      order: { role: 'ASC' },
    };

    return this.streamProfileRepository.find(options);
  }

  async findByDevice(deviceId: string): Promise<StreamProfile[]> {
    this.logger.debug(`Finding stream profiles for device: ${deviceId}`);

    return this.streamProfileRepository.find({
      where: { deviceId: deviceId, deletedAt: null },
      relations: ['device'],
      order: { role: 'ASC' },
    });
  }

  async findByDeviceAndRole(deviceId: string, role: string): Promise<StreamProfile | null> {
    this.logger.debug(`Finding stream profile for device: ${deviceId}, role: ${role}`);

    return this.streamProfileRepository.findOne({
      where: {
        deviceId: deviceId,
        role: role as any,
        deletedAt: null,
      },
      relations: ['device'],
    });
  }

  async update(
    id: string,
    updateStreamProfileDto: UpdateStreamProfileDto,
  ): Promise<StreamProfile> {
    this.logger.debug(`Updating stream profile: ${id}`);

    const streamProfile = await this.findOne(id);

    Object.assign(streamProfile, updateStreamProfileDto);
    const updatedStreamProfile = await this.streamProfileRepository.save(streamProfile);

    this.logger.log(`Updated stream profile: ${id}`);
    return updatedStreamProfile;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting stream profile: ${id}`);

    const streamProfile = await this.findOne(id);
    streamProfile.deletedAt = new Date();
    await this.streamProfileRepository.save(streamProfile);

    this.logger.log(`Soft deleted stream profile: ${id}`);
  }

  async getMainProfile(deviceId: string): Promise<StreamProfile | null> {
    this.logger.debug(`Finding main stream profile for device: ${deviceId}`);

    return this.findByDeviceAndRole(deviceId, 'main');
  }

  async getSubProfiles(deviceId: string): Promise<StreamProfile[]> {
    this.logger.debug(`Finding sub stream profiles for device: ${deviceId}`);

    return this.streamProfileRepository.find({
      where: {
        deviceId: deviceId,
        role: 'sub1' as any, // 또는 IN 조건으로 sub1, sub2, sub3 모두 조회
        deletedAt: null,
      },
      relations: ['device'],
      order: { role: 'ASC' },
    });
  }
}
