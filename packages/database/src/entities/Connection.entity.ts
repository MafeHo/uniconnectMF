import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './User.entity';

@Entity('connection')
export class Connection {
  @PrimaryGeneratedColumn()
  id_connection: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requester_id' })
  requester: User;

  @Column()
  requester_id: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'adressee_id' })
  adressee: User;

  @Column()
  adressee_id: number;

  @Column({ nullable: true })
  status: string;

  @Column({ type: 'timestamptz', nullable: true })
  request_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  respondend_at: Date;
}
