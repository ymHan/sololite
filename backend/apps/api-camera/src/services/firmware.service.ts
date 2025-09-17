import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { Firmware } from '@libs/entities/camera-service';
import { CreateFirmwareDto, UpdateFirmwareDto, ListFirmwaresDto } from '../dto/firmware.dto';

@Injectable()
export class FirmwareService {
  private readonly logger = new Logger(FirmwareService.name);

  constructor(
    @InjectRepository(Firmware)
    private readonly firmwareRepository: Repository<Firmware>,
  ) {}

  async create(createFirmwareDto: CreateFirmwareDto): Promise<Firmware> {
    this.logger.debug(`Creating firmware record for device: ${createFirmwareDto.device_id}`);

    const firmware = this.firmwareRepository.create(createFirmwareDto);
    const savedFirmware = await this.firmwareRepository.save(firmware);

    this.logger.log(`Created firmware record: ${savedFirmware.id}`);
    return savedFirmware;
  }

  async findOne(id: string): Promise<Firmware> {
    this.logger.debug(`Finding firmware record: ${id}`);

    const firmware = await this.firmwareRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['device'],
    });

    if (!firmware) {
      throw new NotFoundException(`Firmware record with ID ${id} not found`);
    }

    return firmware;
  }

  async findAll(listFirmwaresDto: ListFirmwaresDto): Promise<Firmware[]> {
    this.logger.debug(`Finding firmware records for device: ${listFirmwaresDto.device_id}`);

    const options: FindManyOptions<Firmware> = {
      where: {
        deviceId: listFirmwaresDto.device_id,
        deletedAt: null,
      },
      relations: ['device'],
      skip: (listFirmwaresDto.page - 1) * listFirmwaresDto.pageSize,
      take: listFirmwaresDto.pageSize,
      order: { installedAt: 'DESC' },
    };

    return this.firmwareRepository.find(options);
  }

  async findByDevice(deviceId: string): Promise<Firmware[]> {
    this.logger.debug(`Finding firmware records for device: ${deviceId}`);

    return this.firmwareRepository.find({
      where: { deviceId: deviceId, deletedAt: null },
      relations: ['device'],
      order: { installedAt: 'DESC' },
    });
  }

  async getCurrentFirmware(deviceId: string): Promise<Firmware | null> {
    this.logger.debug(`Finding current firmware for device: ${deviceId}`);

    return this.firmwareRepository.findOne({
      where: {
        deviceId: deviceId,
        deletedAt: null,
      },
      relations: ['device'],
      order: { installedAt: 'DESC' },
    });
  }

  async update(id: string, updateFirmwareDto: UpdateFirmwareDto): Promise<Firmware> {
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
    firmware.deletedAt = new Date();
    await this.firmwareRepository.save(firmware);

    this.logger.log(`Soft deleted firmware record: ${id}`);
  }

  async installFirmware(
    deviceId: string,
    version: string,
    notes?: string,
  ): Promise<Firmware> {
    this.logger.debug(`Installing firmware ${version} for device: ${deviceId}`);

    const firmware = this.firmwareRepository.create({
      deviceId: deviceId,
      version,
      installedAt: new Date(),
      notes,
    });

    const savedFirmware = await this.firmwareRepository.save(firmware);

    this.logger.log(`Installed firmware ${version} for device: ${deviceId}`);
    return savedFirmware;
  }

  async getFirmwareHistory(deviceId: string, limit: number = 10): Promise<Firmware[]> {
    this.logger.debug(`Getting firmware history for device: ${deviceId}`);

    return this.firmwareRepository.find({
      where: { deviceId: deviceId, deletedAt: null },
      relations: ['device'],
      order: { installedAt: 'DESC' },
      take: limit,
    });
  }
}
