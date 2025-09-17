import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { NetworkInterfaceEntity } from '@libs/entities/camera-service';
import {
  CreateNetworkInterfaceDto,
  UpdateNetworkInterfaceDto,
  ListNetworkInterfacesDto,
} from '../dto/network-interface.dto';

@Injectable()
export class NetworkInterfaceService {
  private readonly logger = new Logger(NetworkInterfaceService.name);

  constructor(
    @InjectRepository(NetworkInterfaceEntity)
    private readonly networkInterfaceRepository: Repository<NetworkInterfaceEntity>,
  ) {}

  async create(
    createNetworkInterfaceDto: CreateNetworkInterfaceDto,
  ): Promise<NetworkInterfaceEntity> {
    this.logger.debug(
      `Creating network interface for device: ${createNetworkInterfaceDto.device_id}`,
    );

    const networkInterface = this.networkInterfaceRepository.create(createNetworkInterfaceDto);
    const savedNetworkInterface = await this.networkInterfaceRepository.save(networkInterface);

    this.logger.log(`Created network interface: ${savedNetworkInterface.id}`);
    return savedNetworkInterface;
  }

  async findOne(id: string): Promise<NetworkInterfaceEntity> {
    this.logger.debug(`Finding network interface: ${id}`);

    const networkInterface = await this.networkInterfaceRepository.findOne({
      where: { id, deleted_at: null },
      relations: ['device'],
    });

    if (!networkInterface) {
      throw new NotFoundException(`Network interface with ID ${id} not found`);
    }

    return networkInterface;
  }

  async findAll(
    listNetworkInterfacesDto: ListNetworkInterfacesDto,
  ): Promise<NetworkInterfaceEntity[]> {
    this.logger.debug(
      `Finding network interfaces for device: ${listNetworkInterfacesDto.device_id}`,
    );

    const options: FindManyOptions<NetworkInterfaceEntity> = {
      where: {
        device_id: listNetworkInterfacesDto.device_id,
        deleted_at: null,
      },
      relations: ['device'],
      skip: (listNetworkInterfacesDto.page - 1) * listNetworkInterfacesDto.pageSize,
      take: listNetworkInterfacesDto.pageSize,
      order: { created_at: 'DESC' },
    };

    return this.networkInterfaceRepository.find(options);
  }

  async findByDevice(deviceId: string): Promise<NetworkInterfaceEntity[]> {
    this.logger.debug(`Finding network interfaces for device: ${deviceId}`);

    return this.networkInterfaceRepository.find({
      where: { device_id: deviceId, deleted_at: null },
      relations: ['device'],
      order: { created_at: 'DESC' },
    });
  }

  async update(
    id: string,
    updateNetworkInterfaceDto: UpdateNetworkInterfaceDto,
  ): Promise<NetworkInterfaceEntity> {
    this.logger.debug(`Updating network interface: ${id}`);

    const networkInterface = await this.findOne(id);

    Object.assign(networkInterface, updateNetworkInterfaceDto);
    const updatedNetworkInterface = await this.networkInterfaceRepository.save(networkInterface);

    this.logger.log(`Updated network interface: ${id}`);
    return updatedNetworkInterface;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting network interface: ${id}`);

    const networkInterface = await this.findOne(id);
    networkInterface.deleted_at = new Date();
    await this.networkInterfaceRepository.save(networkInterface);

    this.logger.log(`Soft deleted network interface: ${id}`);
  }

  async updateReachability(
    id: string,
    reachable: boolean,
    rtt?: number,
  ): Promise<NetworkInterfaceEntity> {
    this.logger.debug(`Updating network interface reachability: ${id} -> ${reachable}`);

    const networkInterface = await this.findOne(id);
    networkInterface.reachable = reachable;
    networkInterface.last_checked_at = new Date();

    if (rtt !== undefined) {
      // RTT 정보를 extra 필드에 저장하거나 별도 필드 추가 필요
    }

    const updatedNetworkInterface = await this.networkInterfaceRepository.save(networkInterface);

    this.logger.log(`Updated network interface reachability: ${id}`);
    return updatedNetworkInterface;
  }
}
