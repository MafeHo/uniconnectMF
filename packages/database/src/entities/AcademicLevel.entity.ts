import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { AcademicMapping } from './AcademicMapping.entity';

@Entity('academic_level')
export class AcademicLevel {
  @PrimaryGeneratedColumn()
  id_academic_level: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  code: string;

  @OneToMany(() => AcademicMapping, am => am.academic_level)
  academic_mappings: AcademicMapping[];
}
