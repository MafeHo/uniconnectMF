import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Role } from './Role.entity';
import { Program } from './Program.entity';
import { Membership } from './Membership.entity';
import { Notification } from './Notification.entity';
import { PushToken } from './PushToken.entity';
import { TokenBlacklist } from './TokenBlacklist.entity';

@Entity('user')
export class User {
  @PrimaryGeneratedColumn()
  id_user: number;

  @Column()
  full_name: string;

  @Column({ nullable: true })
  cell_phone: string;

  @Column({ type: 'text', nullable: true })
  picture: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  google_sub: string;

  @Column({ nullable: true })
  password_hash: string;

  @Column({ nullable: true })
  current_semester: number;

  @Column({ default: false })
  onboarding_completed: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  first_login_at: Date;

  // Academic profile fields merged (ADR-001)
  @Column({ nullable: true })
  faculty_id: string;

  @Column({ nullable: true })
  career_id: string;

  @Column({ nullable: true })
  academic_level_id: string;

  @Column({ nullable: true })
  formation_level_id: string;

  @Column('simple-array', { nullable: true })
  subjects: string[];

  @ManyToOne(() => Role, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_role' })
  role: Role;

  @Column()
  id_role: number;

  @ManyToOne(() => Program, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_program' })
  program: Program;

  @Column({ nullable: true })
  id_program: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Relations
  @OneToMany(() => Membership, (m) => m.user)
  memberships: Membership[];

  @OneToMany(() => Notification, (n) => n.user)
  notifications: Notification[];

  @OneToMany(() => PushToken, (pt) => pt.user)
  push_tokens: PushToken[];

  @OneToMany(() => TokenBlacklist, (tb) => tb.user)
  blacklisted_tokens: TokenBlacklist[];
}
