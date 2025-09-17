import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { FirmwareEntity } from '@libs/entities/camera-service';
import { CreateFirmwareDto, UpdateFirmwareDto, ListFirmwaresDto } from '../dto/firmware.dto';

@Injectable()
export class FirmwareService {
  private readonly logger = new Logger(FirmwareService.name);

  constructor(
    @InjectRepository(FirmwareEntity)
    private readonly firmwareRepository: Repository<FirmwareEntity>,
  ) {}

  async create(createFirmwareDto: CreateFirmwareDto): Promise<FirmwareEntity> {
    this.logger.debug(`Creating firmware record for device: ${createFirmwareDto.device_id}`);

    const firmware = this.firmwareRepository.create(createFirmwareDto);
    const savedFirmware = await this.firmwareRepository.save(firmware);

    this.logger.log(`Created firmware record: ${savedFirmware.id}`);
    return savedFirmware;
  }

  async findOne(id: string): Promise<FirmwareEntity> {
    this.logger.debug(`Finding firmware record: ${id}`);

    const firmware = await this.firmwareRepository.findOne({
      where: { id, deleted_at: null },
      relations: ['device'],
    });

    if (!firmware) {
      throw new NotFoundException(`Firmware record with ID ${id} not found`);
    }

    return firmware;
  }

  async findAll(listFirmwaresDto: ListFirmwaresDto): Promise<FirmwareEntity[]> {
    this.logger.debug(`Finding firmware records for device: ${listFirmwaresDto.device_id}`);

    const options: FindManyOptions<FirmwareEntity> = {
      where: {
        device_id: listFirmwaresDto.device_id,
        deleted_at: null,
      },
      relations: ['device'],
      skip: (listFirmwaresDto.page - 1) * listFirmwaresDto.pageSize,
      take: listFirmwaresDto.pageSize,
      order: { installed_at: 'DESC' },
    };

    return this.firmwareRepository.find(options);
  }

  async findByDevice(deviceId: string): Promise<FirmwareEntity[]> {
    this.logger.debug(`Finding firmware records for device: ${deviceId}`);

    return this.firmwareRepository.find({
      where: { device_id: deviceId, deleted_at: null },
      relations: ['device'],
      order: { installed_at: 'DESC' },
    });
  }

  async getCurrentFirmware(deviceId: string): Promise<FirmwareEntity | null> {
    this.logger.debug(`Finding current firmware for device: ${deviceId}`);

    return this.firmwareRepository.findOne({
      where: {
        device_id: deviceId,
        deleted_at: null,
      },
      relations: ['device'],
      order: { installed_at: 'DESC' },
    });
  }

  async update(id: string, updateFirmwareDto: UpdateFirmwareDto): Promise<FirmwareEntity> {
    this.logger.debug(`Updating firmware record: ${id}`);

    const firmware = await this.findOne(id);

    Object.assign(firmware, updateFirmwareDto);
    const updatedFirmware = await this.firmwareRepository.save(firmware);

    this.logger.log(`Updated firmware record: ${id}`);
    return updatedFirmware;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting firmware record: ${id}`);

    const firmware = await this.findOne(id);
    firmware.deleted_at = new Date();
    await this.firmwareRepository.save(firmware);

    this.logger.log(`Soft deleted firmware record: ${id}`);
  }

  async installFirmware(
    deviceId: string,
    version: string,
    notes?: string,
  ): Promise<FirmwareEntity> {
    this.logger.debug(`Installing firmware ${version} for device: ${deviceId}`);

    const firmware = this.firmwareRepository.create({
      device_id: deviceId,
      version,
      installed_at: new Date(),
      notes,
    });

    const savedFirmware = await this.firmwareRepository.save(firmware);

    this.logger.log(`Installed firmware ${version} for device: ${deviceId}`);
    return savedFirmware;
  }

  async getFirmwareHistory(deviceId: string, limit: number = 10): Promise<FirmwareEntity[]> {
    this.logger.debug(`Getting firmware history for device: ${deviceId}`);

    return this.firmwareRepository.find({
      where: { device_id: deviceId, deleted_at: null },
      relations: ['device'],
      order: { installed_at: 'DESC' },
      take: limit,
    });
  }
}
