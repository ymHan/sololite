import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { Device } from '@libs/entities/camera-service';
import { CreateDeviceDto, UpdateDeviceDto, ListDevicesDto } from '../dto/device.dto';

@Injectable()
export class DeviceService {
  private readonly logger = new Logger(DeviceService.name);

  constructor(
    @InjectRepository(Device)
    private readonly deviceRepository: Repository<Device>,
  ) {}

  async create(createDeviceDto: CreateDeviceDto): Promise<Device> {
    this.logger.debug(`Creating device: ${createDeviceDto.camera_key}`);

    const device = this.deviceRepository.create(createDeviceDto);
    const savedDevice = await this.deviceRepository.save(device);

    this.logger.log(`Created device: ${savedDevice.id}`);
    return savedDevice;
  }

  async findOne(id: string): Promise<Device> {
    this.logger.debug(`Finding device: ${id}`);

    const device = await this.deviceRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['model'],
    });

    if (!device) {
      throw new NotFoundException(`Device with ID ${id} not found`);
    }

    return device;
  }

  async findAll(listDevicesDto: ListDevicesDto): Promise<Device[]> {
    this.logger.debug(`Finding devices with filters:`, listDevicesDto);

    const options: FindManyOptions<Device> = {
      where: { deletedAt: null },
      relations: ['model'],
      skip: (listDevicesDto.page - 1) * listDevicesDto.pageSize,
      take: listDevicesDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    // 필터 조건 추가
    if (listDevicesDto.partner_id) {
      options.where = { ...options.where, partnerId: listDevicesDto.partner_id };
    }
    if (listDevicesDto.status) {
      options.where = { ...options.where, status: listDevicesDto.status };
    }

    return this.deviceRepository.find(options);
  }

  async findByPartner(partnerId: string): Promise<Device[]> {
    this.logger.debug(`Finding devices for partner: ${partnerId}`);

    return this.deviceRepository.find({
      where: { partnerId: partnerId, deletedAt: null },
      relations: ['model'],
      order: { createdAt: 'DESC' },
    });
  }

  async update(id: string, updateDeviceDto: UpdateDeviceDto): Promise<Device> {
    this.logger.debug(`Updating device: ${id}`);

    const device = await this.findOne(id);

    Object.assign(device, updateDeviceDto);
    const updatedDevice = await this.deviceRepository.save(device);

    this.logger.log(`Updated device: ${id}`);
    return updatedDevice;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting device: ${id}`);

    const device = await this.findOne(id);
    device.deletedAt = new Date();
    await this.deviceRepository.save(device);

    this.logger.log(`Soft deleted device: ${id}`);
  }

  async updateStatus(id: string, status: string, changedBy?: string): Promise<Device> {
    this.logger.debug(`Updating device status: ${id} -> ${status}`);

    const device = await this.findOne(id);
    const previousStatus = device.status;

    device.status = status as any;
    const updatedDevice = await this.deviceRepository.save(device);

    // 상태 변경 이력 기록 (별도 서비스에서 처리)
    this.logger.log(`Updated device status: ${id} from ${previousStatus} to ${status}`);

    return updatedDevice;
  }

  async search(searchCriteria: any): Promise<Device[]> {
    this.logger.debug(`Searching devices with criteria:`, searchCriteria);
    
    const options: FindManyOptions<Device> = {
      where: { deletedAt: null },
      relations: ['model'],
    };

    if (searchCriteria.partnerId) {
      options.where = { ...options.where, partnerId: searchCriteria.partnerId };
    }
    if (searchCriteria.status) {
      options.where = { ...options.where, status: searchCriteria.status };
    }

    return this.deviceRepository.find(options);
  }

  async count(searchCriteria: any): Promise<number> {
    this.logger.debug(`Counting devices with criteria:`, searchCriteria);
    
    const where: any = { deletedAt: null };
    
    if (searchCriteria.partnerId) {
      where.partnerId = searchCriteria.partnerId;
    }
    if (searchCriteria.status) {
      where.status = searchCriteria.status;
    }

    return this.deviceRepository.count({ where });
  }
}
