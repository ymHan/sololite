import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { NetworkInterface } from '@libs/entities/camera-service';
import {
  CreateNetworkInterfaceDto,
  UpdateNetworkInterfaceDto,
  ListNetworkInterfacesDto,
} from '../dto/network-interface.dto';

@Injectable()
export class NetworkInterfaceService {
  private readonly logger = new Logger(NetworkInterfaceService.name);

  constructor(
    @InjectRepository(NetworkInterface)
    private readonly networkInterfaceRepository: Repository<NetworkInterface>,
  ) {}

  async create(
    createNetworkInterfaceDto: CreateNetworkInterfaceDto,
  ): Promise<NetworkInterface> {
    this.logger.debug(
      `Creating network interface for device: ${createNetworkInterfaceDto.device_id}`,
    );

    const networkInterface = this.networkInterfaceRepository.create(createNetworkInterfaceDto);
    const savedNetworkInterface = await this.networkInterfaceRepository.save(networkInterface);

    this.logger.log(`Created network interface: ${savedNetworkInterface.id}`);
    return savedNetworkInterface;
  }

  async findOne(id: string): Promise<NetworkInterface> {
    this.logger.debug(`Finding network interface: ${id}`);

    const networkInterface = await this.networkInterfaceRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['device'],
    });

    if (!networkInterface) {
      throw new NotFoundException(`Network interface with ID ${id} not found`);
    }

    return networkInterface;
  }

  async findAll(
    listNetworkInterfacesDto: ListNetworkInterfacesDto,
  ): Promise<NetworkInterface[]> {
    this.logger.debug(
      `Finding network interfaces for device: ${listNetworkInterfacesDto.device_id}`,
    );

    const options: FindManyOptions<NetworkInterface> = {
      where: {
        deviceId: listNetworkInterfacesDto.device_id,
        deletedAt: null,
      },
      relations: ['device'],
      skip: (listNetworkInterfacesDto.page - 1) * listNetworkInterfacesDto.pageSize,
      take: listNetworkInterfacesDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    return this.networkInterfaceRepository.find(options);
  }

  async findByDevice(deviceId: string): Promise<NetworkInterface[]> {
    this.logger.debug(`Finding network interfaces for device: ${deviceId}`);

    return this.networkInterfaceRepository.find({
      where: { deviceId: deviceId, deletedAt: null },
      relations: ['device'],
      order: { createdAt: 'DESC' },
    });
  }

  async update(
    id: string,
    updateNetworkInterfaceDto: UpdateNetworkInterfaceDto,
  ): Promise<NetworkInterface> {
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
    networkInterface.deletedAt = new Date();
    await this.networkInterfaceRepository.save(networkInterface);

    this.logger.log(`Soft deleted network interface: ${id}`);
  }

  async updateReachability(
    id: string,
    reachable: boolean,
    rtt?: number,
  ): Promise<NetworkInterface> {
    this.logger.debug(`Updating network interface reachability: ${id} -> ${reachable}`);

    const networkInterface = await this.findOne(id);
    networkInterface.reachable = reachable;
    networkInterface.lastCheckedAt = new Date();

    if (rtt !== undefined) {
      // RTT 정보를 extra 필드에 저장하거나 별도 필드 추가 필요
    }

    const updatedNetworkInterface = await this.networkInterfaceRepository.save(networkInterface);

    this.logger.log(`Updated network interface reachability: ${id}`);
    return updatedNetworkInterface;
  }
}
