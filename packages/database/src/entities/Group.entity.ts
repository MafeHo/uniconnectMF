import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';
import { Course } from './Course.entity';
import { User } from './User.entity';
import { Membership } from './Membership.entity';
import { GroupInvitation } from './GroupInvitation.entity';
import { GroupJoinRequest } from './GroupJoinRequest.entity';
import { File } from './File.entity';

@Entity('group')
export class Group {
  @PrimaryGeneratedColumn()
  id_group: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  description: string;

  @ManyToOne(() => Course, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_course' })
  course: Course;

  @Column({ nullable: true })
  id_course: number;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({ nullable: true })
  owner_id: number;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'pending_owner_id' })
  pending_owner: User;

  @Column({ nullable: true })
  pending_owner_id: number;

  @Column({ default: false })
  is_direct_message: boolean;

  @CreateDateColumn()
  created_at: Date;

  @OneToMany(() => Membership, (m) => m.group)
  memberships: Membership[];

  @OneToMany(() => GroupInvitation, (gi) => gi.group)
  invitations: GroupInvitation[];

  @OneToMany(() => GroupJoinRequest, (gjr) => gjr.group)
  join_requests: GroupJoinRequest[];

  @OneToMany(() => File, (f) => f.group)
  files: File[];
}
