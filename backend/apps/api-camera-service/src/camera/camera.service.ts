import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Device } from '../entities/device.entity';
import { Model } from '../entities/model.entity';

@Injectable()
export class CameraService {
  constructor(
    @InjectRepository(Device)
    private readonly deviceRepository: Repository<Device>,
    @InjectRepository(Model)
    private readonly modelRepository: Repository<Model>,
  ) {}

  // Device methods
  async getDevices(query: any) {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'desc' } = query;
    const skip = (page - 1) * limit;

    let whereClause = {};
    if (search) {
      whereClause = [
        { name: ILike(`%${search}%`) },
        { cameraKey: ILike(`%${search}%`) },
        { locationLabel: ILike(`%${search}%`) },
      ];
    }

    const [devices, total] = await this.deviceRepository.findAndCount({
      where: whereClause,
      skip,
      take: limit,
      order: { [sortBy]: sortOrder.toUpperCase() },
      relations: ['model'],
    });

    const totalPages = Math.ceil(total / limit);

    return {
      data: devices,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async getDeviceById(id: string) {
    const device = await this.deviceRepository.findOne({
      where: { id },
      relations: ['model'],
    });

    if (!device) {
      throw new NotFoundException(`Device with ID ${id} not found`);
    }

    return device;
  }

  async createDevice(createDeviceDto: any) {
    // Check if camera key already exists
    const existingDevice = await this.deviceRepository.findOne({
      where: { cameraKey: createDeviceDto.cameraKey },
    });

    if (existingDevice) {
      throw new ConflictException(`Device with camera key ${createDeviceDto.cameraKey} already exists`);
    }

    // Check if model exists
    const model = await this.modelRepository.findOne({
      where: { id: createDeviceDto.modelId },
    });

    if (!model) {
      throw new NotFoundException(`Model with ID ${createDeviceDto.modelId} not found`);
    }

    const device = this.deviceRepository.create(createDeviceDto);
    const savedDevice = await this.deviceRepository.save(device);

    return savedDevice;
  }

  async updateDevice(id: string, updateDeviceDto: any) {
    const device = await this.deviceRepository.findOne({
      where: { id },
      relations: ['model'],
    });

    if (!device) {
      throw new NotFoundException(`Device with ID ${id} not found`);
    }

    // Check if camera key already exists (if being updated)
    if (updateDeviceDto.cameraKey && updateDeviceDto.cameraKey !== device.cameraKey) {
      const existingDevice = await this.deviceRepository.findOne({
        where: { cameraKey: updateDeviceDto.cameraKey },
      });

      if (existingDevice) {
        throw new ConflictException(`Device with camera key ${updateDeviceDto.cameraKey} already exists`);
      }
    }

    // Check if model exists (if being updated)
    if (updateDeviceDto.modelId) {
      const model = await this.modelRepository.findOne({
        where: { id: updateDeviceDto.modelId },
      });

      if (!model) {
        throw new NotFoundException(`Model with ID ${updateDeviceDto.modelId} not found`);
      }
    }

    Object.assign(device, updateDeviceDto);
    const updatedDevice = await this.deviceRepository.save(device);

    return updatedDevice;
  }

  async deleteDevice(id: string) {
    const device = await this.deviceRepository.findOne({
      where: { id },
    });

    if (!device) {
      throw new NotFoundException(`Device with ID ${id} not found`);
    }

    await this.deviceRepository.softDelete(id);
  }

  // Model methods
  async getModels(query: any) {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'desc' } = query;
    const skip = (page - 1) * limit;

    let whereClause = {};
    if (search) {
      whereClause = [
        { vendor: ILike(`%${search}%`) },
        { modelCode: ILike(`%${search}%`) },
        { family: ILike(`%${search}%`) },
      ];
    }

    const [models, total] = await this.modelRepository.findAndCount({
      where: whereClause,
      skip,
      take: limit,
      order: { [sortBy]: sortOrder.toUpperCase() },
    });

    const totalPages = Math.ceil(total / limit);

    return {
      data: models,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async getModelById(id: string) {
    const model = await this.modelRepository.findOne({
      where: { id },
    });

    if (!model) {
      throw new NotFoundException(`Model with ID ${id} not found`);
    }

    return model;
  }

  async createModel(createModelDto: any) {
    // Check if model code already exists for the vendor
    const existingModel = await this.modelRepository.findOne({
      where: {
        vendor: createModelDto.vendor,
        modelCode: createModelDto.modelCode,
      },
    });

    if (existingModel) {
      throw new ConflictException(
        `Model with code ${createModelDto.modelCode} already exists for vendor ${createModelDto.vendor}`,
      );
    }

    const model = this.modelRepository.create(createModelDto);
    const savedModel = await this.modelRepository.save(model);

    return savedModel;
  }

  async updateModel(id: string, updateModelDto: any) {
    const model = await this.modelRepository.findOne({
      where: { id },
    });

    if (!model) {
      throw new NotFoundException(`Model with ID ${id} not found`);
    }

    // Check if model code already exists for the vendor (if being updated)
    if (updateModelDto.modelCode && updateModelDto.modelCode !== model.modelCode) {
      const existingModel = await this.modelRepository.findOne({
        where: {
          vendor: updateModelDto.vendor || model.vendor,
          modelCode: updateModelDto.modelCode,
        },
      });

      if (existingModel) {
        throw new ConflictException(
          `Model with code ${updateModelDto.modelCode} already exists for vendor ${updateModelDto.vendor || model.vendor}`,
        );
      }
    }

    Object.assign(model, updateModelDto);
    const updatedModel = await this.modelRepository.save(model);

    return updatedModel;
  }

  async deleteModel(id: string) {
    const model = await this.modelRepository.findOne({
      where: { id },
    });

    if (!model) {
      throw new NotFoundException(`Model with ID ${id} not found`);
    }

    // Check if model is being used by any devices
    const deviceCount = await this.deviceRepository.count({
      where: { modelId: id },
    });

    if (deviceCount > 0) {
      throw new ConflictException(
        `Cannot delete model. It is being used by ${deviceCount} device(s)`,
      );
    }

    await this.modelRepository.softDelete(id);
  }
}
