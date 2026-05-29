import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { AcademicMapping } from './AcademicMapping.entity';

@Entity('formation_level')
export class FormationLevel {
  @PrimaryGeneratedColumn()
  id_formation_level: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  code: string;

  @OneToMany(() => AcademicMapping, am => am.formation_level)
  academic_mappings: AcademicMapping[];
}
