import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Faculty } from './Faculty.entity';
import { Career } from './Career.entity';
import { AcademicLevel } from './AcademicLevel.entity';
import { FormationLevel } from './FormationLevel.entity';

@Entity('academic_mapping')
export class AcademicMapping {
  @PrimaryGeneratedColumn()
  id_mapping: number;

  @ManyToOne(() => Faculty, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_faculty' })
  faculty: Faculty;

  @Column({ nullable: true })
  id_faculty: number;

  @ManyToOne(() => AcademicLevel, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_academic_level' })
  academic_level: AcademicLevel;

  @Column({ nullable: true })
  id_academic_level: number;

  @ManyToOne(() => FormationLevel, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_formation_level' })
  formation_level: FormationLevel;

  @Column({ nullable: true })
  id_formation_level: number;

  @ManyToOne(() => Career, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'id_career' })
  career: Career;

  @Column({ nullable: true })
  id_career: number;
}
