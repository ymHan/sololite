import {
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

/**
 * 모든 엔티티의 기본 클래스
 * 
 * 이 추상 클래스는 모든 데이터베이스 엔티티가 공통으로 가져야 하는
 * 기본 필드들을 정의합니다. TypeORM의 데코레이터를 사용하여
 * 자동으로 생성되는 필드들을 포함합니다.
 * 
 * @abstract
 * @example
 * ```typescript
 * @Entity('users')
 * export class User extends BaseEntity {
 *   @Column()
 *   name: string;
 * }
 * ```
 */
export abstract class BaseEntity {
  /**
   * 엔티티의 고유 식별자
   * UUID 형태로 자동 생성됩니다.
   * 
   * @type {string}
   * @description TypeORM의 PrimaryGeneratedColumn 데코레이터를 사용하여
   *              데이터베이스에서 자동으로 UUID를 생성합니다.
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * 레코드 생성 시간
   * 
   * @type {Date}
   * @description 레코드가 데이터베이스에 처음 생성된 시간을 자동으로 기록합니다.
   *              TypeORM의 CreateDateColumn 데코레이터를 사용하여 자동으로 설정됩니다.
   */
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  /**
   * 레코드 마지막 수정 시간
   * 
   * @type {Date}
   * @description 레코드가 마지막으로 업데이트된 시간을 자동으로 기록합니다.
   *              TypeORM의 UpdateDateColumn 데코레이터를 사용하여 자동으로 설정됩니다.
   */
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  /**
   * 레코드 삭제 시간 (소프트 삭제)
   * 
   * @type {Date}
   * @description 레코드가 소프트 삭제된 시간을 기록합니다.
   *              null이면 활성 상태, 값이 있으면 삭제된 상태를 의미합니다.
   *              TypeORM의 DeleteDateColumn 데코레이터를 사용하여 자동으로 설정됩니다.
   */
  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
