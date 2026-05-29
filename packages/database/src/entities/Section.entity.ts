import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Career } from './Career.entity';

@Entity('section')
export class Section {
  @PrimaryGeneratedColumn()
  id_section: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  code: string;

  @ManyToOne(() => Career, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_career' })
  career: Career;

  @Column({ nullable: true })
  id_career: number;
}
