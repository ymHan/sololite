import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('partner_update_history')
export class UpdateHistoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  partner_id: string;

  @Column({ type: 'jsonb', nullable: false })
  changes: Record<string, any>; // 어떤 필드가 어떻게 바뀌었는지 저장

  @Column({ type: 'uuid', nullable: true })
  updated_by?: string; // 변경한 관리자 ID

  @CreateDateColumn()
  created_at: Date;
}
