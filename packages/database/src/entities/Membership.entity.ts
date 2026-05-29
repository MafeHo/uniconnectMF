import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { User } from './User.entity';
import { Group } from './Group.entity';
import { Message } from './Message.entity';

@Entity('membership')
@Index(['id_user', 'id_group'], { unique: true })
export class Membership {
  @PrimaryGeneratedColumn()
  id_membership: number;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_user' })
  user: User;

  @Column({ nullable: true })
  id_user: number;

  @ManyToOne(() => Group, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_group' })
  group: Group;

  @Column({ nullable: true })
  id_group: number;

  @Column({ nullable: true })
  is_admin: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  joined_at: Date;

  @OneToMany(() => Message, (msg) => msg.membership)
  messages: Message[];
}
