import {
  Entity,
  PrimaryColumn,
  Column
} from 'typeorm';
import { BaseEntity } from '../../shared/entities/base.entity';

@Entity('revoked_tokens')
export class RevokedToken extends BaseEntity {
  @PrimaryColumn({ type: 'text' })
  jti: string;

  @Column({ name: 'subject_id', type: 'uuid', nullable: true })
  subjectId: string | null;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ name: 'revoked_at', type: 'timestamptz' })
  revokedAt: Date;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

    }
