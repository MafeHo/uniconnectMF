import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Message } from './Message.entity';
import { Group } from './Group.entity';

@Entity('file')
export class File {
  @PrimaryGeneratedColumn()
  id_file: number;

  @Column()
  url: string;

  @Column()
  file_name: string;

  @Column()
  mime_type: string;

  @Column({ nullable: true })
  size: number;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => Message, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'id_message' })
  message: Message;

  @Column({ nullable: true })
  id_message: number;

  @ManyToOne(() => Group, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'id_group' })
  group: Group;

  @Column({ nullable: true })
  id_group: number;
}
