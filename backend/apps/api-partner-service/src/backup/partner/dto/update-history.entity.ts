import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('partner_update_history')
export class UpdateHistoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  partner_id: string;

  @Column({ type: 'jsonb', nullable: false })
  changes: Record<string, any>;
  /**
   * 예시:
   * {
   *   "name": { "old": "Acme Corp", "new": "Acme Global" },
   *   "status": { "old": "active", "new": "inactive" }
   * }
   */

  @Column({ type: 'uuid', nullable: true })
  updated_by?: string;

  @CreateDateColumn()
  created_at: Date;
}
