import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Group } from './Group.entity';
import { User } from './User.entity';

@Entity('group_invitation')
@Index(['id_group', 'invitee_id'], { unique: true })
@Index(['invitee_id', 'status'])
export class GroupInvitation {
  @PrimaryGeneratedColumn()
  id_invitation: number;

  @ManyToOne(() => Group, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_group' })
  group: Group;

  @Column()
  id_group: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'inviter_id' })
  inviter: User;

  @Column()
  inviter_id: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'invitee_id' })
  invitee: User;

  @Column()
  invitee_id: number;

  @Column({ default: 'pending' })
  status: string;

  @CreateDateColumn({ type: 'timestamptz' })
  invited_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  responded_at: Date;
}
