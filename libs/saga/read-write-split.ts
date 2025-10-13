import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';

@Injectable()
export class ReadWriteSplitService {
  private readonly logger = new Logger(ReadWriteSplitService.name);

  constructor(
    @InjectDataSource('read')
    private readonly readDataSource: DataSource,
    @InjectDataSource('write')
    private readonly writeDataSource: DataSource,
  ) {}

  /**
   * 읽기 작업을 실행합니다 (Read Connection 사용)
   */
  async runReadQuery<T>(queryFn: (manager: EntityManager) => Promise<T>): Promise<T> {
    const queryRunner = this.readDataSource.createQueryRunner();
    try {
      await queryRunner.connect();
      const result = await queryFn(queryRunner.manager);
      return result;
    } catch (error) {
      this.logger.error('Read query failed:', error);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * 쓰기 작업을 트랜잭션으로 실행합니다 (Write Connection 사용)
   */
  async runWriteTransaction<T>(transactionFn: (manager: EntityManager) => Promise<T>): Promise<T> {
    const queryRunner = this.writeDataSource.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      
      const result = await transactionFn(queryRunner.manager);
      
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error('Write transaction failed:', error);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * 읽기용 EntityManager를 반환합니다
   */
  getReadManager(): EntityManager {
    return this.readDataSource.manager;
  }

  /**
   * 쓰기용 EntityManager를 반환합니다
   */
  getWriteManager(): EntityManager {
    return this.writeDataSource.manager;
  }
}
