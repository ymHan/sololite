import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { Model } from '@libs/entities/camera-service';
import { CreateModelDto, UpdateModelDto, ListModelsDto } from '../dto/model.dto';

@Injectable()
export class ModelService {
  private readonly logger = new Logger(ModelService.name);

  constructor(
    @InjectRepository(Model)
    private readonly modelRepository: Repository<Model>,
  ) {}

  async create(createModelDto: CreateModelDto): Promise<Model> {
    this.logger.debug(`Creating model: ${createModelDto.vendor} ${createModelDto.model_code}`);

    const model = this.modelRepository.create(createModelDto);
    const savedModel = await this.modelRepository.save(model);

    this.logger.log(`Created model: ${savedModel.id}`);
    return savedModel;
  }

  async findOne(id: string): Promise<Model> {
    this.logger.debug(`Finding model: ${id}`);

    const model = await this.modelRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!model) {
      throw new NotFoundException(`Model with ID ${id} not found`);
    }

    return model;
  }

  async findAll(listModelsDto: ListModelsDto): Promise<Model[]> {
    this.logger.debug(`Finding models with filters:`, listModelsDto);

    const options: FindManyOptions<Model> = {
      where: { deletedAt: null },
      skip: (listModelsDto.page - 1) * listModelsDto.pageSize,
      take: listModelsDto.pageSize,
      order: { createdAt: 'DESC' },
    };

    // 필터 조건 추가
    if (listModelsDto.vendor) {
      options.where = { ...options.where, vendor: listModelsDto.vendor };
    }
    if (listModelsDto.model_code) {
      options.where = { ...options.where, modelCode: listModelsDto.model_code };
    }

    return this.modelRepository.find(options);
  }

  async update(id: string, updateModelDto: UpdateModelDto): Promise<Model> {
    this.logger.debug(`Updating model: ${id}`);

    const model = await this.findOne(id);

    Object.assign(model, updateModelDto);
    const updatedModel = await this.modelRepository.save(model);

    this.logger.log(`Updated model: ${id}`);
    return updatedModel;
  }

  async remove(id: string): Promise<void> {
    this.logger.debug(`Soft deleting model: ${id}`);

    const model = await this.findOne(id);
    model.deletedAt = new Date();
    await this.modelRepository.save(model);

    this.logger.log(`Soft deleted model: ${id}`);
  }
}
