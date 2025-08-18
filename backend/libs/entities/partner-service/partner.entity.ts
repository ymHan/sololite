import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * PartnerEntity는 partner_service.sql 스키마에서 정의된 `partner.partners` 테이블과 매핑됩니다.
 * 각 파트너는 UUID 기본 키, 사람이 읽을 수 있는 이름, 64자리 API 키를 가집니다.
 * 추가 필드들은 API 키 만료 시간, 파트너 활성화 여부, 레코드를 생성하거나 마지막으로 수정한 사람에 대한
 * 감사 정보, 그리고 생성, 수정, 논리적 삭제에 대한 타임스탬프를 저장합니다.
 */
@Entity({ name: 'partners', schema: 'partner' })
export class PartnerEntity {
  /**
   * 기본 키. UUID는 Postgres pgcrypto 확장 기능(gen_random_uuid())을 사용하여
   * 자동으로 생성됩니다.
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * 사람이 읽을 수 있는 파트너 이름. 필수 항목이며 255자로 제한됩니다.
   */
  @Column({ length: 255 })
  name: string;

  /**
   * 파트너에게 할당된 고유한 64자리 API 키. 데이터베이스에 고정 길이 문자 열로 저장됩니다.
   */
  @Column({ type: 'char', length: 64, unique: true, name: 'api_key' })
  apiKey: string;

  /**
   * API 키의 만료 시간(선택 사항). 이 시간이 지나면 API 키는 유효하지 않은 것으로 간주됩니다.
   * 파트너가 만료를 설정하지 않을 수 있으므로 이 열은 null을 허용합니다.
   */
  @Column({ type: 'timestamptz', name: 'api_key_expires_at', nullable: true })
  apiKeyExpiresAt?: Date;

  /**
   * 파트너가 현재 활성 상태인지 여부를 나타내는 플래그입니다. 비활성화된 파트너는
   * 인증이나 API 사용이 불가능합니다.
   */
  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive: boolean;

  /**
   * 이 레코드를 생성한 사용자 또는 서비스의 식별자입니다. 시스템에서 생성된 파트너가
   * 이 필드를 생략할 수 있도록 선택 사항으로 설정되었습니다.
   */
  @Column({ type: 'uuid', name: 'created_by', nullable: true })
  createdBy?: string;

  /**
   * 이 레코드를 마지막으로 수정한 사용자 또는 서비스의 식별자입니다. 자동화된 프로세스가
   * 업데이트를 수행할 수 있도록 선택 사항으로 설정되었습니다.
   */
  @Column({ type: 'uuid', name: 'updated_by', nullable: true })
  updatedBy?: string;

  /**
   * 파트너가 생성된 시간의 타임스탬프입니다. Postgres의 DEFAULT CURRENT_TIMESTAMP
   * 표현식을 통해 자동으로 관리됩니다.
   */
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  /**
   * 파트너가 마지막으로 업데이트된 시간의 타임스탬프입니다. TypeORM은 업데이트가 발생할 때마다
   * 이 열을 자동으로 설정합니다. SQL 파일에 정의된 트리거는 이 필드가 동기화되도록 보장합니다.
   */
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  /**
   * 논리적 삭제 타임스탬프입니다. 설정되면 해당 행은 삭제된 것으로 간주됩니다.
   * 쿼리는 deletedAt이 null이 아닌 행을 필터링해야 합니다.
   */
  @Column({ type: 'timestamptz', name: 'deleted_at', nullable: true })
  deletedAt?: Date;
}
