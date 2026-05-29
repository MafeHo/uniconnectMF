import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { User } from './User.entity';
import { Group } from './Group.entity';

@Entity('group_join_requests')
@Index(['id_group', 'requester_id'], { unique: true })
export class GroupJoinRequest {
  @PrimaryGeneratedColumn()
  id_request: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'requester_id' })
  requester: User;

  @Column()
  requester_id: number;

  @ManyToOne(() => Group, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_group' })
  group: Group;

  @Column()
  id_group: number;

  @Column({ default: 'pending' })
  status: string;

  @CreateDateColumn({ type: 'timestamptz' })
  requested_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  responded_at: Date;
}
